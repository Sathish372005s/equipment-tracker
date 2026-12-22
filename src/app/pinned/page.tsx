import { Suspense } from "react";
import type { Metadata } from "next";
import { SessionRefreshGate } from "@/components/common/auth/session-refresh-gate";
import { PinnedEquipmentView } from "@/components/common/equipment/pinned-equipment-view";
import { getAuthenticatedUserFromCookies } from "@/lib/auth/server";

export const metadata: Metadata = {
  title: "Pinned Items – EyeROV Equipment Tracker",
};

const PinnedContent = async () => {
  const user = await getAuthenticatedUserFromCookies();
  if (!user) {
    return <SessionRefreshGate />;
  }
  return <PinnedEquipmentView user={user} />;
};

const PinnedPage = () => {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background">
          <p className="text-sm text-muted-foreground">
            Loading pinned items...
          </p>
        </div>
      }
    >
      <PinnedContent />
    </Suspense>
  );
};

export default PinnedPage;

