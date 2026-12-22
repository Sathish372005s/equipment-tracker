import { TRPCError } from "@trpc/server";
import trim from "lodash/trim";
import { z } from "zod";
import { bumpCache, cached } from "@/lib/cache";
import { prisma } from "@/lib/prisma";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import type { EquipmentCategoryItem } from "@/types/equipment";

const createCategorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Category name must be at least 2 characters")
    .max(80, "Category name must be at most 80 characters"),
  description: z
    .string()
    .trim()
    .max(300, "Description must be at most 300 characters")
    .transform((value) => (trim(value) === "" ? null : value))
    .nullable()
    .optional(),
  parentId: z.uuid("Invalid parent category ID").nullable().optional(),
});

export const categoryRouter = createTRPCRouter({
  getAll: protectedProcedure.query(
    (): Promise<EquipmentCategoryItem[]> =>
      cached("categories", async () => {
        const categories = await prisma.equipmentCategory.findMany({
          where: { parentId: null },
          orderBy: { name: "asc" },
          include: {
            parent: {
              select: {
                id: true,
                name: true,
              },
            },
            children: {
              orderBy: { name: "asc" },
              include: {
                _count: {
                  select: {
                    equipment: true,
                  },
                },
              },
            },
            _count: {
              select: {
                equipment: true,
              },
            },
          },
        });

        return categories.map((category) => ({
          id: category.id,
          name: category.name,
          description: category.description,
          parentId: category.parentId,
          parent: category.parent,
          equipmentCount: category._count.equipment,
          children: category.children.map((child) => ({
            id: child.id,
            name: child.name,
            description: child.description,
            parentId: child.parentId,
            equipmentCount: child._count.equipment,
          })),
        }));
      }),
  ),

  create: protectedProcedure
    .input(createCategorySchema)
    .mutation(async ({ input }) => {
      const normalizedParentId = input.parentId ?? null;

      const created = await prisma.$transaction(async (tx) => {
        if (normalizedParentId) {
          const parent = await tx.equipmentCategory.findUnique({
            where: { id: normalizedParentId },
            select: { id: true, parentId: true },
          });

          if (!parent) {
            throw new TRPCError({
              code: "BAD_REQUEST",
              message: "Parent category does not exist.",
            });
          }

          if (parent.parentId !== null) {
            throw new TRPCError({
              code: "BAD_REQUEST",
              message: "Only one level of subcategories is supported.",
            });
          }
        }

        const existing = await tx.equipmentCategory.findFirst({
          where: {
            parentId: normalizedParentId,
            name: {
              equals: input.name,
              mode: "insensitive",
            },
          },
          select: { id: true },
        });

        if (existing) {
          throw new TRPCError({
            code: "CONFLICT",
            message: `Category "${input.name}" already exists.`,
          });
        }

        return tx.equipmentCategory.create({
          data: {
            name: input.name,
            description: input.description ?? null,
            parentId: normalizedParentId,
          },
          select: {
            id: true,
            name: true,
            description: true,
            parentId: true,
            parent: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        });
      });

      await bumpCache();
      return created;
    }),
});

