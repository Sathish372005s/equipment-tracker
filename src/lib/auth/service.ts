import { TRPCError } from "@trpc/server";
import { buildOtpVerificationEmail } from "@/lib/email/templates";
import { sendEmail } from "@/lib/email/mailer";
import { signAccessToken } from "@/lib/auth/jwt";
import {
  OTP_MAX_ATTEMPTS,
  OTP_RESEND_COOLDOWN_SECONDS,
  OTP_TTL_MINUTES,
  generateOtpCode,
  getOtpExpiryDate,
  hashOtp,
  verifyOtpHash,
} from "@/lib/auth/otp";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import {
  issueRefreshToken,
  revokeRefreshTokenFamilyByRawToken,
  rotateRefreshToken,
} from "@/lib/auth/token";
import type {
  LoginInput,
  RegisterInput,
  ResendOtpInput,
  VerifyOtpInput,
} from "@/lib/auth/validation";
import { prisma } from "@/lib/prisma";
import { normalizeEmail } from "@/lib/utils";
import type { AuthUser, IssuedTokenPair } from "@/types/auth";

export const issueTokenPairForUser = async (
  user: AuthUser,
): Promise<IssuedTokenPair> => {
  const [access, refresh] = await Promise.all([
    signAccessToken(user),
    issueRefreshToken(user.id),
  ]);

  return {
    accessToken: access.token,
    refreshToken: refresh.rawToken,
    accessTokenExpiresAt: access.expiresAt,
    refreshTokenExpiresAt: refresh.expiresAt,
    familyId: refresh.familyId,
  };
};

const enforceOtpResendCooldown = async (email: string): Promise<void> => {
  const latestOtp = await prisma.verificationOTP.findFirst({
    where: { email },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true },
  });

  if (!latestOtp) {
    return;
  }

  const elapsedSeconds = Math.floor(
    (Date.now() - latestOtp.createdAt.getTime()) / 1000,
  );
  const remainingSeconds = OTP_RESEND_COOLDOWN_SECONDS - elapsedSeconds;

  if (remainingSeconds > 0) {
    throw new TRPCError({
      code: "TOO_MANY_REQUESTS",
      message: `Please wait ${remainingSeconds} seconds before requesting a new code.`,
    });
  }
};

const createAndEmailOtp = async (
  email: string,
  name: string,
): Promise<void> => {
  const now = new Date();
  const otp = generateOtpCode();
  const otpHash = hashOtp(email, otp);
  const expiresAt = getOtpExpiryDate();

  await prisma.$transaction([
    prisma.verificationOTP.updateMany({
      where: {
        email,
        verified: false,
        expiresAt: { gt: now },
      },
      data: {
        expiresAt: now,
      },
    }),
    prisma.verificationOTP.create({
      data: {
        email,
        otpHash,
        expiresAt,
      },
    }),
  ]);

  const emailContent = buildOtpVerificationEmail(name, otp, OTP_TTL_MINUTES);
  await sendEmail({
    to: email,
    subject: emailContent.subject,
    html: emailContent.html,
    text: emailContent.text,
  });
};

export const registerUser = async (
  input: RegisterInput,
): Promise<{ success: true; email: string; message: string; emailSent: boolean }> => {
  const email = normalizeEmail(input.email);

  const existingUser = await prisma.user.findUnique({
    where: { email },
    select: { id: true, emailVerified: true },
  });

  if (existingUser) {
    throw new TRPCError({
      code: "CONFLICT",
      message: existingUser.emailVerified
        ? "An account with this email already exists. Please sign in."
        : "An account with this email is already pending verification. Please verify your email or request a new code.",
    });
  }

  const passwordHash = await hashPassword(input.password);

  // Only the very first user stored in the database gets isAdmin = true.
  const user = await prisma.$transaction(async (tx) => {
    const existingCount = await tx.user.count();
    return tx.user.create({
      data: {
        name: input.name,
        email,
        passwordHash,
        emailVerified: false,
        isAdmin: existingCount === 0,
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        email: true,
      },
    });
  });

  try {
    await createAndEmailOtp(user.email, user.name);
  } catch {
    return {
      success: true,
      email: user.email,
      emailSent: false,
      message:
        "Account created, but we could not send the verification email. Please check your mail configuration and use Resend OTP.",
    };
  }

  return {
    success: true,
    email: user.email,
    emailSent: true,
    message:
      "Registration successful. Please enter the 6-digit verification code sent to your email.",
  };
};

