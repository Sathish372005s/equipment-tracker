"use client";

import { useMemo, useState } from "react";
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type RowSelectionState,
  type SortingState,
  type VisibilityState,
} from "@tanstack/react-table";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  PackageOpen,
} from "lucide-react";
import { createEquipmentColumns } from "@/components/common/equipment/equipment-columns";
import { PAGE_SIZE_OPTIONS } from "@/components/common/equipment/equipment-constants";
import type { EquipmentFilterState } from "@/components/common/equipment/equipment-filters";
import { EquipmentToolbar } from "@/components/common/equipment/equipment-toolbar";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type {
  EquipmentCategoryItem,
  EquipmentEmployeeSummary,
  EquipmentListItem,
  EquipmentSortBy,
} from "@/types/equipment";

interface EquipmentTableProps {
  currentUserId: string;
  data: EquipmentListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  isLoading: boolean;
  isFetching: boolean;
  errorMessage: string | null;
  filters: EquipmentFilterState;
  categories: EquipmentCategoryItem[];
  employees: EquipmentEmployeeSummary[];
  onFiltersChange: (next: Partial<EquipmentFilterState>) => void;
  onResetFilters: () => void;
  onViewChange: (view: "table" | "board") => void;
  onPageChange: (nextPage: number) => void;
  onPageSizeChange: (nextPageSize: number) => void;
  onView: (item: EquipmentListItem) => void;
  onEdit: (item: EquipmentListItem) => void;
  onDelete: (item: EquipmentListItem) => void;
  onRetry: () => void;
}

export const EquipmentTable = ({
  currentUserId,
  data,
  total,
  page,
  pageSize,
  totalPages,
  isLoading,
  isFetching,
  errorMessage,
  filters,
  categories,
  employees,
  onFiltersChange,
  onResetFilters,
  onViewChange,
  onPageChange,
  onPageSizeChange,
  onView,
  onEdit,
  onDelete,
  onRetry,
}: EquipmentTableProps) => {
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});

  const columns = useMemo(
    () =>
      createEquipmentColumns({
        currentUserId,
        onView,
        onEdit,
        onDelete,
      }),
    [currentUserId, onView, onEdit, onDelete],
  );

  const sorting: SortingState = useMemo(
    () => [{ id: filters.sortBy, desc: filters.sortOrder === "desc" }],
    [filters.sortBy, filters.sortOrder],
  );

  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data,
    columns,
    pageCount: totalPages,
    manualPagination: true,
    manualSorting: true,
    manualFiltering: true,
    enableRowSelection: true,
    getRowId: (row) => row.id,
    state: {
      sorting,
      columnVisibility,
      rowSelection,
      pagination: {
        pageIndex: Math.max(0, page - 1),
        pageSize,
      },
    },
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    onSortingChange: (updater) => {
      const next = typeof updater === "function" ? updater(sorting) : updater;
      const first = next[0];
      if (!first) {
        onFiltersChange({ sortBy: "updatedAt", sortOrder: "desc" });
        return;
      }
      onFiltersChange({
        sortBy: first.id as EquipmentSortBy,
        sortOrder: first.desc ? "desc" : "asc",
      });
    },
    getCoreRowModel: getCoreRowModel(),
  });

  const selectedCount = Object.values(rowSelection).filter(Boolean).length;
  const startRow = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const endRow = Math.min(page * pageSize, total);

  return (
    <div className="space-y-4">
      <EquipmentToolbar
        filters={filters}
        onFiltersChange={onFiltersChange}
        onResetFilters={() => {
          setRowSelection({});
          onResetFilters();
        }}
        categories={categories}
        employees={employees}
        view="table"
        onViewChange={onViewChange}
        selectedCount={selectedCount}
      />

      {errorMessage ? (
        <Alert variant="destructive">
          <AlertCircle />
          <AlertTitle>Failed to load equipment</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>{errorMessage}</span>
            <Button variant="outline" size="sm" onClick={onRetry}>
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      ) : (
        <div
          className={`rounded-xl border bg-card shadow-xs transition-opacity ${
            isFetching && !isLoading ? "opacity-80" : "opacity-100"
          }`}
        >
          <Table>
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <TableHead key={header.id}>
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>

            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, index) => (
                  <TableRow key={`skeleton-${index}`}>
                    {columns.map((column, colIndex) => (
                      <TableCell key={`${column.id ?? colIndex}-${index}`}>
                        <Skeleton className="h-5 w-full max-w-[160px]" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : table.getRowModel().rows.length > 0 ? (
                table.getRowModel().rows.map((row) => (
                  <TableRow
                    key={row.id}
                    data-state={row.getIsSelected() ? "selected" : undefined}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id}>
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext(),
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={columns.length}
                    className="h-44 text-center"
                  >
                    <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
                      <PackageOpen className="size-9 opacity-60" />
                      <p className="text-sm font-medium text-foreground">
                        No equipment found
                      </p>
                      <p className="text-xs">
                        Adjust your filters or add a new piece of equipment.
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted-foreground">
          Showing <span className="font-medium text-foreground">{startRow}</span>{" "}
          to <span className="font-medium text-foreground">{endRow}</span> of{" "}
          <span className="font-medium text-foreground">{total}</span> equipment
          records
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Rows per page</span>
            <Select
              value={String(pageSize)}
              onValueChange={(value) => {
                setRowSelection({});
                onPageSizeChange(Number(value));
              }}
            >
              <SelectTrigger className="h-8 w-[72px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PAGE_SIZE_OPTIONS.map((size) => (
                  <SelectItem key={size} value={String(size)}>
                    {size}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-1">
            <span className="mr-2 text-xs text-muted-foreground">
              Page {page} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="icon"
              className="size-8"
              disabled={page <= 1 || isLoading}
              onClick={() => {
                setRowSelection({});
                onPageChange(1);
              }}
              aria-label="First page"
            >
              <ChevronsLeft className="size-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="size-8"
              disabled={page <= 1 || isLoading}
              onClick={() => {
                setRowSelection({});
                onPageChange(page - 1);
              }}
              aria-label="Previous page"
            >
              <ChevronLeft className="size-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="size-8"
              disabled={page >= totalPages || isLoading}
              onClick={() => {
                setRowSelection({});
                onPageChange(page + 1);
              }}
              aria-label="Next page"
            >
              <ChevronRight className="size-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="size-8"
              disabled={page >= totalPages || isLoading}
              onClick={() => {
                setRowSelection({});
                onPageChange(totalPages);
              }}
              aria-label="Last page"
            >
              <ChevronsRight className="size-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

