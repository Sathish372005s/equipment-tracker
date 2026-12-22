import { Suspense } from "react";
import type { Metadata } from "next";
import { SessionRefreshGate } from "@/components/common/auth/session-refresh-gate";
import { AnalyticsView } from "@/components/common/equipment/analytics-view";
import { getAuthenticatedUserFromCookies } from "@/lib/auth/server";

export const metadata: Metadata = {
  title: "My Analytics – EyeROV Equipment Tracker",
};

const AnalyticsContent = async () => {
  const user = await getAuthenticatedUserFromCookies();
  if (!user) {
    return <SessionRefreshGate />;
  }
  return <AnalyticsView user={user} />;
};

const AnalyticsPage = () => {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background">
          <p className="text-sm text-muted-foreground">Loading analytics...</p>
        </div>
      }
    >
      <AnalyticsContent />
    </Suspense>
  );
};

export default AnalyticsPage;

