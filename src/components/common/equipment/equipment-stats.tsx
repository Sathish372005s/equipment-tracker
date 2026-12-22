"use client";

import {
  Archive,
  CheckCircle2,
  Package,
  PlayCircle,
  Wrench,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { EquipmentStats } from "@/types/equipment";

interface EquipmentStatsProps {
  stats: EquipmentStats | undefined;
  isLoading: boolean;
}

export const EquipmentStatsGrid = ({
  stats,
  isLoading,
}: EquipmentStatsProps) => {
  const items = [
    {
      label: "Total Equipment",
      value: stats?.total ?? 0,
      icon: Package,
      iconClass: "bg-primary/10 text-primary",
    },
    {
      label: "Available",
      value: stats?.available ?? 0,
      icon: CheckCircle2,
      iconClass: "bg-emerald-500/10 text-emerald-700",
    },
    {
      label: "In Use",
      value: stats?.inUse ?? 0,
      icon: PlayCircle,
      iconClass: "bg-sky-500/10 text-sky-700",
    },
    {
      label: "Maintenance",
      value: stats?.maintenance ?? 0,
      icon: Wrench,
      iconClass: "bg-amber-500/10 text-amber-700",
    },
    {
      label: "Retired",
      value: stats?.retired ?? 0,
      icon: Archive,
      iconClass: "bg-slate-500/10 text-slate-600",
    },
  ];

  return (
    <section
      aria-label="Equipment statistics"
      className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
    >
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <Card key={item.label} className="gap-2 py-4">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 px-4 pb-0">
              <CardTitle className="text-xs font-medium text-muted-foreground">
                {item.label}
              </CardTitle>
              <div
                className={`flex size-8 items-center justify-center rounded-lg ${item.iconClass}`}
              >
                <Icon className="size-4" />
              </div>
            </CardHeader>
            <CardContent className="px-4">
              {isLoading ? (
                <Skeleton className="h-8 w-14" />
              ) : (
                <p className="text-2xl font-bold tracking-tight text-foreground">
                  {item.value}
                </p>
              )}
            </CardContent>
          </Card>
        );
      })}
    </section>
  );
};

