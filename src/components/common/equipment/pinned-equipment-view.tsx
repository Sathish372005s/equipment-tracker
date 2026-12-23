"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Pin,
  PinOff,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import { UserAvatarMenu } from "@/components/common/auth/user-avatar-menu";
import {
  STATUS_META,
  formatCategoryLabel,
  formatShortDate,
} from "@/components/common/equipment/equipment-constants";
import {
  EquipmentDeleteDialog,
  EquipmentDetailDialog,
  EquipmentFormDialog,
} from "@/components/common/equipment/equipment-dialog";
import type { EquipmentFormSubmitValues } from "@/components/common/equipment/equipment-form";
import { NavSidebarSheet } from "@/components/common/layout/nav-sidebar-sheet";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { trpc } from "@/lib/trpc/client";
import type { AuthUser } from "@/types/auth";
import type { EquipmentListItem } from "@/types/equipment";

export const PinnedEquipmentView = ({ user }: { user: AuthUser }) => {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [detailItem, setDetailItem] = useState<EquipmentListItem | null>(null);
  const [editItem, setEditItem] = useState<EquipmentListItem | null>(null);
  const [deleteItem, setDeleteItem] = useState<EquipmentListItem | null>(null);
  const [formServerError, setFormServerError] = useState<string | null>(null);

  const utils = trpc.useUtils();

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  const queryInput = useMemo(
    () => ({
      page,
      pageSize,
      search: debouncedSearch || undefined,
      sortBy: "updatedAt" as const,
      sortOrder: "desc" as const,
    }),
    [page, debouncedSearch],
  );

  const pinnedQuery = trpc.equipment.getPinned.useQuery(queryInput);
  const categoriesQuery = trpc.category.getAll.useQuery();
  const employeesQuery = trpc.equipment.getEmployees.useQuery();

  const invalidateAll = useCallback(async () => {
    await Promise.all([
      utils.equipment.getPinned.invalidate(),
      utils.equipment.getRecentPins.invalidate(),
      utils.equipment.getAll.invalidate(),
      utils.equipment.getStats.invalidate(),
    ]);
  }, [utils]);

  const unpinMutation = trpc.equipment.unpin.useMutation({
    onMutate: async ({ equipmentId }) => {
      await utils.equipment.getPinned.cancel(queryInput);
      const previous = utils.equipment.getPinned.getData(queryInput);
      if (previous) {
        utils.equipment.getPinned.setData(queryInput, {
          ...previous,
          total: Math.max(0, previous.total - 1),
          items: previous.items.filter((item) => item.id !== equipmentId),
        });
      }
      return { previous };
    },
    onError: (error, _variables, context) => {
      if (context?.previous) {
        utils.equipment.getPinned.setData(queryInput, context.previous);
      }
      toast.error(error.message || "Failed to unpin equipment.");
    },
    onSettled: async () => {
      await invalidateAll();
    },
  });

  const updateMutation = trpc.equipment.update.useMutation({
    onSuccess: async () => {
      toast.success("Equipment updated successfully.");
      setEditItem(null);
      setFormServerError(null);
      await invalidateAll();
    },
    onError: (error) => {
      setFormServerError(error.message);
    },
  });

  const deleteMutation = trpc.equipment.delete.useMutation({
    onSuccess: async () => {
      toast.success("Equipment deleted successfully.");
      setDeleteItem(null);
      await invalidateAll();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to delete equipment.");
    },
  });

  const handleEditSubmit = (values: EquipmentFormSubmitValues) => {
    if (!editItem) return;
    setFormServerError(null);
    updateMutation.mutate({ id: editItem.id, ...values });
  };

  const items = pinnedQuery.data?.items ?? [];
  const total = pinnedQuery.data?.total ?? 0;
  const totalPages = pinnedQuery.data?.totalPages ?? 1;

  return (
    <main className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <NavSidebarSheet isAdmin={user.isAdmin} />
            <h1 className="text-lg font-semibold tracking-tight text-foreground sm:text-xl">
              Pinned Items
            </h1>
          </div>
          <UserAvatarMenu user={user} />
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-4 px-4 py-5 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search pinned equipment..."
              className="h-9 pl-9 text-sm"
            />
          </div>
          <p className="text-xs text-muted-foreground">
            {total} pinned item{total === 1 ? "" : "s"}
          </p>
        </div>

        {pinnedQuery.error ? (
          <Alert variant="destructive">
            <AlertTitle>Failed to load pinned items</AlertTitle>
            <AlertDescription className="flex items-center justify-between gap-2">
              <span>{pinnedQuery.error.message}</span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void pinnedQuery.refetch()}
              >
                Retry
              </Button>
            </AlertDescription>
          </Alert>
        ) : (
          <div className="rounded-xl border bg-card shadow-xs">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Equipment</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Assigned Employee</TableHead>
                  <TableHead>Updated</TableHead>
                  <TableHead className="text-right">Unpin</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pinnedQuery.isLoading ? (
                  Array.from({ length: 4 }).map((_, index) => (
                    <TableRow key={`pin-skel-${index}`}>
                      {Array.from({ length: 6 }).map((__, colIndex) => (
                        <TableCell key={`pin-skel-${index}-${colIndex}`}>
                          <Skeleton className="h-5 w-full max-w-[140px]" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : items.length > 0 ? (
                  items.map((item) => {
                    const meta = STATUS_META[item.status];
                    return (
                      <TableRow key={item.id}>
                        <TableCell>
                          <div className="flex items-start gap-2">
                            <Pin className="mt-0.5 size-3.5 shrink-0 fill-current text-primary" />
                            <div className="min-w-0 space-y-0.5">
                              <button
                                type="button"
                                onClick={() => setDetailItem(item)}
                                className="text-left font-medium text-foreground hover:underline cursor-pointer"
                              >
                                {item.name}
                              </button>
                              {item.description && (
                                <p className="line-clamp-1 text-xs text-muted-foreground">
                                  {item.description}
                                </p>
                              )}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="inline-flex rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-foreground whitespace-nowrap">
                            {formatCategoryLabel(item.category)}
                          </span>
                        </TableCell>
                        <TableCell>
                          <Badge className={meta.badgeClass}>
                            <span
                              className={`size-1.5 rounded-full ${meta.dotClass}`}
                            />
                            {meta.label}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                          {item.assignedTo ? item.assignedTo.name : "Unassigned"}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                          {formatShortDate(item.updatedAt)}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-8 text-muted-foreground hover:text-destructive"
                            aria-label={`Unpin ${item.name}`}
                            title="Unpin"
                            disabled={unpinMutation.isPending}
                            onClick={() =>
                              unpinMutation.mutate({ equipmentId: item.id })
                            }
                          >
                            <PinOff className="size-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="h-44 text-center">
                      <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
                        <Pin className="size-8 opacity-50" />
                        <p className="text-sm font-medium text-foreground">
                          No pinned equipment yet
                        </p>
                        <p className="text-xs">
                          Click the pin icon next to any equipment name to save
                          it here.
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-end gap-2">
            <span className="text-xs text-muted-foreground">
              Page {page} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="icon"
              className="size-8"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              <ChevronLeft className="size-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="size-8"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        )}
      </div>

      <EquipmentDetailDialog
        item={detailItem}
        canModify={
          detailItem !== null &&
          (user.isAdmin || detailItem.createdById === user.id)
        }
        open={detailItem !== null}
        onOpenChange={(open) => {
          if (!open) setDetailItem(null);
        }}
        onEdit={(item) => {
          setFormServerError(null);
          setEditItem(item);
        }}
      />

      <EquipmentFormDialog
        open={editItem !== null}
        mode="edit"
        item={editItem ?? undefined}
        categories={categoriesQuery.data ?? []}
        employees={employeesQuery.data ?? []}
        isSubmitting={updateMutation.isPending}
        serverError={formServerError}
        onOpenChange={(open) => {
          if (!open) {
            setEditItem(null);
            setFormServerError(null);
          }
        }}
        onSubmit={handleEditSubmit}
      />

      <EquipmentDeleteDialog
        item={deleteItem}
        open={deleteItem !== null}
        isDeleting={deleteMutation.isPending}
        onOpenChange={(open) => {
          if (!open) setDeleteItem(null);
        }}
        onConfirm={() => {
          if (deleteItem) deleteMutation.mutate({ id: deleteItem.id });
        }}
      />
    </main>
  );
};

