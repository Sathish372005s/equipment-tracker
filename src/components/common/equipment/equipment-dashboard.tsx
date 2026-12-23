"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { UserAvatarMenu } from "@/components/common/auth/user-avatar-menu";
import { NavSidebarSheet } from "@/components/common/layout/nav-sidebar-sheet";
import { EquipmentBoard } from "@/components/common/equipment/equipment-board";
import {
  EquipmentDeleteDialog,
  EquipmentDetailDialog,
  EquipmentFormDialog,
} from "@/components/common/equipment/equipment-dialog";
import {
  DEFAULT_EQUIPMENT_FILTERS,
  type EquipmentFilterState,
} from "@/components/common/equipment/equipment-filters";
import type { EquipmentFormSubmitValues } from "@/components/common/equipment/equipment-form";
import { EquipmentStatsGrid } from "@/components/common/equipment/equipment-stats";
import { EquipmentTable } from "@/components/common/equipment/equipment-table";
import { Button } from "@/components/ui/button";
import { useEquipmentSocket } from "@/hooks/use-equipment-socket";
import { trpc } from "@/lib/trpc/client";
import type { AuthUser } from "@/types/auth";
import type { EquipmentListItem, EquipmentStatusType } from "@/types/equipment";

const BOARD_PAGE_SIZE = 200;

