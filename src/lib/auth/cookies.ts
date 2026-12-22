import isEmpty from "lodash/isEmpty";
import trim from "lodash/trim";
import { ACCESS_TOKEN_TTL_SECONDS } from "@/lib/auth/jwt";
import { REFRESH_TOKEN_TTL_SECONDS } from "@/lib/auth/token";
import type { AuthCookies } from "@/types/auth";

export const ACCESS_TOKEN_COOKIE = "eyerov_access_token";
export const REFRESH_TOKEN_COOKIE = "eyerov_refresh_token";

const isProduction = (): boolean => {
  return process.env.NODE_ENV === "production";
};

interface CookieSerializeOptions {
  httpOnly?: boolean;
  secure?: boolean;
  sameSite?: "lax" | "strict" | "none";
  path?: string;
  maxAge?: number;
}

const serializeCookie = (
  name: string,
  value: string,
  options: CookieSerializeOptions,
): string => {
  const parts: string[] = [`${name}=${encodeURIComponent(value)}`];

  if (options.maxAge !== undefined) {
    parts.push(`Max-Age=${Math.floor(options.maxAge)}`);
  }
  parts.push(`Path=${options.path ?? "/"}`);
  if (options.httpOnly !== false) {
    parts.push("HttpOnly");
  }
  if (options.secure) {
    parts.push("Secure");
  }
  if (options.sameSite) {
    const capitalized =
      options.sameSite.charAt(0).toUpperCase() + options.sameSite.slice(1);
    parts.push(`SameSite=${capitalized}`);
  }

  return parts.join("; ");
};

export const parseCookieHeader = (
  cookieHeader: string | null,
): Record<string, string> => {
  const result: Record<string, string> = {};
  if (!cookieHeader) {
    return result;
  }

  for (const pair of cookieHeader.split(";")) {
    const separatorIndex = pair.indexOf("=");
    if (separatorIndex === -1) {
      continue;
    }
    const key = trim(pair.slice(0, separatorIndex));
    const rawValue = trim(pair.slice(separatorIndex + 1));
    if (isEmpty(key)) {
      continue;
    }
    try {
      result[key] = decodeURIComponent(rawValue);
    } catch {
      result[key] = rawValue;
    }
  }

  return result;
};

export const readAuthCookiesFromHeader = (
  cookieHeader: string | null,
): AuthCookies => {
  const cookies = parseCookieHeader(cookieHeader);
  return {
    accessToken: cookies[ACCESS_TOKEN_COOKIE],
    refreshToken: cookies[REFRESH_TOKEN_COOKIE],
  };
};

export const buildAccessTokenCookie = (token: string): string => {
  return serializeCookie(ACCESS_TOKEN_COOKIE, token, {
    httpOnly: true,
    secure: isProduction(),
    sameSite: "lax",
    path: "/",
    maxAge: ACCESS_TOKEN_TTL_SECONDS,
  });
};

export const buildRefreshTokenCookie = (token: string): string => {
  return serializeCookie(REFRESH_TOKEN_COOKIE, token, {
    httpOnly: true,
    secure: isProduction(),
    sameSite: "lax",
    path: "/",
    maxAge: REFRESH_TOKEN_TTL_SECONDS,
  });
};

export const buildClearedAuthCookies = (): string[] => {
  return [
    serializeCookie(ACCESS_TOKEN_COOKIE, "", {
      httpOnly: true,
      secure: isProduction(),
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    }),
    serializeCookie(REFRESH_TOKEN_COOKIE, "", {
      httpOnly: true,
      secure: isProduction(),
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    }),
  ];
};

export const appendAuthCookiesToHeaders = (
  resHeaders: Headers,
  accessToken: string,
  refreshToken: string,
): void => {
  resHeaders.append("Set-Cookie", buildAccessTokenCookie(accessToken));
  resHeaders.append("Set-Cookie", buildRefreshTokenCookie(refreshToken));
};

export const clearAuthCookiesOnHeaders = (resHeaders: Headers): void => {
  for (const cookie of buildClearedAuthCookies()) {
    resHeaders.append("Set-Cookie", cookie);
  }
};
