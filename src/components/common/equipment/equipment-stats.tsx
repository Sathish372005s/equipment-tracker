"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { EquipmentStats, EquipmentStatusType } from "@/types/equipment";

export type StatusFilterValue = EquipmentStatusType | "ALL";

interface EquipmentStatsProps {
  stats: EquipmentStats | undefined;
  isLoading: boolean;
  activeStatus: StatusFilterValue;
  onSelectStatus: (status: StatusFilterValue) => void;
}

interface StatCardConfig {
  status: StatusFilterValue;
  label: string;
  value: number;
  containerClass: string;
  dotClass: string;
  labelClass: string;
  countClass: string;
}

export const EquipmentStatsGrid = ({
  stats,
  isLoading,
  activeStatus,
  onSelectStatus,
}: EquipmentStatsProps) => {
  const items: StatCardConfig[] = [
    {
      status: "ALL",
      label: "Total Equipment",
      value: stats?.total ?? 0,
      containerClass:
        "bg-card border-border hover:border-slate-300 dark:hover:border-slate-600",
      dotClass: "bg-slate-400",
      labelClass: "text-slate-600 dark:text-slate-300",
      countClass: "text-foreground",
    },
    {
      status: "AVAILABLE",
      label: "Available",
      value: stats?.available ?? 0,
      containerClass:
        "bg-emerald-50/85 border-emerald-200/80 hover:border-emerald-300 dark:bg-emerald-950/35 dark:border-emerald-800/60 dark:hover:border-emerald-700",
      dotClass: "bg-emerald-500",
      labelClass: "text-emerald-700 dark:text-emerald-300",
      countClass: "text-foreground",
    },
    {
      status: "IN_USE",
      label: "In Use",
      value: stats?.inUse ?? 0,
      containerClass:
        "bg-sky-50/85 border-sky-200/80 hover:border-sky-300 dark:bg-sky-950/35 dark:border-sky-800/60 dark:hover:border-sky-700",
      dotClass: "bg-[#3367D1]",
      labelClass: "text-[#3367D1] dark:text-sky-300",
      countClass: "text-foreground",
    },
    {
      status: "MAINTENANCE",
      label: "Maintenance",
      value: stats?.maintenance ?? 0,
      containerClass:
        "bg-amber-50/85 border-amber-200/80 hover:border-amber-300 dark:bg-amber-950/35 dark:border-amber-800/60 dark:hover:border-amber-700",
      dotClass: "bg-amber-500",
      labelClass: "text-amber-700 dark:text-amber-300",
      countClass: "text-foreground",
    },
    {
      status: "RETIRED",
      label: "Retired",
      value: stats?.retired ?? 0,
      containerClass:
        "bg-rose-50/80 border-rose-200/80 hover:border-rose-300 dark:bg-rose-950/30 dark:border-rose-800/60 dark:hover:border-rose-700",
      dotClass: "bg-rose-500",
      labelClass: "text-rose-700 dark:text-rose-300",
      countClass: "text-rose-600 dark:text-rose-300",
    },
  ];

  return (
    <section
      aria-label="Equipment status filters"
      className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
    >
      {items.map((item) => {
        const isActive = activeStatus === item.status;

        const handleClick = () => {
          if (item.status === "ALL") {
            onSelectStatus("ALL");
            return;
          }
          onSelectStatus(isActive ? "ALL" : item.status);
        };

        return (
          <button
            key={item.status}
            type="button"
            onClick={handleClick}
            aria-pressed={isActive}
            className={cn(
              "group flex h-[96px] w-full flex-col justify-between rounded-xl border px-4 py-3.5 text-left shadow-xs transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer",
              item.containerClass,
              isActive &&
                "border-[#3367D1] ring-2 ring-[#3367D1]/25 dark:border-[#5a87e0] dark:ring-[#5a87e0]/30",
            )}
          >
            {isLoading ? (
              <Skeleton className="h-8 w-14" />
            ) : (
              <span
                className={cn(
                  "text-3xl font-bold leading-none tracking-tight",
                  item.countClass,
                )}
              >
                {item.value}
              </span>
            )}

            <span
              className={cn(
                "flex items-center gap-2 text-xs font-medium",
                item.labelClass,
              )}
            >
              <span
                className={cn("size-2 shrink-0 rounded-full", item.dotClass)}
              />
              <span>{item.label}</span>
            </span>
          </button>
        );
      })}
    </section>
  );
};
