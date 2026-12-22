import { Prisma } from "@prisma/client"; // use your generated client path if you changed it
import { TRPCError } from "@trpc/server";
import {
  createEquipmentSchema,
  equipmentIdSchema,
  equipmentPinSchema,
  equipmentStatsInputSchema,
  listEquipmentSchema,
  listPinnedEquipmentSchema,
  updateEquipmentSchema,
} from "@/lib/equipment/validation";
import { bumpCache, cached } from "@/lib/cache";
import { prisma } from "@/lib/prisma";
import { emitEquipmentEvent } from "@/lib/socket/emitter";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import type {
  EquipmentCategoryItem,
  EquipmentSortBy,
  EquipmentStats,
  SortOrder,
} from "@/types/equipment";

const userSelect = { select: { id: true, name: true, email: true } } as const;

const equipmentInclude = {
  category: {
    select: {
      id: true,
      name: true,
      parentId: true,
      parent: { select: { id: true, name: true } },
    },
  },
  assignedTo: userSelect,
  createdBy: userSelect,
} satisfies Prisma.EquipmentInclude;

// Fixed mapping, so user input never becomes a field name.
// The id tie-breaker keeps pagination stable when values are equal.
const buildOrderBy = (
  sortBy: EquipmentSortBy,
  sortOrder: SortOrder,
): Prisma.EquipmentOrderByWithRelationInput[] => {
  const map: Record<string, Prisma.EquipmentOrderByWithRelationInput> = {
    name: { name: sortOrder },
    createdAt: { createdAt: sortOrder },
    status: { status: sortOrder },
    updatedAt: { updatedAt: sortOrder },
  };
  return [map[sortBy] ?? map.updatedAt, { id: "asc" }];
};

const ensureCategoryExists = async (categoryId: string) => {
  const category = await prisma.equipmentCategory.findUnique({
    where: { id: categoryId },
    select: { id: true },
  });
  if (!category) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Selected equipment category does not exist.",
    });
  }
};

const ensureAssigneeExists = async (assignedToId: string | null | undefined) => {
  if (!assignedToId) return;
  const employee = await prisma.user.findUnique({
    where: { id: assignedToId },
    select: { id: true },
  });
  if (!employee) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Assigned employee does not exist.",
    });
  }
};

const attachPinState = async <T extends { id: string }>(
  items: T[],
  userId: string,
): Promise<(T & { isPinned: boolean })[]> => {
  if (items.length === 0) return [];

  const pins = await prisma.equipmentPin.findMany({
    where: {
      userId,
      equipmentId: { in: items.map((item) => item.id) },
    },
    select: { equipmentId: true },
  });

  const pinnedIds = new Set(pins.map((pin) => pin.equipmentId));
  return items.map((item) => ({
    ...item,
    isPinned: pinnedIds.has(item.id),
  }));
};

const ensureEquipmentOwner = async (id: string, userId: string) => {
  const existing = await prisma.equipment.findUnique({
    where: { id },
    select: { id: true, createdById: true },
  });
  if (!existing) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Equipment not found." });
  }
  if (existing.createdById !== userId) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "You can only modify equipment that you created.",
    });
  }
};

