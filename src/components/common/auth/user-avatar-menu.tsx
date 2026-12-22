"use client";

import { useRouter } from "next/navigation";
import { Loader2, LogOut, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { getInitials } from "@/components/common/equipment/equipment-constants";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { trpc } from "@/lib/trpc/client";
import type { AuthUser } from "@/types/auth";

export const UserAvatarMenu = ({ user }: { user: AuthUser }) => {
  const router = useRouter();
  const utils = trpc.useUtils();
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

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

  const handleToggleTheme = () => {
    setTheme(isDark ? "light" : "dark");
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="rounded-full ring-2 ring-transparent transition-all hover:ring-primary/40 focus-visible:outline-none focus-visible:ring-primary cursor-pointer"
          aria-label="Open account menu"
        >
          <Avatar className="size-9 border border-primary/25">
            <AvatarFallback className="bg-primary text-primary-foreground text-xs font-semibold">
              {getInitials(user.name)}
            </AvatarFallback>
          </Avatar>
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="font-normal py-2">
          <div className="flex flex-col space-y-0.5">
            <p className="truncate text-sm font-semibold text-foreground">
              {user.name}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {user.email}
            </p>
          </div>
        </DropdownMenuLabel>

        <DropdownMenuSeparator />

        <DropdownMenuItem onClick={handleToggleTheme}>
          {isDark ? <Sun /> : <Moon />}
          <span>{isDark ? "Light mode" : "Dark mode"}</span>
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem
          variant="destructive"
          disabled={logoutMutation.isPending}
          onClick={() => logoutMutation.mutate()}
        >
          {logoutMutation.isPending ? (
            <Loader2 className="animate-spin" />
          ) : (
            <LogOut />
          )}
          <span>{logoutMutation.isPending ? "Signing out..." : "Logout"}</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