export const EquipmentDashboard = ({ user }: { user: AuthUser }) => {
  const [scope, setScope] = useState<"all" | "mine">("all");
  const [view, setView] = useState<"table" | "board">("table");
  const [filters, setFilters] = useState<EquipmentFilterState>(
    DEFAULT_EQUIPMENT_FILTERS,
  );
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [formDialogState, setFormDialogState] = useState<{
    open: boolean;
    mode: "create" | "edit";
    item?: EquipmentListItem;
  }>(() => {
    if (
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).get("create") === "1"
    ) {
      return { open: true, mode: "create" };
    }
    return { open: false, mode: "create" };
  });
  const [detailItem, setDetailItem] = useState<EquipmentListItem | null>(null);
  const [deleteItem, setDeleteItem] = useState<EquipmentListItem | null>(null);
  const [formServerError, setFormServerError] = useState<string | null>(null);
  const [movingItemId, setMovingItemId] = useState<string | null>(null);

  useEquipmentSocket();
  const utils = trpc.useUtils();

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(filters.search);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [filters.search]);

  const sharedQueryFilters = useMemo(
    () => ({
      search: debouncedSearch || undefined,
      status: filters.status === "ALL" ? undefined : filters.status,
      categoryId: filters.categoryId === "ALL" ? undefined : filters.categoryId,
      subcategoryId:
        filters.subcategoryId === "ALL" ? undefined : filters.subcategoryId,
      assignedToId:
        filters.assignedToId === "ALL" ? undefined : filters.assignedToId,
      onlyMine: scope === "mine" ? true : undefined,
      sortBy: filters.sortBy,
      sortOrder: filters.sortOrder,
    }),
    [
      debouncedSearch,
      filters.status,
      filters.categoryId,
      filters.subcategoryId,
      filters.assignedToId,
      scope,
      filters.sortBy,
      filters.sortOrder,
    ],
  );

  const tableQueryInput = useMemo(
    () => ({
      ...sharedQueryFilters,
      page,
      pageSize,
    }),
    [sharedQueryFilters, page, pageSize],
  );

  const boardQueryInput = useMemo(
    () => ({
      ...sharedQueryFilters,
      page: 1,
      pageSize: BOARD_PAGE_SIZE,
    }),
    [sharedQueryFilters],
  );

  const statsQuery = trpc.equipment.getStats.useQuery(
    scope === "mine" ? { onlyMine: true } : undefined,
  );
  const categoriesQuery = trpc.category.getAll.useQuery();
  const employeesQuery = trpc.equipment.getEmployees.useQuery();

  const tableQuery = trpc.equipment.getAll.useQuery(tableQueryInput, {
    placeholderData: (previous) => previous,
  });

  const boardQuery = trpc.equipment.getAll.useQuery(boardQueryInput, {
    enabled: view === "board",
    placeholderData: (previous) => previous,
  });

  const invalidateAll = useCallback(async () => {
    await Promise.all([
      utils.equipment.getAll.invalidate(),
      utils.equipment.getStats.invalidate(),
      utils.category.getAll.invalidate(),
    ]);
  }, [utils]);

  const createMutation = trpc.equipment.create.useMutation({
    onSuccess: async () => {
      toast.success("Equipment added successfully.");
      setFormDialogState({ open: false, mode: "create" });
      setFormServerError(null);
      await invalidateAll();
    },
    onError: (error) => {
      setFormServerError(error.message);
    },
  });

  const updateMutation = trpc.equipment.update.useMutation({
    onSuccess: async () => {
      toast.success("Equipment updated successfully.");
      setFormDialogState({ open: false, mode: "create" });
      setFormServerError(null);
      await invalidateAll();
    },
    onError: (error) => {
      setFormServerError(error.message);
    },
  });

  // Dedicated status-move mutation with optimistic board cache update and rollback on error.
  const moveStatusMutation = trpc.equipment.update.useMutation({
    onMutate: async (variables) => {
      if (!variables.status) {
        return { previousBoard: undefined };
      }
      setMovingItemId(variables.id);
      await utils.equipment.getAll.cancel(boardQueryInput);
      const previousBoard = utils.equipment.getAll.getData(boardQueryInput);

      if (previousBoard) {
        utils.equipment.getAll.setData(boardQueryInput, {
          ...previousBoard,
          items: previousBoard.items.map((item) =>
            item.id === variables.id
              ? { ...item, status: variables.status! }
              : item,
          ),
        });
      }

      return { previousBoard };
    },
    onError: (error, _variables, context) => {
      if (context?.previousBoard) {
        utils.equipment.getAll.setData(boardQueryInput, context.previousBoard);
      }
      toast.error(error.message || "Failed to update equipment status.");
    },
    onSuccess: () => {
      toast.success("Equipment status updated.");
    },
    onSettled: async () => {
      setMovingItemId(null);
      await invalidateAll();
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

  const applyOptimisticPin = useCallback(
    async (equipmentId: string, nextPinned: boolean) => {
      await Promise.all([
        utils.equipment.getAll.cancel(tableQueryInput),
        utils.equipment.getAll.cancel(boardQueryInput),
      ]);

      const previousTable = utils.equipment.getAll.getData(tableQueryInput);
      const previousBoard = utils.equipment.getAll.getData(boardQueryInput);

      const patchItems = <T extends { items: EquipmentListItem[] }>(
        current: T | undefined,
      ): T | undefined => {
        if (!current) return current;
        return {
          ...current,
          items: current.items.map((item) =>
            item.id === equipmentId ? { ...item, isPinned: nextPinned } : item,
          ),
        };
      };

      utils.equipment.getAll.setData(tableQueryInput, (curr) =>
        patchItems(curr),
      );
      utils.equipment.getAll.setData(boardQueryInput, (curr) =>
        patchItems(curr),
      );
      setDetailItem((curr) =>
        curr && curr.id === equipmentId
          ? { ...curr, isPinned: nextPinned }
          : curr,
      );

      return { previousTable, previousBoard, previousPinned: !nextPinned };
    },
    [utils, tableQueryInput, boardQueryInput],
  );

  const rollbackOptimisticPin = useCallback(
    (
      equipmentId: string,
      context:
        | {
            previousTable: ReturnType<
              typeof utils.equipment.getAll.getData
            >;
            previousBoard: ReturnType<
              typeof utils.equipment.getAll.getData
            >;
            previousPinned: boolean;
          }
        | undefined,
    ) => {
      if (!context) return;
      if (context.previousTable) {
        utils.equipment.getAll.setData(tableQueryInput, context.previousTable);
      }
      if (context.previousBoard) {
        utils.equipment.getAll.setData(boardQueryInput, context.previousBoard);
      }
      setDetailItem((curr) =>
        curr && curr.id === equipmentId
          ? { ...curr, isPinned: context.previousPinned }
          : curr,
      );
    },
    [utils, tableQueryInput, boardQueryInput],
  );

  const invalidatePinQueries = useCallback(
    async (equipmentId: string) => {
      await Promise.all([
        utils.equipment.getAll.invalidate(),
        utils.equipment.getPinned.invalidate(),
        utils.equipment.getRecentPins.invalidate(),
        utils.equipment.getById.invalidate({ id: equipmentId }),
      ]);
    },
    [utils],
  );

  const pinMutation = trpc.equipment.pin.useMutation({
    onMutate: ({ equipmentId }) => applyOptimisticPin(equipmentId, true),
    onError: (error, variables, context) => {
      rollbackOptimisticPin(variables.equipmentId, context);
      toast.error(error.message || "Failed to pin equipment.");
    },
    onSettled: async (_data, _error, variables) => {
      await invalidatePinQueries(variables.equipmentId);
    },
  });

  const unpinMutation = trpc.equipment.unpin.useMutation({
    onMutate: ({ equipmentId }) => applyOptimisticPin(equipmentId, false),
    onError: (error, variables, context) => {
      rollbackOptimisticPin(variables.equipmentId, context);
      toast.error(error.message || "Failed to unpin equipment.");
    },
    onSettled: async (_data, _error, variables) => {
      await invalidatePinQueries(variables.equipmentId);
    },
  });

  const handleTogglePin = useCallback(
    (item: EquipmentListItem) => {
      if (item.isPinned) {
        unpinMutation.mutate({ equipmentId: item.id });
      } else {
        pinMutation.mutate({ equipmentId: item.id });
      }
    },
    [pinMutation, unpinMutation],
  );

  const handleFiltersChange = useCallback(
    (next: Partial<EquipmentFilterState>) => {
      setFilters((prev) => ({ ...prev, ...next }));
      setPage(1);
    },
    [],
  );

  const handleResetFilters = useCallback(() => {
    setFilters(DEFAULT_EQUIPMENT_FILTERS);
    setDebouncedSearch("");
    setPage(1);
  }, []);

  const handleOpenCreate = useCallback(() => {
    setFormServerError(null);
    setFormDialogState({ open: true, mode: "create" });
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("create") === "1") {
      window.history.replaceState({}, "", "/dashboard");
    }
  }, []);

  const handleOpenEdit = useCallback((item: EquipmentListItem) => {
    setFormServerError(null);
    setFormDialogState({ open: true, mode: "edit", item });
  }, []);

  const handleFormSubmit = useCallback(
    (values: EquipmentFormSubmitValues) => {
      setFormServerError(null);
      if (formDialogState.mode === "create") {
        createMutation.mutate(values);
      } else if (formDialogState.item) {
        updateMutation.mutate({
          id: formDialogState.item.id,
          ...values,
        });
      }
    },
    [formDialogState, createMutation, updateMutation],
  );

  const handleStatusMove = useCallback(
    (id: string, nextStatus: EquipmentStatusType) => {
      moveStatusMutation.mutate({ id, status: nextStatus });
    },
    [moveStatusMutation],
  );

  const categories = categoriesQuery.data ?? [];
  const employees = employeesQuery.data ?? [];

  return (
    <main className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <NavSidebarSheet
              isAdmin={user.isAdmin}
              onNewEquipment={handleOpenCreate}
            />
            <h1 className="text-lg font-semibold tracking-tight text-foreground sm:text-xl">
              Equipment Management
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            <Button
              size="sm"
              className="h-8 gap-1.5 px-3 text-xs"
              onClick={handleOpenCreate}
            >
              <Plus className="size-3.5" />
              <span className="hidden sm:inline">Add Equipment</span>
            </Button>
            <UserAvatarMenu user={user} />
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-4 px-4 py-5 sm:px-6">
        <div
          role="tablist"
          aria-label="Equipment ownership scope"
          className="inline-flex h-8 items-center rounded-lg border bg-muted p-0.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={scope === "all"}
            onClick={() => {
              setScope("all");
              setPage(1);
            }}
            className={`inline-flex h-7 items-center rounded-md px-3 text-xs font-medium transition-all cursor-pointer ${
              scope === "all"
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            All
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={scope === "mine"}
            onClick={() => {
              setScope("mine");
              setPage(1);
            }}
            className={`inline-flex h-7 items-center rounded-md px-3 text-xs font-medium transition-all cursor-pointer ${
              scope === "mine"
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            My Items
          </button>
        </div>

        <EquipmentStatsGrid
          stats={statsQuery.data}
          isLoading={statsQuery.isLoading}
          activeStatus={filters.status}
          onSelectStatus={(status) => handleFiltersChange({ status })}
        />

        {view === "table" ? (
          <EquipmentTable
            currentUserId={user.id}
            isAdmin={user.isAdmin}
            data={tableQuery.data?.items ?? []}
            total={tableQuery.data?.total ?? 0}
            page={tableQuery.data?.page ?? page}
            pageSize={tableQuery.data?.pageSize ?? pageSize}
            totalPages={tableQuery.data?.totalPages ?? 1}
            isLoading={tableQuery.isLoading}
            isFetching={tableQuery.isFetching}
            errorMessage={tableQuery.error?.message ?? null}
            filters={filters}
            categories={categories}
            employees={employees}
            onFiltersChange={handleFiltersChange}
            onResetFilters={handleResetFilters}
            onViewChange={setView}
            onPageChange={setPage}
            onPageSizeChange={(nextSize) => {
              setPageSize(nextSize);
              setPage(1);
            }}
            onTogglePin={handleTogglePin}
            onView={setDetailItem}
            onEdit={handleOpenEdit}
            onDelete={setDeleteItem}
            onRetry={() => void tableQuery.refetch()}
          />
        ) : (
          <EquipmentBoard
            currentUserId={user.id}
            isAdmin={user.isAdmin}
            items={boardQuery.data?.items ?? []}
            isLoading={boardQuery.isLoading}
            errorMessage={boardQuery.error?.message ?? null}
            updatingId={movingItemId}
            filters={filters}
            categories={categories}
            employees={employees}
            onFiltersChange={handleFiltersChange}
            onResetFilters={handleResetFilters}
            onViewChange={setView}
            onStatusMove={handleStatusMove}
            onTogglePin={handleTogglePin}
            onView={setDetailItem}
            onEdit={handleOpenEdit}
            onDelete={setDeleteItem}
            onRetry={() => void boardQuery.refetch()}
          />
        )}
      </div>

      <EquipmentFormDialog
        open={formDialogState.open}
        mode={formDialogState.mode}
        item={formDialogState.item}
        categories={categories}
        employees={employees}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
        serverError={formServerError}
        onOpenChange={(open) => {
          setFormDialogState((prev) => ({ ...prev, open }));
          if (!open) {
            setFormServerError(null);
          }
        }}
        onSubmit={handleFormSubmit}
      />

      <EquipmentDetailDialog
        item={detailItem}
        canModify={
          detailItem !== null &&
          (user.isAdmin || detailItem.createdById === user.id)
        }
        open={detailItem !== null}
        onOpenChange={(open) => {
          if (!open) {
            setDetailItem(null);
          }
        }}
        onEdit={handleOpenEdit}
      />

      <EquipmentDeleteDialog
        item={deleteItem}
        open={deleteItem !== null}
        isDeleting={deleteMutation.isPending}
        onOpenChange={(open) => {
          if (!open) {
            setDeleteItem(null);
          }
        }}
        onConfirm={() => {
          if (deleteItem) {
            deleteMutation.mutate({ id: deleteItem.id });
          }
        }}
      />
    </main>
  );
};

