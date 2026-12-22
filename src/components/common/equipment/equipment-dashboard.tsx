"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Kanban,
  Plus,
  RefreshCw,
  ShieldCheck,
  TableProperties,
  Wifi,
  WifiOff,
} from "lucide-react";
import { toast } from "sonner";
import { LogoutButton } from "@/components/common/auth/logout-button";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  useEquipmentSocket,
  type SocketConnectionStatus,
} from "@/hooks/use-equipment-socket";
import { trpc } from "@/lib/trpc/client";
import type { AuthUser } from "@/types/auth";
import type { EquipmentListItem, EquipmentStatusType } from "@/types/equipment";

const BOARD_PAGE_SIZE = 200;

const SocketStatusBadge = ({ status }: { status: SocketConnectionStatus }) => {
  switch (status) {
    case "connected":
      return (
        <Badge variant="success" className="gap-1.5">
          <Wifi className="size-3" />
          Live Sync
        </Badge>
      );
    case "reconnecting":
    case "connecting":
      return (
        <Badge
          variant="outline"
          className="gap-1.5 border-amber-500/40 bg-amber-500/10 text-amber-900"
        >
          <RefreshCw className="size-3 animate-spin" />
          {status === "reconnecting" ? "Reconnecting..." : "Connecting..."}
        </Badge>
      );
    case "unauthorized":
      return (
        <Badge variant="destructive" className="gap-1.5">
          <WifiOff className="size-3" />
          Auth Expired
        </Badge>
      );
    case "disconnected":
    default:
      return (
        <Badge variant="secondary" className="gap-1.5">
          <WifiOff className="size-3" />
          Offline
        </Badge>
      );
  }
};

export const EquipmentDashboard = ({ user }: { user: AuthUser }) => {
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
  }>({ open: false, mode: "create" });
  const [detailItem, setDetailItem] = useState<EquipmentListItem | null>(null);
  const [deleteItem, setDeleteItem] = useState<EquipmentListItem | null>(null);
  const [formServerError, setFormServerError] = useState<string | null>(null);
  const [movingItemId, setMovingItemId] = useState<string | null>(null);

  const { status: socketStatus } = useEquipmentSocket();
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
      sortBy: filters.sortBy,
      sortOrder: filters.sortOrder,
    }),
    [
      debouncedSearch,
      filters.status,
      filters.categoryId,
      filters.subcategoryId,
      filters.assignedToId,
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

  const statsQuery = trpc.equipment.getStats.useQuery();
  const categoriesQuery = trpc.equipment.getCategories.useQuery();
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
      utils.equipment.getCategories.invalidate(),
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
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
              <ShieldCheck className="size-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-foreground sm:text-xl">
                Equipment Management
              </h1>
              <p className="text-xs text-muted-foreground sm:text-sm">
                EyeROV company-owned asset tracker · Signed in as{" "}
                <span className="font-medium text-foreground">{user.name}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <SocketStatusBadge status={socketStatus} />
            <Button onClick={handleOpenCreate}>
              <Plus />
              <span>Add Equipment</span>
            </Button>
            <LogoutButton />
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        <EquipmentStatsGrid
          stats={statsQuery.data}
          isLoading={statsQuery.isLoading}
        />

        <Tabs
          value={view}
          onValueChange={(next) => setView(next as "table" | "board")}
          className="space-y-4"
        >
          <div className="flex flex-wrap items-center justify-end gap-3">
            <TabsList>
              <TabsTrigger value="table">
                <TableProperties />
                <span>Table View</span>
              </TabsTrigger>
              <TabsTrigger value="board">
                <Kanban />
                <span>Board View</span>
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="table" className="mt-0">
            <EquipmentTable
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
              onPageChange={setPage}
              onPageSizeChange={(nextSize) => {
                setPageSize(nextSize);
                setPage(1);
              }}
              onView={setDetailItem}
              onEdit={handleOpenEdit}
              onDelete={setDeleteItem}
              onRetry={() => void tableQuery.refetch()}
            />
          </TabsContent>

          <TabsContent value="board" className="mt-0">
            <EquipmentBoard
              items={boardQuery.data?.items ?? []}
              isLoading={boardQuery.isLoading}
              errorMessage={boardQuery.error?.message ?? null}
              updatingId={movingItemId}
              filters={filters}
              categories={categories}
              employees={employees}
              onFiltersChange={handleFiltersChange}
              onResetFilters={handleResetFilters}
              onStatusMove={handleStatusMove}
              onView={setDetailItem}
              onEdit={handleOpenEdit}
              onDelete={setDeleteItem}
              onRetry={() => void boardQuery.refetch()}
            />
          </TabsContent>
        </Tabs>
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

