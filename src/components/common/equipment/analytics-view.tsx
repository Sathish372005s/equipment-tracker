"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  XAxis,
  YAxis,
} from "recharts";
import { AlertCircle, BarChart3, Layers, Package } from "lucide-react";
import { UserAvatarMenu } from "@/components/common/auth/user-avatar-menu";
import { NavSidebarSheet } from "@/components/common/layout/nav-sidebar-sheet";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/lib/trpc/client";
import type { AuthUser } from "@/types/auth";

const STATUS_COLORS: Record<string, string> = {
  AVAILABLE: "#10b981",
  IN_USE: "#3367d1",
  MAINTENANCE: "#f59e0b",
  RETIRED: "#f43f5e",
};

const statusChartConfig: ChartConfig = {
  count: {
    label: "Items",
    color: "#3367d1",
  },
};

const categoryChartConfig: ChartConfig = {
  count: {
    label: "Items",
    color: "#3367d1",
  },
};

const trendChartConfig: ChartConfig = {
  count: {
    label: "Created",
    color: "#3367d1",
  },
};

export const AnalyticsView = ({ user }: { user: AuthUser }) => {
  const analyticsQuery = trpc.equipment.getMyAnalytics.useQuery();
  const data = analyticsQuery.data;

  const statusData = data?.byStatus ?? [];
  const categoryData = data?.byCategory ?? [];
  const trendData = data?.monthlyCreated ?? [];

  return (
    <main className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <NavSidebarSheet />
            <h1 className="text-lg font-semibold tracking-tight text-foreground sm:text-xl">
              My Analytics
            </h1>
          </div>
          <UserAvatarMenu user={user} />
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-5 px-4 py-5 sm:px-6">
        {analyticsQuery.error ? (
          <Alert variant="destructive">
            <AlertCircle />
            <AlertTitle>Failed to load analytics</AlertTitle>
            <AlertDescription className="flex items-center justify-between gap-2">
              <span>{analyticsQuery.error.message}</span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void analyticsQuery.refetch()}
              >
                Retry
              </Button>
            </AlertDescription>
          </Alert>
        ) : (
          <>
            {/* Summary strip (strictly my created items) */}
            <div className="grid gap-3 sm:grid-cols-3">
              <Card className="gap-2 py-4">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 px-4 pb-0">
                  <CardTitle className="text-xs font-medium text-muted-foreground">
                    My Created Equipment
                  </CardTitle>
                  <Package className="size-4 text-primary" />
                </CardHeader>
                <CardContent className="px-4">
                  {analyticsQuery.isLoading ? (
                    <Skeleton className="h-8 w-16" />
                  ) : (
                    <p className="text-3xl font-bold text-foreground">
                      {data?.total ?? 0}
                    </p>
                  )}
                </CardContent>
              </Card>

              <Card className="gap-2 py-4">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 px-4 pb-0">
                  <CardTitle className="text-xs font-medium text-muted-foreground">
                    Categories Used
                  </CardTitle>
                  <Layers className="size-4 text-primary" />
                </CardHeader>
                <CardContent className="px-4">
                  {analyticsQuery.isLoading ? (
                    <Skeleton className="h-8 w-16" />
                  ) : (
                    <p className="text-3xl font-bold text-foreground">
                      {categoryData.length}
                    </p>
                  )}
                </CardContent>
              </Card>

              <Card className="gap-2 py-4">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 px-4 pb-0">
                  <CardTitle className="text-xs font-medium text-muted-foreground">
                    Available Ratio
                  </CardTitle>
                  <BarChart3 className="size-4 text-emerald-600" />
                </CardHeader>
                <CardContent className="px-4">
                  {analyticsQuery.isLoading ? (
                    <Skeleton className="h-8 w-16" />
                  ) : (
                    <p className="text-3xl font-bold text-foreground">
                      {data && data.total > 0
                        ? `${Math.round(
                            ((statusData.find((s) => s.status === "AVAILABLE")
                              ?.count ?? 0) /
                              data.total) *
                              100,
                          )}%`
                        : "0%"}
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Charts */}
            <div className="grid gap-4 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    My Equipment by Status
                  </CardTitle>
                  <CardDescription>
                    Distribution of equipment created by you
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {analyticsQuery.isLoading ? (
                    <Skeleton className="h-[260px] w-full" />
                  ) : (
                    <ChartContainer
                      config={statusChartConfig}
                      className="h-[260px] w-full"
                    >
                      <BarChart
                        data={statusData}
                        margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                      >
                        <CartesianGrid vertical={false} />
                        <XAxis
                          dataKey="label"
                          tickLine={false}
                          axisLine={false}
                          tickMargin={8}
                        />
                        <YAxis
                          allowDecimals={false}
                          tickLine={false}
                          axisLine={false}
                        />
                        <ChartTooltip
                          cursor={false}
                          content={<ChartTooltipContent />}
                        />
                        <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                          {statusData.map((entry) => (
                            <Cell
                              key={entry.status}
                              fill={STATUS_COLORS[entry.status] ?? "#3367d1"}
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ChartContainer>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    My Equipment by Category
                  </CardTitle>
                  <CardDescription>
                    Top-level categories of your created items
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {analyticsQuery.isLoading ? (
                    <Skeleton className="h-[260px] w-full" />
                  ) : categoryData.length > 0 ? (
                    <ChartContainer
                      config={categoryChartConfig}
                      className="h-[260px] w-full"
                    >
                      <BarChart
                        data={categoryData}
                        layout="vertical"
                        margin={{ top: 4, right: 16, left: 8, bottom: 4 }}
                      >
                        <CartesianGrid horizontal={false} />
                        <XAxis
                          type="number"
                          allowDecimals={false}
                          tickLine={false}
                          axisLine={false}
                        />
                        <YAxis
                          type="category"
                          dataKey="name"
                          width={100}
                          tickLine={false}
                          axisLine={false}
                        />
                        <ChartTooltip
                          cursor={false}
                          content={<ChartTooltipContent />}
                        />
                        <Bar
                          dataKey="count"
                          fill="#3367d1"
                          radius={[0, 6, 6, 0]}
                        />
                      </BarChart>
                    </ChartContainer>
                  ) : (
                    <div className="flex h-[260px] items-center justify-center text-sm text-muted-foreground">
                      No equipment created by you yet.
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Items Created (Last 6 Months)
                </CardTitle>
                <CardDescription>
                  Monthly trend of equipment you have added
                </CardDescription>
              </CardHeader>
              <CardContent>
                {analyticsQuery.isLoading ? (
                  <Skeleton className="h-[240px] w-full" />
                ) : (
                  <ChartContainer
                    config={trendChartConfig}
                    className="h-[240px] w-full"
                  >
                    <AreaChart
                      data={trendData}
                      margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient
                          id="fillCreated"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="5%"
                            stopColor="#3367d1"
                            stopOpacity={0.35}
                          />
                          <stop
                            offset="95%"
                            stopColor="#3367d1"
                            stopOpacity={0.02}
                          />
                        </linearGradient>
                      </defs>
                      <CartesianGrid vertical={false} />
                      <XAxis
                        dataKey="month"
                        tickLine={false}
                        axisLine={false}
                        tickMargin={8}
                      />
                      <YAxis
                        allowDecimals={false}
                        tickLine={false}
                        axisLine={false}
                      />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Area
                        type="monotone"
                        dataKey="count"
                        stroke="#3367d1"
                        strokeWidth={2}
                        fill="url(#fillCreated)"
                      />
                    </AreaChart>
                  </ChartContainer>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </main>
  );
};

