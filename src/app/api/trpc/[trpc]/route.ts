import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { appRouter } from "@/server/api/root";
import { createTRPCContext } from "@/server/api/trpc";

const handler = (req: Request) => {
  return fetchRequestHandler({
    endpoint: "/api/trpc",
    req,
    router: appRouter,
    createContext: createTRPCContext,
    onError: ({ path, error }) => {
      if (process.env.NODE_ENV === "development") {
        console.error(
          `[tRPC] Error on ${path ?? "<unknown>"}: ${error.code}`,
        );
      }
    },
  });
};

export const GET = handler;
export const POST = handler;

