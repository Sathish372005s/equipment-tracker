"use client";

import { memo } from "react";
import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import {
  Calendar,
  Eye,
  GripVertical,
  MoreHorizontal,
  Pencil,
  Pin,
  Trash2,
} from "lucide-react";
import {
  STATUS_META,
  formatMonthDay,
  formatRelativeTime,
  getCategoryTagClass,
  getInitials,
} from "@/components/common/equipment/equipment-constants";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import type { EquipmentListItem } from "@/types/equipment";

interface EquipmentCardProps {
  item: EquipmentListItem;
  canModify?: boolean;
  isOverlay?: boolean;
  isUpdating?: boolean;
  onTogglePin?: (item: EquipmentListItem) => void;
  onView?: (item: EquipmentListItem) => void;
  onEdit?: (item: EquipmentListItem) => void;
  onDelete?: (item: EquipmentListItem) => void;
}

const EquipmentCardComponent = ({
  item,
  canModify = true,
  isOverlay = false,
  isUpdating = false,
  onTogglePin,
  onView,
  onEdit,
  onDelete,
}: EquipmentCardProps) => {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: item.id,
      data: {
        type: "equipment",
        status: item.status,
        item,
      },
      disabled: isOverlay || isUpdating || !canModify,
    });

  const style = isOverlay
    ? undefined
    : {
        transform: CSS.Translate.toString(transform),
      };

  const statusMeta = STATUS_META[item.status];
  const parentLabel = item.category.parent?.name ?? item.category.name;
  const subLabel = item.category.parent ? item.category.name : "General";
  const tagClass = getCategoryTagClass(item.category.name);

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "group relative rounded-xl border border-border bg-card p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all hover:border-primary/40 hover:shadow-sm",
        isDragging && "opacity-35 ring-2 ring-primary/30",
        isOverlay && "rotate-[1.5deg] border-primary/40 shadow-xl ring-2 ring-primary/20",
        isUpdating && "opacity-65",
      )}
    >
      {/* Top row: Category pill + Status pill */}
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <span className="inline-flex max-w-[60%] items-center truncate rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
          {parentLabel}
        </span>

        <div className="flex items-center gap-1">
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold",
              statusMeta.badgeClass,
            )}
          >
            <span className={cn("size-1.5 rounded-full", statusMeta.dotClass)} />
            {statusMeta.label}
          </span>

          {!isOverlay && (onView || onEdit || onDelete) && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-6 shrink-0 text-muted-foreground opacity-70 transition-opacity hover:opacity-100 group-hover:opacity-100"
                  aria-label={`Actions for ${item.name}`}
                >
                  <MoreHorizontal className="size-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {onView && (
                  <DropdownMenuItem onClick={() => onView(item)}>
                    <Eye />
                    <span>View details</span>
                  </DropdownMenuItem>
                )}
                {canModify && onEdit && (
                  <DropdownMenuItem onClick={() => onEdit(item)}>
                    <Pencil />
                    <span>Edit</span>
                  </DropdownMenuItem>
                )}
                {canModify && onDelete && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      variant="destructive"
                      onClick={() => onDelete(item)}
                    >
                      <Trash2 />
                      <span>Delete</span>
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>

      {/* Title + pin icon + drag handle */}
      <div className="mb-1.5 flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-start gap-1.5">
          {!isOverlay && onTogglePin && (
            <button
              type="button"
              onPointerDown={(event) => event.stopPropagation()}
              onClick={(event) => {
                event.stopPropagation();
                onTogglePin(item);
              }}
              aria-label={
                item.isPinned ? `Unpin ${item.name}` : `Pin ${item.name}`
              }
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
          )}
          <button
            type="button"
            onClick={() => onView?.(item)}
            className="line-clamp-2 text-left text-[14px] font-semibold leading-snug text-foreground hover:text-primary hover:underline cursor-pointer"
          >
            {item.name}
          </button>
        </div>

        {canModify && (
          <button
            type="button"
            className="mt-0.5 shrink-0 cursor-grab rounded p-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:cursor-grabbing"
            aria-label={`Drag ${item.name}`}
            {...attributes}
            {...listeners}
          >
            <GripVertical className="size-4" />
          </button>
        )}
      </div>

      {/* Subtitle (description or category context) */}
      <p className="mb-2.5 line-clamp-1 text-xs text-muted-foreground">
        {item.description ? item.description : `Category: ${subLabel}`}
      </p>

      {/* Subcategory Tag pill */}
      <div className="mb-3.5 flex flex-wrap items-center gap-1.5">
        <span
          className={cn(
            "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium",
            tagClass,
          )}
        >
          {subLabel}
        </span>
      </div>

      {/* Bottom footer: Assignee avatar + Date/Relative time */}
      <div className="flex items-end justify-between gap-2 pt-0.5">
        <div className="flex min-w-0 items-center gap-1.5">
          {item.assignedTo ? (
            <>
              <span
                title={`Assigned to ${item.assignedTo.name}`}
                className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-amber-100 text-[10px] font-bold text-amber-800 ring-2 ring-background"
              >
                {getInitials(item.assignedTo.name)}
              </span>
              <span className="truncate text-[11px] font-medium text-foreground/80">
                {item.assignedTo.name}
              </span>
            </>
          ) : (
            <span className="inline-flex h-6 items-center rounded-full bg-muted px-2 text-[10px] font-medium text-muted-foreground">
              Unassigned
            </span>
          )}
        </div>

        <div className="shrink-0 text-right leading-tight">
          <div className="flex items-center justify-end gap-1 text-[11px] font-medium text-foreground/80">
            <Calendar className="size-3 text-muted-foreground" />
            <span>{formatMonthDay(item.updatedAt)}</span>
          </div>
          <p className="text-[10px] text-muted-foreground">
            {formatRelativeTime(item.updatedAt)}
          </p>
        </div>
      </div>
    </div>
  );
};

export const EquipmentCard = memo(EquipmentCardComponent);
