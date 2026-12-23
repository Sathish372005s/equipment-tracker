import { cookies } from "next/headers";
import { ACCESS_TOKEN_COOKIE } from "@/lib/auth/cookies";
import { verifyAccessToken } from "@/lib/auth/jwt";
import { prisma } from "@/lib/prisma";
import type { AuthUser } from "@/types/auth";

export const getAuthenticatedUserFromCookies =
  async (): Promise<AuthUser | null> => {
    const cookieStore = await cookies();
    const accessToken = cookieStore.get(ACCESS_TOKEN_COOKIE)?.value;
    if (!accessToken) {
      return null;
    }

    const payload = await verifyAccessToken(accessToken);
    if (!payload || !payload.emailVerified) {
      return null;
    }

    // Read live isAdmin/isActive from DB so changes take effect immediately.
    const dbUser = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { isAdmin: true, isActive: true, name: true, email: true },
    });

    if (!dbUser || !dbUser.isActive) {
      return null;
    }

    return {
      id: payload.sub,
      name: dbUser.name,
      email: dbUser.email,
      emailVerified: payload.emailVerified,
      isAdmin: dbUser.isAdmin,
    };
  };
