"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { trpc } from "@/lib/trpc/client";

export const SessionRefreshGate = () => {
  const router = useRouter();
  const hasAttemptedRef = useRef(false);

  const refreshMutation = trpc.auth.refreshToken.useMutation({
    onSuccess: () => {
      router.refresh();
    },
    onError: () => {
      router.replace("/login");
    },
  });

  useEffect(() => {
    if (hasAttemptedRef.current) {
      return;
    }
    hasAttemptedRef.current = true;
    refreshMutation.mutate();
  }, [refreshMutation]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" />
        <span>Verifying authentication...</span>
      </div>
    </div>
  );
};