export const equipmentRouter = createTRPCRouter({
  create: protectedProcedure
    .input(createEquipmentSchema)
    .mutation(async ({ ctx, input }) => {
      await ensureCategoryExists(input.categoryId);
      await ensureAssigneeExists(input.assignedToId);

      const created = await prisma.equipment.create({
        data: {
          name: input.name,
          description: input.description ?? null,
          status: input.status,
          categoryId: input.categoryId,
          assignedToId: input.assignedToId ?? null,
          createdById: ctx.user.id, // from the verified JWT, never from input
        },
        include: equipmentInclude,
      });

      await bumpCache();

      emitEquipmentEvent("equipment:created", {
        id: created.id,
        name: created.name,
        status: created.status,
        categoryId: created.categoryId,
        assignedToId: created.assignedToId,
        updatedAt: created.updatedAt.toISOString(),
        actorId: ctx.user.id,
      });

      return created;
    }),

  getAll: protectedProcedure
    .input(listEquipmentSchema)
    .query(async ({ ctx, input }) => {
      const buildWhere = (): Prisma.EquipmentWhereInput => {
        const and: Prisma.EquipmentWhereInput[] = [];

        if (input.onlyMine) {
          and.push({ createdById: ctx.user.id });
        }

        if (input.status) and.push({ status: input.status });

        if (input.subcategoryId) {
          and.push({ categoryId: input.subcategoryId });
        } else if (input.categoryId) {
          and.push({
            OR: [
              { categoryId: input.categoryId },
              { category: { parentId: input.categoryId } },
            ],
          });
        }

        if (input.assignedToId === "unassigned") {
          and.push({ assignedToId: null });
        } else if (input.assignedToId) {
          and.push({ assignedToId: input.assignedToId });
        }

        if (input.search) {
          const contains = {
            contains: input.search,
            mode: "insensitive" as const,
          };
          and.push({
            OR: [
              { name: contains },
              { description: contains },
              { category: { name: contains } },
              { category: { parent: { name: contains } } },
              { assignedTo: { name: contains } },
            ],
          });
        }

        return { AND: and };
      };

      // Per-user pinned-first ordering bypasses shared Redis cache so users never share pin order.
      if (input.sortBy === "pinned") {
        const where = buildWhere();
        const pinnedWhere: Prisma.EquipmentWhereInput = {
          AND: [where, { pins: { some: { userId: ctx.user.id } } }],
        };
        const unpinnedWhere: Prisma.EquipmentWhereInput = {
          AND: [where, { pins: { none: { userId: ctx.user.id } } }],
        };

        const [pinnedTotal, unpinnedTotal] = await Promise.all([
          prisma.equipment.count({ where: pinnedWhere }),
          prisma.equipment.count({ where: unpinnedWhere }),
        ]);

        const total = pinnedTotal + unpinnedTotal;
        const skip = (input.page - 1) * input.pageSize;
        const pinnedSkip = Math.min(skip, pinnedTotal);
        const pinnedTake = Math.max(
          0,
          Math.min(input.pageSize, pinnedTotal - pinnedSkip),
        );
        const unpinnedSkip = Math.max(0, skip - pinnedTotal);
        const unpinnedTake = Math.max(0, input.pageSize - pinnedTake);

        const orderBy: Prisma.EquipmentOrderByWithRelationInput[] = [
          { updatedAt: "desc" },
          { id: "asc" },
        ];

        const [pinnedItems, unpinnedItems] = await Promise.all([
          pinnedTake > 0
            ? prisma.equipment.findMany({
                where: pinnedWhere,
                include: equipmentInclude,
                orderBy,
                skip: pinnedSkip,
                take: pinnedTake,
              })
            : Promise.resolve([]),
          unpinnedTake > 0
            ? prisma.equipment.findMany({
                where: unpinnedWhere,
                include: equipmentInclude,
                orderBy,
                skip: unpinnedSkip,
                take: unpinnedTake,
              })
            : Promise.resolve([]),
        ]);

        return {
          items: [
            ...pinnedItems.map((item) => ({ ...item, isPinned: true })),
            ...unpinnedItems.map((item) => ({ ...item, isPinned: false })),
          ],
          total,
          page: input.page,
          pageSize: input.pageSize,
          totalPages: Math.max(1, Math.ceil(total / input.pageSize)),
        };
      }

      const result = await cached(
        `list:${input.onlyMine ? ctx.user.id : "all"}:${JSON.stringify(input)}`,
        async () => {
          const where = buildWhere();

          const [items, total] = await Promise.all([
            prisma.equipment.findMany({
              where,
              include: equipmentInclude,
              orderBy: buildOrderBy(input.sortBy, input.sortOrder),
              skip: (input.page - 1) * input.pageSize,
              take: input.pageSize,
            }),
            prisma.equipment.count({ where }),
          ]);

          return {
            items,
            total,
            page: input.page,
            pageSize: input.pageSize,
            totalPages: Math.max(1, Math.ceil(total / input.pageSize)),
          };
        },
      );

      // Attach per-user pin state outside the shared Redis cache (single batched query).
      const itemsWithPins = await attachPinState(result.items, ctx.user.id);
      return {
        ...result,
        items: itemsWithPins,
      };
    }),

  getById: protectedProcedure
    .input(equipmentIdSchema)
    .query(async ({ ctx, input }) => {
      const record = await prisma.equipment.findUnique({
        where: { id: input.id },
        include: equipmentInclude,
      });
      if (!record) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Equipment not found." });
      }
      const [withPin] = await attachPinState([record], ctx.user.id);
      return withPin!;
    }),

  pin: protectedProcedure
    .input(equipmentPinSchema)
    .mutation(async ({ ctx, input }) => {
      const exists = await prisma.equipment.findUnique({
        where: { id: input.equipmentId },
        select: { id: true },
      });
      if (!exists) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Equipment not found.",
        });
      }

      // Idempotent, concurrency-safe composite-key upsert; userId always from JWT context.
      await prisma.equipmentPin.upsert({
        where: {
          userId_equipmentId: {
            userId: ctx.user.id,
            equipmentId: input.equipmentId,
          },
        },
        create: {
          userId: ctx.user.id,
          equipmentId: input.equipmentId,
        },
        update: {},
      });

      return {
        success: true,
        equipmentId: input.equipmentId,
        isPinned: true,
      };
    }),

  unpin: protectedProcedure
    .input(equipmentPinSchema)
    .mutation(async ({ ctx, input }) => {
      // Deletes only the authenticated user's pin; safe & idempotent when repeated.
      await prisma.equipmentPin.deleteMany({
        where: {
          userId: ctx.user.id,
          equipmentId: input.equipmentId,
        },
      });

      return {
        success: true,
        equipmentId: input.equipmentId,
        isPinned: false,
      };
    }),

  getPinned: protectedProcedure
    .input(listPinnedEquipmentSchema)
    .query(async ({ ctx, input }) => {
      const and: Prisma.EquipmentWhereInput[] = [
        { pins: { some: { userId: ctx.user.id } } },
      ];

      if (input.search) {
        const contains = {
          contains: input.search,
          mode: "insensitive" as const,
        };
        and.push({
          OR: [
            { name: contains },
            { description: contains },
            { category: { name: contains } },
            { category: { parent: { name: contains } } },
            { assignedTo: { name: contains } },
          ],
        });
      }

      const where: Prisma.EquipmentWhereInput = { AND: and };

      const [items, total] = await Promise.all([
        prisma.equipment.findMany({
          where,
          include: equipmentInclude,
          orderBy: buildOrderBy(input.sortBy, input.sortOrder),
          skip: (input.page - 1) * input.pageSize,
          take: input.pageSize,
        }),
        prisma.equipment.count({ where }),
      ]);

      return {
        items: items.map((item) => ({ ...item, isPinned: true })),
        total,
        page: input.page,
        pageSize: input.pageSize,
        totalPages: Math.max(1, Math.ceil(total / input.pageSize)),
      };
    }),

  update: protectedProcedure
    .input(updateEquipmentSchema)
    .mutation(async ({ ctx, input }) => {
      await ensureEquipmentOwner(input.id, ctx.user.id);
      if (input.categoryId !== undefined) {
        await ensureCategoryExists(input.categoryId);
      }
      await ensureAssigneeExists(input.assignedToId);

      // Prisma skips fields that are undefined; null clears the value
      const updated = await prisma.equipment.update({
        where: { id: input.id },
        data: {
          name: input.name,
          description: input.description,
          status: input.status,
          categoryId: input.categoryId,
          assignedToId: input.assignedToId,
        },
        include: equipmentInclude,
      });

      await bumpCache();

      emitEquipmentEvent("equipment:updated", {
        id: updated.id,
        name: updated.name,
        status: updated.status,
        categoryId: updated.categoryId,
        assignedToId: updated.assignedToId,
        updatedAt: updated.updatedAt.toISOString(),
        actorId: ctx.user.id,
      });

      return updated;
    }),

  delete: protectedProcedure
    .input(equipmentIdSchema)
    .mutation(async ({ ctx, input }) => {
      await ensureEquipmentOwner(input.id, ctx.user.id);
      const deleted = await prisma.equipment.delete({ where: { id: input.id } });

      await bumpCache();

      emitEquipmentEvent("equipment:deleted", {
        id: deleted.id,
        name: deleted.name,
        status: deleted.status,
        categoryId: deleted.categoryId,
        updatedAt: new Date().toISOString(),
        actorId: ctx.user.id,
      });

      return {
        success: true,
        id: deleted.id,
        message: "Equipment deleted successfully.",
      };
    }),

  getCategories: protectedProcedure.query(
    (): Promise<EquipmentCategoryItem[]> =>
      cached("categories", async () => {
        const categories = await prisma.equipmentCategory.findMany({
          where: { parentId: null },
          orderBy: { name: "asc" },
          include: {
            children: {
              orderBy: { name: "asc" },
              include: { _count: { select: { equipment: true } } },
            },
            _count: { select: { equipment: true } },
          },
        });

        return categories.map((category) => ({
          id: category.id,
          name: category.name,
          description: category.description,
          parentId: category.parentId,
          parent: null,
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

  getEmployees: protectedProcedure.query(() =>
    cached("employees", () =>
      prisma.user.findMany({
        where: { emailVerified: true },
        orderBy: { name: "asc" },
        select: { id: true, name: true, email: true },
      }),
    ),
  ),

  getStats: protectedProcedure
    .input(equipmentStatsInputSchema)
    .query(({ ctx, input }): Promise<EquipmentStats> =>
      cached(input?.onlyMine ? `stats:${ctx.user.id}` : "stats:all", async () => {
        const where: Prisma.EquipmentWhereInput = input?.onlyMine
          ? { createdById: ctx.user.id }
          : {};

        const grouped = await prisma.equipment.groupBy({
          by: ["status"],
          where,
          _count: { _all: true },
        });

        const count = (status: string) =>
          grouped.find((row) => row.status === status)?._count._all ?? 0;

        return {
          total: grouped.reduce((sum, row) => sum + row._count._all, 0),
          available: count("AVAILABLE"),
          inUse: count("IN_USE"),
          maintenance: count("MAINTENANCE"),
          retired: count("RETIRED"),
        };
      }),
    ),

  getRecentPins: protectedProcedure.query(async ({ ctx }) => {
    const pins = await prisma.equipmentPin.findMany({
      where: { userId: ctx.user.id },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        equipment: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    return pins.map((pin) => ({
      id: pin.equipment.id,
      name: pin.equipment.name,
    }));
  }),

  getMyAnalytics: protectedProcedure.query(async ({ ctx }) => {
    const myItems = await prisma.equipment.findMany({
      where: { createdById: ctx.user.id },
      select: {
        id: true,
        status: true,
        createdAt: true,
        category: {
          select: {
            name: true,
            parent: {
              select: { name: true },
            },
          },
        },
      },
    });

    const statusOrder = [
      { status: "AVAILABLE" as const, label: "Available" },
      { status: "IN_USE" as const, label: "In Use" },
      { status: "MAINTENANCE" as const, label: "Maintenance" },
      { status: "RETIRED" as const, label: "Retired" },
    ];

    const byStatus = statusOrder.map((entry) => ({
      ...entry,
      count: myItems.filter((item) => item.status === entry.status).length,
    }));

    const categoryMap = new Map<string, number>();
    for (const item of myItems) {
      const topName = item.category.parent?.name ?? item.category.name;
      categoryMap.set(topName, (categoryMap.get(topName) ?? 0) + 1);
    }
    const byCategory = Array.from(categoryMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);

    // Build chronological last 6 months trend
    const now = new Date();
    const monthBuckets: { key: string; month: string; count: number }[] = [];
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const month = new Intl.DateTimeFormat("en-US", { month: "short" }).format(
        d,
      );
      monthBuckets.push({ key, month, count: 0 });
    }
    const bucketByKey = new Map(monthBuckets.map((b) => [b.key, b]));
    for (const item of myItems) {
      const d = new Date(item.createdAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const bucket = bucketByKey.get(key);
      if (bucket) {
        bucket.count += 1;
      }
    }

    return {
      total: myItems.length,
      byStatus,
      byCategory,
      monthlyCreated: monthBuckets.map(({ month, count }) => ({
        month,
        count,
      })),
    };
  }),
});