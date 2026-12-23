"use client";

import type { ColumnDef } from "@tanstack/react-table";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Eye,
  MoreHorizontal,
  Pencil,
  Pin,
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
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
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
  isAdmin: boolean;
  onTogglePin: (item: EquipmentListItem) => void;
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
    accessorKey: "name",
    enableSorting: true,
    header: ({ column }) => (
      <SortableHeader
        label="Equipment"
        isSorted={column.getIsSorted()}
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      />
    ),
    cell: ({ row }) => {
      const item = row.original;
      return (
        <div className="flex min-w-[210px] max-w-[320px] items-start gap-2">
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              handlers.onTogglePin(item);
            }}
            aria-label={item.isPinned ? `Unpin ${item.name}` : `Pin ${item.name}`}
            aria-pressed={item.isPinned}
            title={item.isPinned ? "Unpin equipment" : "Pin equipment"}
            className={cn(
              "mt-0.5 shrink-0 rounded p-0.5 transition-colors hover:bg-accent cursor-pointer",
              item.isPinned
                ? "text-primary"
                : "text-muted-foreground/60 hover:text-primary",
            )}
          >
            <Pin className={cn("size-3.5", item.isPinned && "fill-current")} />
          </button>

          <div className="min-w-0 space-y-0.5">
            <button
              type="button"
              onClick={() => handlers.onView(item)}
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
      );
    },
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
      const canModify =
        handlers.isAdmin || row.original.createdById === handlers.currentUserId;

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

