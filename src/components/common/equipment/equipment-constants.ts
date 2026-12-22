import type { EquipmentListItem, EquipmentStatusType } from "@/types/equipment";

export const STATUS_META: Record<
  EquipmentStatusType,
  {
    label: string;
    badgeClass: string;
    dotClass: string;
    columnAccentClass: string;
  }
> = {
  AVAILABLE: {
    label: "Available",
    badgeClass: "border-emerald-500/30 bg-emerald-500/10 text-emerald-800",
    dotClass: "bg-emerald-500",
    columnAccentClass: "border-t-emerald-500",
  },
  IN_USE: {
    label: "In Use",
    badgeClass: "border-sky-500/30 bg-sky-500/10 text-sky-800",
    dotClass: "bg-sky-500",
    columnAccentClass: "border-t-sky-500",
  },
  MAINTENANCE: {
    label: "Maintenance",
    badgeClass: "border-amber-500/35 bg-amber-500/10 text-amber-900",
    dotClass: "bg-amber-500",
    columnAccentClass: "border-t-amber-500",
  },
  RETIRED: {
    label: "Retired",
    badgeClass: "border-slate-400/40 bg-slate-500/10 text-slate-700",
    dotClass: "bg-slate-400",
    columnAccentClass: "border-t-slate-400",
  },
};

const CATEGORY_TAG_PALETTE = [
  "bg-rose-500 text-white",
  "bg-orange-500 text-white",
  "bg-emerald-600 text-white",
  "bg-sky-600 text-white",
  "bg-indigo-600 text-white",
  "bg-teal-600 text-white",
] as const;

export const getCategoryTagClass = (categoryName: string): string => {
  let hash = 0;
  for (let i = 0; i < categoryName.length; i += 1) {
    hash = (hash * 31 + categoryName.charCodeAt(i)) >>> 0;
  }
  return CATEGORY_TAG_PALETTE[hash % CATEGORY_TAG_PALETTE.length]!;
};

export const getInitials = (name: string): string => {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`.toUpperCase();
};

export const formatCategoryLabel = (
  category: EquipmentListItem["category"],
): string => {
  if (category.parent) {
    return `${category.parent.name} / ${category.name}`;
  }
  return category.name;
};

export const formatShortDate = (value: Date | string): string => {
  const date = value instanceof Date ? value : new Date(value);
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
};

export const formatMonthDay = (value: Date | string): string => {
  const date = value instanceof Date ? value : new Date(value);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(date);
};

export const formatRelativeTime = (value: Date | string): string => {
  const date = value instanceof Date ? value : new Date(value);
  const diffSeconds = Math.round((Date.now() - date.getTime()) / 1000);

  if (diffSeconds < 60) return "just now";
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours} hour${diffHours === 1 ? "" : "s"} ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays} day${diffDays === 1 ? "" : "s"} ago`;
  const diffMonths = Math.floor(diffDays / 30);
  if (diffMonths < 12) return `about ${diffMonths} month${diffMonths === 1 ? "" : "s"} ago`;
  const diffYears = Math.floor(diffMonths / 12);
  return `${diffYears} year${diffYears === 1 ? "" : "s"} ago`;
};

export const formatDateTime = (value: Date | string): string => {
  const date = value instanceof Date ? value : new Date(value);
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
};

export const PAGE_SIZE_OPTIONS = [10, 20, 50] as const;
