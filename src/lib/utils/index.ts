import { clsx, type ClassValue } from "clsx";
import isError from "lodash/isError";
import isObject from "lodash/isObject";
import isString from "lodash/isString";
import toLower from "lodash/toLower";
import trim from "lodash/trim";
import { twMerge } from "tailwind-merge";

export const cn = (...inputs: ClassValue[]): string => {
  return twMerge(clsx(inputs));
};

export const normalizeEmail = (email: string): string => {
  return toLower(trim(email));
};

export const getErrorMessage = (
  error: unknown,
  fallback = "Something went wrong. Please try again.",
): string => {
  if (isError(error) && error.message) {
    return error.message;
  }
  if (
    isObject(error) &&
    "message" in error &&
    isString((error as { message: unknown }).message)
  ) {
    return (error as { message: string }).message;
  }
  return fallback;
};

export const escapeHtml = (value: string): string => {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
};

export const getAppUrl = (): string => {
  const configured = trim(process.env.APP_URL ?? "");
  if (configured) {
    return configured.replace(/\/+$/, "");
  }
  return "http://localhost:3000";
};

