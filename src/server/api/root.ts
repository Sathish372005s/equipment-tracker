import { authRouter } from "@/server/api/routers/auth";
import { equipmentRouter } from "@/server/api/routers/equipment";
import { createTRPCRouter } from "@/server/api/trpc";

export const appRouter = createTRPCRouter({
  auth: authRouter,
  equipment: equipmentRouter,
});

export type AppRouter = typeof appRouter;
