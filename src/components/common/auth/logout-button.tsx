"use client";

import { useRouter } from "next/navigation";
import { Loader2, LogOut } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc/client";

export const LogoutButton = () => {
  const router = useRouter();
  const utils = trpc.useUtils();

  const logoutMutation = trpc.auth.logout.useMutation({
    onSuccess: async () => {
      await utils.invalidate();
      toast.success("Signed out successfully.");
      router.push("/login");
      router.refresh();
    },
    onError: () => {
      toast.error("Unable to sign out. Redirecting to login.");
      router.push("/login");
      router.refresh();
    },
  });

  return (
    <Button
      type="button"
      variant="outline"
      disabled={logoutMutation.isPending}
      onClick={() => logoutMutation.mutate()}
    >
      {logoutMutation.isPending ? (
        <Loader2 className="animate-spin" />
      ) : (
        <LogOut />
      )}
      <span>{logoutMutation.isPending ? "Signing out..." : "Sign out"}</span>
    </Button>
  );
};

