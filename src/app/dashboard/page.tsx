import { Suspense } from "react";
import type { Metadata } from "next";
import { SessionRefreshGate } from "@/components/common/auth/session-refresh-gate";
import { EquipmentDashboard } from "@/components/common/equipment/equipment-dashboard";
import { getAuthenticatedUserFromCookies } from "@/lib/auth/server";

export const metadata: Metadata = {
  title: "Equipment Dashboard – EyeROV Equipment Tracker",
};

const DashboardContent = async () => {
  const user = await getAuthenticatedUserFromCookies();

  if (!user) {
    return <SessionRefreshGate />;
  }

  return <EquipmentDashboard user={user} />;
};

const DashboardFallback = () => (
  <div className="flex min-h-screen items-center justify-center bg-background">
    <p className="text-sm text-muted-foreground">
      Loading equipment dashboard...
    </p>
  </div>
);

const DashboardPage = () => {
  return (
    <Suspense fallback={<DashboardFallback />}>
      <DashboardContent />
    </Suspense>
  );
};

export default DashboardPage;
