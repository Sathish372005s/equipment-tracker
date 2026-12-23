import { analyticsRouter } from "@/server/api/routers/analytics";
import { authRouter } from "@/server/api/routers/auth";
import { categoryRouter } from "@/server/api/routers/category";
import { equipmentRouter } from "@/server/api/routers/equipment";
import { usersRouter } from "@/server/api/routers/users";
import { createTRPCRouter } from "@/server/api/trpc";

export const appRouter = createTRPCRouter({
  analytics: analyticsRouter,
  auth: authRouter,
  category: categoryRouter,
  equipment: equipmentRouter,
  users: usersRouter,
});

export type AppRouter = typeof appRouter;