export const verifyUserOtp = async (
  input: VerifyOtpInput,
): Promise<{ success: true; message: string }> => {
  const email = normalizeEmail(input.email);
  const now = new Date();

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, emailVerified: true },
  });

  if (!user) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Invalid or expired verification code.",
    });
  }

  if (user.emailVerified) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "This email address is already verified. Please sign in.",
    });
  }

  const record = await prisma.verificationOTP.findFirst({
    where: {
      email,
      verified: false,
    },
    orderBy: { createdAt: "desc" },
  });

  if (!record) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "No active verification code found. Please request a new code.",
    });
  }

  if (record.expiresAt <= now) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Verification code has expired. Please request a new code.",
    });
  }

  if (record.attempts >= OTP_MAX_ATTEMPTS) {
    throw new TRPCError({
      code: "TOO_MANY_REQUESTS",
      message: "Maximum verification attempts reached. Please request a new code.",
    });
  }

  const isMatch = verifyOtpHash(email, input.otp, record.otpHash);

  if (!isMatch) {
    const updated = await prisma.verificationOTP.update({
      where: { id: record.id },
      data: {
        attempts: { increment: 1 },
      },
      select: { attempts: true },
    });

    const remaining = Math.max(0, OTP_MAX_ATTEMPTS - updated.attempts);
    throw new TRPCError({
      code: remaining === 0 ? "TOO_MANY_REQUESTS" : "BAD_REQUEST",
      message:
        remaining === 0
          ? "Maximum verification attempts reached. Please request a new code."
          : `Invalid verification code. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`,
    });
  }

  await prisma.$transaction(async (tx) => {
    const consumed = await tx.verificationOTP.updateMany({
      where: {
        id: record.id,
        verified: false,
        expiresAt: { gt: now },
        attempts: { lt: OTP_MAX_ATTEMPTS },
      },
      data: {
        verified: true,
      },
    });

    if (consumed.count === 0) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Verification code is no longer valid. Please request a new code.",
      });
    }

    await tx.verificationOTP.updateMany({
      where: {
        email,
        verified: false,
        id: { not: record.id },
      },
      data: {
        expiresAt: now,
      },
    });

    await tx.user.update({
      where: { id: user.id },
      data: { emailVerified: true },
    });
  });

  return {
    success: true,
    message: "Email verified successfully. You can now sign in.",
  };
};

export const resendUserOtp = async (
  input: ResendOtpInput,
): Promise<{ success: true; message: string; cooldownSeconds: number }> => {
  const email = normalizeEmail(input.email);

  const user = await prisma.user.findUnique({
    where: { email },
    select: { name: true, email: true, emailVerified: true },
  });

  if (!user || user.emailVerified) {
    return {
      success: true,
      cooldownSeconds: OTP_RESEND_COOLDOWN_SECONDS,
      message:
        "If an unverified account exists for this email, a new verification code has been sent.",
    };
  }

  await enforceOtpResendCooldown(email);

  try {
    await createAndEmailOtp(user.email, user.name);
  } catch {
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message:
        "Unable to send verification email right now. Please check your SMTP configuration and try again.",
    });
  }

  return {
    success: true,
    cooldownSeconds: OTP_RESEND_COOLDOWN_SECONDS,
    message: "A new 6-digit verification code has been sent to your email.",
  };
};

export const loginUser = async (
  input: LoginInput,
): Promise<{ user: AuthUser; tokens: IssuedTokenPair }> => {
  const email = normalizeEmail(input.email);

  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      name: true,
      email: true,
      passwordHash: true,
      emailVerified: true,
      isAdmin: true,
      isActive: true,
    },
  });

  if (!user || !user.passwordHash) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Invalid email or password.",
    });
  }

  const isPasswordValid = await verifyPassword(
    user.passwordHash,
    input.password,
  );

  if (!isPasswordValid) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Invalid email or password.",
    });
  }

  if (!user.emailVerified) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message:
        "Your email address is not verified yet. Please verify your email before signing in.",
    });
  }

  if (!user.isActive) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message:
        "Your account has been disabled. Please contact an administrator.",
    });
  }

  const authUser: AuthUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    emailVerified: user.emailVerified,
    isAdmin: user.isAdmin,
  };

  const tokens = await issueTokenPairForUser(authUser);

  return {
    user: authUser,
    tokens,
  };
};

export const refreshUserTokens = async (
  rawRefreshToken: string | undefined,
): Promise<{ user: AuthUser; tokens: IssuedTokenPair }> => {
  if (!rawRefreshToken) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Refresh token is missing.",
    });
  }

  const result = await rotateRefreshToken(rawRefreshToken);

  if (!result.ok) {
    const message =
      result.reason === "reused"
        ? "Refresh token reuse detected. Please sign in again."
        : result.reason === "expired"
          ? "Your session has expired. Please sign in again."
          : "Invalid refresh token. Please sign in again.";

    throw new TRPCError({
      code: "UNAUTHORIZED",
      message,
    });
  }

  const access = await signAccessToken(result.user);

  return {
    user: result.user,
    tokens: {
      accessToken: access.token,
      refreshToken: result.refreshToken,
      accessTokenExpiresAt: access.expiresAt,
      refreshTokenExpiresAt: result.expiresAt,
      familyId: result.familyId,
    },
  };
};

export const logoutUser = async (
  rawRefreshToken: string | undefined,
): Promise<{ success: true; message: string }> => {
  if (rawRefreshToken) {
    await revokeRefreshTokenFamilyByRawToken(rawRefreshToken);
  }

  return {
    success: true,
    message: "Signed out successfully.",
  };
};

