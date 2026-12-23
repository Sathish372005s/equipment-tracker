import { Suspense } from "react";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { CategoriesAdminView } from "@/components/common/admin/categories-admin-view";
import { SessionRefreshGate } from "@/components/common/auth/session-refresh-gate";
import { getAuthenticatedUserFromCookies } from "@/lib/auth/server";

export const metadata: Metadata = {
  title: "Categories – Admin – EyeROV Equipment Tracker",
};

const AdminCategoriesContent = async () => {
  const user = await getAuthenticatedUserFromCookies();
  if (!user) {
    return <SessionRefreshGate />;
  }
  if (!user.isAdmin) {
    redirect("/dashboard");
  }
  return <CategoriesAdminView user={user} />;
};

const AdminCategoriesPage = () => {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background">
          <p className="text-sm text-muted-foreground">
            Loading categories...
          </p>
        </div>
      }
    >
      <AdminCategoriesContent />
    </Suspense>
  );
};

export default AdminCategoriesPage;

