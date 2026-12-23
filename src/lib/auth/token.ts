import { createHmac, randomBytes, randomUUID } from "crypto";
import isEmpty from "lodash/isEmpty";
import trim from "lodash/trim";
import { prisma } from "@/lib/prisma";
import type { AuthUser } from "@/types/auth";

export const REFRESH_TOKEN_TTL_DAYS = 7;
export const REFRESH_TOKEN_TTL_SECONDS = REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60;

const getTokenHashSecret = (): string => {
  const secret = trim(process.env.JWT_REFRESH_SECRET ?? "");
  if (isEmpty(secret) || secret.length < 32) {
    throw new Error(
      "JWT_REFRESH_SECRET must be set and at least 32 characters long.",
    );
  }
  return secret;
};

export const generateOpaqueToken = (byteLength = 48): string => {
  return randomBytes(byteLength).toString("base64url");
};

export const hashRefreshToken = (rawToken: string): string => {
  return createHmac("sha256", getTokenHashSecret())
    .update(`eyerov:refresh:v1:${trim(rawToken)}`)
    .digest("hex");
};

export const getRefreshTokenExpiryDate = (): Date => {
  return new Date(Date.now() + REFRESH_TOKEN_TTL_SECONDS * 1000);
};

export const issueRefreshToken = async (
  userId: string,
  familyId?: string,
): Promise<{ rawToken: string; expiresAt: Date; familyId: string }> => {
  const rawToken = generateOpaqueToken(48);
  const tokenHash = hashRefreshToken(rawToken);
  const expiresAt = getRefreshTokenExpiryDate();
  const resolvedFamilyId = familyId ?? randomUUID();

  await prisma.refreshToken.create({
    data: {
      userId,
      tokenHash,
      expiresAt,
      familyId: resolvedFamilyId,
    },
  });

  return {
    rawToken,
    expiresAt,
    familyId: resolvedFamilyId,
  };
};

export type RotateRefreshTokenResult =
  | {
      ok: true;
      user: AuthUser;
      refreshToken: string;
      expiresAt: Date;
      familyId: string;
    }
  | {
      ok: false;
      reason: "invalid" | "expired" | "reused" | "unverified";
    };

export const rotateRefreshToken = async (
  rawToken: string,
): Promise<RotateRefreshTokenResult> => {
  if (isEmpty(trim(rawToken))) {
    return { ok: false, reason: "invalid" };
  }

  const tokenHash = hashRefreshToken(rawToken);
  const existing = await prisma.refreshToken.findUnique({
    where: { tokenHash },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          emailVerified: true,
          isAdmin: true,
          isActive: true,
        },
      },
    },
  });

  if (!existing) {
    return { ok: false, reason: "invalid" };
  }

  const now = new Date();

  // Reuse detection: if an already-revoked token is replayed, revoke the entire family.
  if (existing.revokedAt !== null) {
    await prisma.refreshToken.updateMany({
      where: {
        familyId: existing.familyId,
        revokedAt: null,
      },
      data: {
        revokedAt: now,
      },
    });
    return { ok: false, reason: "reused" };
  }

  if (existing.expiresAt <= now) {
    await prisma.refreshToken.updateMany({
      where: {
        id: existing.id,
        revokedAt: null,
      },
      data: {
        revokedAt: now,
      },
    });
    return { ok: false, reason: "expired" };
  }

  if (!existing.user.emailVerified || !existing.user.isActive) {
    await prisma.refreshToken.updateMany({
      where: {
        familyId: existing.familyId,
        revokedAt: null,
      },
      data: {
        revokedAt: now,
      },
    });
    return { ok: false, reason: "unverified" };
  }

  const nextRawToken = generateOpaqueToken(48);
  const nextTokenHash = hashRefreshToken(nextRawToken);
  const nextExpiresAt = getRefreshTokenExpiryDate();

  const rotated = await prisma.$transaction(async (tx) => {
    const revokeResult = await tx.refreshToken.updateMany({
      where: {
        id: existing.id,
        revokedAt: null,
      },
      data: {
        revokedAt: now,
      },
    });

    // Guard against concurrent double-use of the same refresh token.
    if (revokeResult.count === 0) {
      await tx.refreshToken.updateMany({
        where: {
          familyId: existing.familyId,
          revokedAt: null,
        },
        data: {
          revokedAt: now,
        },
      });
      return false;
    }

    await tx.refreshToken.create({
      data: {
        userId: existing.userId,
        tokenHash: nextTokenHash,
        expiresAt: nextExpiresAt,
        familyId: existing.familyId,
      },
    });

    return true;
  });

  if (!rotated) {
    return { ok: false, reason: "reused" };
  }

  return {
    ok: true,
    user: {
      id: existing.user.id,
      name: existing.user.name,
      email: existing.user.email,
      emailVerified: existing.user.emailVerified,
      isAdmin: existing.user.isAdmin,
    },
    refreshToken: nextRawToken,
    expiresAt: nextExpiresAt,
    familyId: existing.familyId,
  };
};

export const revokeRefreshTokenFamilyByRawToken = async (
  rawToken: string,
): Promise<void> => {
  if (isEmpty(trim(rawToken))) {
    return;
  }

  const tokenHash = hashRefreshToken(rawToken);
  const existing = await prisma.refreshToken.findUnique({
    where: { tokenHash },
    select: { familyId: true },
  });

  if (!existing) {
    return;
  }

  await prisma.refreshToken.updateMany({
    where: {
      familyId: existing.familyId,
      revokedAt: null,
    },
    data: {
      revokedAt: new Date(),
    },
  });
};

export const revokeAllUserRefreshTokens = async (
  userId: string,
): Promise<void> => {
  await prisma.refreshToken.updateMany({
    where: {
      userId,
      revokedAt: null,
    },
    data: {
      revokedAt: new Date(),
    },
  });
};

