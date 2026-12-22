import { createHmac, randomInt, timingSafeEqual } from "crypto";
import isEmpty from "lodash/isEmpty";
import trim from "lodash/trim";
import { normalizeEmail } from "@/lib/utils";

export const OTP_LENGTH = 6;
export const OTP_TTL_MINUTES = 5;
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_RESEND_COOLDOWN_SECONDS = 60;

const getOtpSigningSecret = (): string => {
  const secret = trim(
    process.env.JWT_REFRESH_SECRET ?? process.env.JWT_ACCESS_SECRET ?? "",
  );
  if (isEmpty(secret) || secret.length < 32) {
    throw new Error(
      "JWT_REFRESH_SECRET must be set and at least 32 characters long.",
    );
  }
  return secret;
};

export const generateOtpCode = (): string => {
  return randomInt(0, 10 ** OTP_LENGTH)
    .toString()
    .padStart(OTP_LENGTH, "0");
};

export const getOtpExpiryDate = (): Date => {
  return new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000);
};

export const hashOtp = (email: string, otp: string): string => {
  const normalizedEmail = normalizeEmail(email);
  return createHmac("sha256", getOtpSigningSecret())
    .update(`eyerov:otp:v1:${normalizedEmail}:${trim(otp)}`)
    .digest("hex");
};

export const verifyOtpHash = (
  email: string,
  otp: string,
  expectedHash: string,
): boolean => {
  const candidateHash = hashOtp(email, otp);
  const candidateBuf = Buffer.from(candidateHash, "hex");
  const expectedBuf = Buffer.from(expectedHash, "hex");

  if (candidateBuf.length !== expectedBuf.length) {
    return false;
  }
  return timingSafeEqual(candidateBuf, expectedBuf);
};

