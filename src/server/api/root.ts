import { authRouter } from "@/server/api/routers/auth";
import { categoryRouter } from "@/server/api/routers/category";
import { equipmentRouter } from "@/server/api/routers/equipment";
import { createTRPCRouter } from "@/server/api/trpc";

export const appRouter = createTRPCRouter({
  auth: authRouter,
  category: categoryRouter,
  equipment: equipmentRouter,
});

export type AppRouter = typeof appRouter;
