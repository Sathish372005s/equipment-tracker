import { prisma } from "@/lib/prisma";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";

const STATUS_ORDER = [
  { status: "AVAILABLE" as const, label: "Available" },
  { status: "IN_USE" as const, label: "In Use" },
  { status: "MAINTENANCE" as const, label: "Maintenance" },
  { status: "RETIRED" as const, label: "Retired" },
];

export const analyticsRouter = createTRPCRouter({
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

    const byStatus = STATUS_ORDER.map((entry) => ({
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

    // Chronological last 6 months trend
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

