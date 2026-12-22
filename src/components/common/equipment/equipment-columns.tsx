"use client";

import type { ColumnDef } from "@tanstack/react-table";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Eye,
  MoreHorizontal,
  Pencil,
  SlidersHorizontal,
  Trash2,
  UserRound,
} from "lucide-react";
import {
  STATUS_META,
  formatCategoryLabel,
  formatShortDate,
} from "@/components/common/equipment/equipment-constants";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { EquipmentListItem } from "@/types/equipment";

const COLUMN_LABELS: Record<string, string> = {
  name: "Equipment",
  category: "Category",
  status: "Status",
  assignedTo: "Assigned Employee",
  createdAt: "Created Date",
  updatedAt: "Updated Date",
};

interface ColumnHandlers {
  currentUserId: string;
  onView: (item: EquipmentListItem) => void;
  onEdit: (item: EquipmentListItem) => void;
  onDelete: (item: EquipmentListItem) => void;
}

const SortableHeader = ({
  label,
  isSorted,
  onClick,
}: {
  label: string;
  isSorted: false | "asc" | "desc";
  onClick: () => void;
}) => (
  <Button
    type="button"
    variant="ghost"
    size="sm"
    className="-ml-2 h-8 px-2 font-medium text-foreground hover:text-foreground"
    onClick={onClick}
  >
    <span>{label}</span>
    {isSorted === "asc" ? (
      <ArrowUp className="size-3.5" />
    ) : isSorted === "desc" ? (
      <ArrowDown className="size-3.5" />
    ) : (
      <ArrowUpDown className="size-3.5 text-muted-foreground" />
    )}
  </Button>
);

export const createEquipmentColumns = (
  handlers: ColumnHandlers,
): ColumnDef<EquipmentListItem>[] => [
  {
    id: "select",
    enableSorting: false,
    enableHiding: false,
    header: ({ table }) => (
      <Checkbox
        checked={
          table.getIsAllPageRowsSelected() ||
          (table.getIsSomePageRowsSelected() && "indeterminate")
        }
        onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
        aria-label="Select all rows on current page"
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={(value) => row.toggleSelected(!!value)}
        aria-label={`Select ${row.original.name}`}
      />
    ),
  },
  {
    accessorKey: "name",
    enableSorting: true,
    header: ({ column }) => (
      <SortableHeader
        label="Equipment"
        isSorted={column.getIsSorted()}
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      />
    ),
    cell: ({ row }) => (
      <div className="min-w-[200px] max-w-[300px] space-y-0.5">
        <button
          type="button"
          onClick={() => handlers.onView(row.original)}
          className="text-left font-medium text-foreground hover:underline cursor-pointer"
        >
          {row.original.name}
        </button>
        {row.original.description && (
          <p className="line-clamp-1 text-xs text-muted-foreground">
            {row.original.description}
          </p>
        )}
      </div>
    ),
  },
  {
    id: "category",
    accessorFn: (row) => formatCategoryLabel(row.category),
    enableSorting: false,
    header: "Category",
    cell: ({ row }) => (
      <span className="inline-flex rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-foreground whitespace-nowrap">
        {formatCategoryLabel(row.original.category)}
      </span>
    ),
  },
  {
    accessorKey: "status",
    enableSorting: true,
    header: ({ column }) => (
      <SortableHeader
        label="Status"
        isSorted={column.getIsSorted()}
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      />
    ),
    cell: ({ row }) => {
      const meta = STATUS_META[row.original.status];
      return (
        <Badge className={meta.badgeClass}>
          <span className={`size-1.5 rounded-full ${meta.dotClass}`} />
          {meta.label}
        </Badge>
      );
    },
  },
  {
    id: "assignedTo",
    enableSorting: false,
    header: "Assigned Employee",
    cell: ({ row }) => {
      const employee = row.original.assignedTo;
      if (!employee) {
        return (
          <span className="text-xs text-muted-foreground">Unassigned</span>
        );
      }
      return (
        <div className="flex items-center gap-2 whitespace-nowrap">
          <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
            <UserRound className="size-3.5" />
          </div>
          <div className="leading-tight">
            <p className="text-xs font-medium text-foreground">
              {employee.name}
            </p>
            <p className="text-[11px] text-muted-foreground">{employee.email}</p>
          </div>
        </div>
      );
    },
  },
  {
    accessorKey: "createdAt",
    enableSorting: true,
    header: ({ column }) => (
      <SortableHeader
        label="Created"
        isSorted={column.getIsSorted()}
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      />
    ),
    cell: ({ row }) => (
      <span className="text-xs text-muted-foreground whitespace-nowrap">
        {formatShortDate(row.original.createdAt)}
      </span>
    ),
  },
  {
    accessorKey: "updatedAt",
    enableSorting: true,
    header: ({ column }) => (
      <SortableHeader
        label="Updated"
        isSorted={column.getIsSorted()}
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      />
    ),
    cell: ({ row }) => (
      <span className="text-xs text-muted-foreground whitespace-nowrap">
        {formatShortDate(row.original.updatedAt)}
      </span>
    ),
  },
  {
    id: "actions",
    enableSorting: false,
    enableHiding: false,
    header: ({ table }) => (
      <div className="flex justify-end">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="size-8 text-muted-foreground hover:text-foreground"
              aria-label="Toggle columns"
              title="Toggle columns"
            >
              <SlidersHorizontal className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuLabel>Toggle columns</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {table
              .getAllColumns()
              .filter((column) => column.getCanHide())
              .map((column) => (
                <DropdownMenuCheckboxItem
                  key={column.id}
                  checked={column.getIsVisible()}
                  onCheckedChange={(value) =>
                    column.toggleVisibility(Boolean(value))
                  }
                >
                  {COLUMN_LABELS[column.id] ?? column.id}
                </DropdownMenuCheckboxItem>
              ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    ),
    cell: ({ row }) => {
      const canModify = row.original.createdById === handlers.currentUserId;

      return (
        <div className="flex justify-end">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="size-8"
                aria-label={`Actions for ${row.original.name}`}
              >
                <MoreHorizontal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Actions</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => handlers.onView(row.original)}>
                <Eye />
                <span>View details</span>
              </DropdownMenuItem>
              {canModify && (
                <>
                  <DropdownMenuItem
                    onClick={() => handlers.onEdit(row.original)}
                  >
                    <Pencil />
                    <span>Edit</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={() => handlers.onDelete(row.original)}
                  >
                    <Trash2 />
                    <span>Delete</span>
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      );
    },
  },
];

