import { hash, verify, type Options } from "@node-rs/argon2";
import isEmpty from "lodash/isEmpty";

// Algorithm.Argon2id === 2 (numeric literal avoids TS isolatedModules ambient const enum error).
const ARGON2_OPTIONS: Options = {
  algorithm: 2,
  memoryCost: 19_456, // 19 MiB (OWASP baseline for Argon2id)
  timeCost: 2,
  outputLen: 32,
  parallelism: 1,
};

export const hashPassword = async (password: string): Promise<string> => {
  return hash(password, ARGON2_OPTIONS);
};

export const verifyPassword = async (
  passwordHash: string,
  password: string,
): Promise<boolean> => {
  if (isEmpty(passwordHash) || isEmpty(password)) {
    return false;
  }

  try {
    return await verify(passwordHash, password);
  } catch {
    return false;
  }
};
