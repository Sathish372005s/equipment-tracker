import { SignJWT, jwtVerify } from "jose";
import isBoolean from "lodash/isBoolean";
import isEmpty from "lodash/isEmpty";
import isString from "lodash/isString";
import trim from "lodash/trim";
import type { AccessTokenPayload, AuthUser } from "@/types/auth";

export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;
const JWT_ISSUER = "eyerov-equipment-tracker";
const JWT_AUDIENCE = "eyerov-equipment-tracker-api";
const JWT_ALG = "HS256";
const MIN_SECRET_LENGTH = 32;

const encoder = new TextEncoder();

export const getJwtAccessSecret = (): Uint8Array => {
  const secret = trim(process.env.JWT_ACCESS_SECRET ?? "");
  if (isEmpty(secret) || secret.length < MIN_SECRET_LENGTH) {
    throw new Error(
      `JWT_ACCESS_SECRET must be set and at least ${MIN_SECRET_LENGTH} characters long.`,
    );
  }
  return encoder.encode(secret);
};

export const signAccessToken = async (
  user: AuthUser,
): Promise<{ token: string; expiresAt: Date }> => {
  const secretKey = getJwtAccessSecret();
  const nowSeconds = Math.floor(Date.now() / 1000);
  const expSeconds = nowSeconds + ACCESS_TOKEN_TTL_SECONDS;

  const token = await new SignJWT({
    email: user.email,
    name: user.name,
    emailVerified: user.emailVerified,
    isAdmin: user.isAdmin,
    tokenType: "access",
  })
    .setProtectedHeader({ alg: JWT_ALG, typ: "JWT" })
    .setSubject(user.id)
    .setIssuer(JWT_ISSUER)
    .setAudience(JWT_AUDIENCE)
    .setIssuedAt(nowSeconds)
    .setExpirationTime(expSeconds)
    .sign(secretKey);

  return {
    token,
    expiresAt: new Date(expSeconds * 1000),
  };
};

export const verifyAccessToken = async (
  token: string,
): Promise<AccessTokenPayload | null> => {
  if (isEmpty(trim(token))) {
    return null;
  }

  try {
    const secretKey = getJwtAccessSecret();
    const { payload } = await jwtVerify(token, secretKey, {
      algorithms: [JWT_ALG],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    });

    if (
      !isString(payload.sub) ||
      isEmpty(payload.sub) ||
      !isString(payload.email) ||
      isEmpty(payload.email) ||
      !isString(payload.name) ||
      !isBoolean(payload.emailVerified) ||
      payload.tokenType !== "access" ||
      typeof payload.iat !== "number" ||
      typeof payload.exp !== "number"
    ) {
      return null;
    }

    return {
      sub: payload.sub,
      id: payload.sub,
      email: payload.email,
      name: payload.name,
      emailVerified: payload.emailVerified,
      isAdmin: payload.isAdmin === true,
      tokenType: "access",
      iat: payload.iat,
      exp: payload.exp,
      iss: JWT_ISSUER,
      aud: JWT_AUDIENCE,
    };
  } catch {
    return null;
  }
};

