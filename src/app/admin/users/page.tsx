import { Suspense } from "react";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { UsersAdminView } from "@/components/common/admin/users-admin-view";
import { SessionRefreshGate } from "@/components/common/auth/session-refresh-gate";
import { getAuthenticatedUserFromCookies } from "@/lib/auth/server";

export const metadata: Metadata = {
  title: "Users – Admin – EyeROV Equipment Tracker",
};

const AdminUsersContent = async () => {
  const user = await getAuthenticatedUserFromCookies();
  if (!user) {
    return <SessionRefreshGate />;
  }
  if (!user.isAdmin) {
    redirect("/dashboard");
  }
  return <UsersAdminView user={user} />;
};

const AdminUsersPage = () => {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background">
          <p className="text-sm text-muted-foreground">Loading users...</p>
        </div>
      }
    >
      <AdminUsersContent />
    </Suspense>
  );
};

export default AdminUsersPage;

