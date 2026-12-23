import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { bumpCache } from "@/lib/cache";
import { prisma } from "@/lib/prisma";
import { adminProcedure, createTRPCRouter } from "@/server/api/trpc";

const userIdSchema = z.object({
  userId: z.uuid("Invalid user ID"),
});

const toggleActiveSchema = z.object({
  userId: z.uuid("Invalid user ID"),
  isActive: z.boolean(),
});

export const usersRouter = createTRPCRouter({
  getAll: adminProcedure.query(async () => {
    return prisma.user.findMany({
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        name: true,
        email: true,
        emailVerified: true,
        isAdmin: true,
        isActive: true,
        createdAt: true,
        _count: {
          select: {
            createdEquipment: true,
            assignedEquipment: true,
          },
        },
      },
    });
  }),

  toggleActive: adminProcedure
    .input(toggleActiveSchema)
    .mutation(async ({ ctx, input }) => {
      if (input.userId === ctx.user.id) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "You cannot disable your own admin account.",
        });
      }

      const target = await prisma.user.findUnique({
        where: { id: input.userId },
        select: { id: true, name: true, isAdmin: true },
      });

      if (!target) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "User not found.",
        });
      }

      const updated = await prisma.$transaction(async (tx) => {
        const user = await tx.user.update({
          where: { id: input.userId },
          data: { isActive: input.isActive },
          select: {
            id: true,
            name: true,
            email: true,
            isActive: true,
            isAdmin: true,
          },
        });

        // Revoke all active refresh tokens immediately when disabling a user.
        if (!input.isActive) {
          await tx.refreshToken.updateMany({
            where: { userId: input.userId, revokedAt: null },
            data: { revokedAt: new Date() },
          });
        }

        return user;
      });

      await bumpCache();
      return updated;
    }),

  delete: adminProcedure
    .input(userIdSchema)
    .mutation(async ({ ctx, input }) => {
      if (input.userId === ctx.user.id) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "You cannot delete your own admin account.",
        });
      }

      const target = await prisma.user.findUnique({
        where: { id: input.userId },
        select: {
          id: true,
          _count: {
            select: {
              createdEquipment: true,
            },
          },
        },
      });

      if (!target) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "User not found.",
        });
      }

      if (target._count.createdEquipment > 0) {
        throw new TRPCError({
          code: "CONFLICT",
          message:
            "Cannot delete a user who has created equipment. Disable the account instead.",
        });
      }

      await prisma.user.delete({ where: { id: input.userId } });
      await bumpCache();

      return {
        success: true,
        id: input.userId,
        message: "User deleted successfully.",
      };
    }),
});

