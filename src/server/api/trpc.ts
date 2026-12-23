import { TRPCError, initTRPC } from "@trpc/server";
import superjson from "superjson";
import { ZodError } from "zod";
import { readAuthCookiesFromHeader } from "@/lib/auth/cookies";
import { verifyAccessToken } from "@/lib/auth/jwt";
import { prisma } from "@/lib/prisma";
import type { AuthCookies, AuthUser } from "@/types/auth";

export interface TRPCContext {
  headers: Headers;
  resHeaders: Headers;
  cookies: AuthCookies;
  user: AuthUser | null;
}

export const createTRPCContext = async (opts: {
  req: Request;
  resHeaders: Headers;
}): Promise<TRPCContext> => {
  const cookies = readAuthCookiesFromHeader(opts.req.headers.get("cookie"));

  return {
    headers: opts.req.headers,
    resHeaders: opts.resHeaders,
    cookies,
    user: null,
  };
};

const t = initTRPC.context<TRPCContext>().create({
  transformer: superjson,
  errorFormatter: ({ shape, error }) => ({
    ...shape,
    data: {
      ...shape.data,
      zodError:
        error.cause instanceof ZodError ? error.cause.flatten() : null,
    },
  }),
});

export const createTRPCRouter = t.router;

export const publicProcedure = t.procedure;

export const protectedProcedure = t.procedure.use(async ({ ctx, next }) => {
  // 1. Extract the stateless JWT access token from the HttpOnly cookie.
  const accessToken = ctx.cookies.accessToken;
  if (!accessToken) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Authentication required.",
    });
  }

  // 2-4. Verify HS256 signature, expiration, issuer/audience, and required claims.
  const payload = await verifyAccessToken(accessToken);
  if (!payload || !payload.emailVerified) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Invalid or expired access token.",
    });
  }

  // 5. Retrieve authenticated user identity directly from verified JWT claims (no session table lookup).
  const user: AuthUser = {
    id: payload.sub,
    name: payload.name,
    email: payload.email,
    emailVerified: payload.emailVerified,
    isAdmin: payload.isAdmin,
  };

  // 7. Attach the authenticated user to the tRPC context.
  return next({
    ctx: {
      ...ctx,
      user,
    },
  });
});

export const adminProcedure = protectedProcedure.use(async ({ ctx, next }) => {
  // Always verify live isAdmin and isActive status in PostgreSQL for admin-only operations.
  const dbUser = await prisma.user.findUnique({
    where: { id: ctx.user.id },
    select: { isAdmin: true, isActive: true },
  });

  if (!dbUser || !dbUser.isActive || !dbUser.isAdmin) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Administrator access required.",
    });
  }

  return next({
    ctx: {
      ...ctx,
      user: {
        ...ctx.user,
        isAdmin: true,
      },
    },
  });
});

