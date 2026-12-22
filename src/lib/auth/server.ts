import { cookies } from "next/headers";
import { ACCESS_TOKEN_COOKIE } from "@/lib/auth/cookies";
import { verifyAccessToken } from "@/lib/auth/jwt";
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

    return {
      id: payload.sub,
      name: payload.name,
      email: payload.email,
      emailVerified: payload.emailVerified,
    };
  };

