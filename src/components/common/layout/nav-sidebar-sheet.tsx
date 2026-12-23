"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  FolderTree,
  LayoutDashboard,
  PanelLeft,
  Pin,
  Plus,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTrigger,
} from "@/components/ui/sheet";
import { trpc } from "@/lib/trpc/client";
import { cn } from "@/lib/utils";

interface NavSidebarSheetProps {
  isAdmin?: boolean;
  onNewEquipment?: () => void;
}

export const NavSidebarSheet = ({
  isAdmin = false,
  onNewEquipment,
}: NavSidebarSheetProps) => {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  const recentPinsQuery = trpc.equipment.getRecentPins.useQuery(undefined, {
    enabled: open,
  });

  const recentPins = recentPinsQuery.data ?? [];

  const handleNew = () => {
    setOpen(false);
    if (onNewEquipment) {
      onNewEquipment();
      return;
    }
    router.push("/dashboard?create=1");
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-7 shrink-0 text-muted-foreground hover:text-foreground"
          aria-label="Open navigation menu"
          title="Menu"
        >
          <PanelLeft className="size-4" />
        </Button>
      </SheetTrigger>

      <SheetContent side="left" className="w-[260px] sm:max-w-[260px] gap-0">
        <SheetHeader className="px-4 py-4">
          <SheetDescription className="text-sm font-semibold text-foreground">
            EyeROV Equipment Tracker
          </SheetDescription>
        </SheetHeader>

        <SheetBody className="flex flex-col gap-1 px-3 py-3">
          <button
            type="button"
            onClick={handleNew}
            className="mb-2 flex w-full items-center gap-2.5 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground shadow-xs transition-colors hover:bg-primary/90 cursor-pointer"
          >
            <Plus className="size-4 shrink-0" />
            <span>New</span>
          </button>

          <Link
            href="/dashboard"
            onClick={() => setOpen(false)}
            className={cn(
              "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              pathname === "/dashboard"
                ? "bg-accent text-primary"
                : "text-foreground/80 hover:bg-muted hover:text-foreground",
            )}
          >
            <LayoutDashboard className="size-4 shrink-0" />
            <span>Dashboard</span>
          </Link>

          <Link
            href="/analytics"
            onClick={() => setOpen(false)}
            className={cn(
              "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              pathname === "/analytics"
                ? "bg-accent text-primary"
                : "text-foreground/80 hover:bg-muted hover:text-foreground",
            )}
          >
            <BarChart3 className="size-4 shrink-0" />
            <span>Analytics</span>
          </Link>

          <Link
            href="/pinned"
            onClick={() => setOpen(false)}
            className={cn(
              "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              pathname === "/pinned"
                ? "bg-accent text-primary"
                : "text-foreground/80 hover:bg-muted hover:text-foreground",
            )}
          >
            <Pin className="size-4 shrink-0" />
            <span>Pinned Items</span>
          </Link>

          {isAdmin && (
            <>
              <Link
                href="/admin/users"
                onClick={() => setOpen(false)}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  pathname === "/admin/users"
                    ? "bg-accent text-primary"
                    : "text-foreground/80 hover:bg-muted hover:text-foreground",
                )}
              >
                <Users className="size-4 shrink-0" />
                <span>Users</span>
              </Link>

              <Link
                href="/admin/categories"
                onClick={() => setOpen(false)}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  pathname === "/admin/categories"
                    ? "bg-accent text-primary"
                    : "text-foreground/80 hover:bg-muted hover:text-foreground",
                )}
              >
                <FolderTree className="size-4 shrink-0" />
                <span>Categories</span>
              </Link>
            </>
          )}

          <Separator className="my-3" />

          <div className="space-y-1">
            {recentPins.length > 0 ? (
              recentPins.map((pin) => (
                <Link
                  key={pin.id}
                  href="/pinned"
                  onClick={() => setOpen(false)}
                  className="block truncate rounded-md px-3 py-1.5 text-sm text-foreground/80 transition-colors hover:bg-muted hover:text-foreground"
                  title={pin.name}
                >
                  {pin.name}
                </Link>
              ))
            ) : (
              <p className="px-3 py-1.5 text-xs text-muted-foreground">
                No pinned items yet
              </p>
            )}
          </div>
        </SheetBody>
      </SheetContent>
    </Sheet>
  );
};
