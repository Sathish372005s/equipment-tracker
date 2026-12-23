"use client";

import { memo, useCallback, useMemo, useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import find from "lodash/find";
import groupBy from "lodash/groupBy";
import { AlertCircle } from "lucide-react";
import { Virtuoso } from "react-virtuoso";
import { EquipmentCard } from "@/components/common/equipment/equipment-card";
import { STATUS_META } from "@/components/common/equipment/equipment-constants";
import type { EquipmentFilterState } from "@/components/common/equipment/equipment-filters";
import { EquipmentToolbar } from "@/components/common/equipment/equipment-toolbar";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import {
  EQUIPMENT_STATUS_VALUES,
  type EquipmentCategoryItem,
  type EquipmentEmployeeSummary,
  type EquipmentListItem,
  type EquipmentStatusType,
} from "@/types/equipment";

interface EquipmentBoardProps {
  currentUserId: string;
  isAdmin: boolean;
  items: EquipmentListItem[];
  isLoading: boolean;
  errorMessage: string | null;
  updatingId: string | null;
  filters: EquipmentFilterState;
  categories: EquipmentCategoryItem[];
  employees: EquipmentEmployeeSummary[];
  onFiltersChange: (next: Partial<EquipmentFilterState>) => void;
  onResetFilters: () => void;
  onViewChange: (view: "table" | "board") => void;
  onStatusMove: (id: string, nextStatus: EquipmentStatusType) => void;
  onTogglePin: (item: EquipmentListItem) => void;
  onView: (item: EquipmentListItem) => void;
  onEdit: (item: EquipmentListItem) => void;
  onDelete: (item: EquipmentListItem) => void;
  onRetry: () => void;
}

const BoardColumn = memo(
  ({
    currentUserId,
    isAdmin,
    status,
    items,
    updatingId,
    isLoading,
    onTogglePin,
    onView,
    onEdit,
    onDelete,
  }: {
    currentUserId: string;
    isAdmin: boolean;
    status: EquipmentStatusType;
    items: EquipmentListItem[];
    updatingId: string | null;
    isLoading: boolean;
    onTogglePin: (item: EquipmentListItem) => void;
    onView: (item: EquipmentListItem) => void;
    onEdit: (item: EquipmentListItem) => void;
    onDelete: (item: EquipmentListItem) => void;
  }) => {
    const { setNodeRef, isOver } = useDroppable({
      id: status,
      data: {
        type: "column",
        status,
      },
    });

    const meta = STATUS_META[status];

    const renderItem = useCallback(
      (_index: number, item: EquipmentListItem) => (
        <div className="pb-2.5 pr-1">
          <EquipmentCard
            item={item}
            canModify={isAdmin || item.createdById === currentUserId}
            isUpdating={updatingId === item.id}
            onTogglePin={onTogglePin}
            onView={onView}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        </div>
      ),
      [currentUserId, isAdmin, updatingId, onTogglePin, onView, onEdit, onDelete],
    );

    return (
      <div
        ref={setNodeRef}
        className={cn(
          "flex w-[310px] shrink-0 flex-col rounded-xl border border-border bg-muted/45 transition-colors xl:w-auto xl:min-w-0 xl:flex-1",
          isOver && "border-primary/70 bg-accent/60 ring-2 ring-primary/15",
        )}
      >
        {/* Minimal clean column header matching reference */}
        <div className="flex items-center justify-between border-b border-border px-3.5 py-2.5">
          <div className="flex items-center gap-2">
            <span className={cn("size-2 rounded-full", meta.dotClass)} />
            <h3 className="text-[13px] font-semibold text-foreground">
              {meta.label}
            </h3>
          </div>
          <span className="text-xs font-medium text-muted-foreground">
            {items.length}
          </span>
        </div>

        {/* Virtualized scrollable column body */}
        <div className="flex-1 p-2.5">
          {isLoading ? (
            <div className="space-y-2.5">
              {Array.from({ length: 3 }).map((_, index) => (
                <Skeleton
                  key={`${status}-skel-${index}`}
                  className="h-36 w-full rounded-xl"
                />
              ))}
            </div>
          ) : items.length > 0 ? (
            <Virtuoso
              style={{ height: "calc(100vh - 320px)", minHeight: "420px" }}
              data={items}
              computeItemKey={(_index, item) => item.id}
              increaseViewportBy={{ top: 240, bottom: 240 }}
              itemContent={renderItem}
            />
          ) : (
            <div className="flex h-24 items-center justify-center rounded-xl border border-dashed border-border bg-background/60 px-3 text-center text-xs text-muted-foreground">
              Drop here
            </div>
          )}
        </div>
      </div>
    );
  },
);

BoardColumn.displayName = "BoardColumn";

export const EquipmentBoard = ({
  currentUserId,
  isAdmin,
  items,
  isLoading,
  errorMessage,
  updatingId,
  filters,
  categories,
  employees,
  onFiltersChange,
  onResetFilters,
  onViewChange,
  onStatusMove,
  onTogglePin,
  onView,
  onEdit,
  onDelete,
  onRetry,
}: EquipmentBoardProps) => {
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 6,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const grouped = useMemo(() => groupBy(items, "status"), [items]);
  const activeItem = activeId ? find(items, { id: activeId }) : undefined;

  const resolveDropStatus = (
    event: DragEndEvent,
  ): EquipmentStatusType | null => {
    const overId = event.over?.id;
    if (!overId) {
      return null;
    }

    const overIdStr = String(overId);
    if (EQUIPMENT_STATUS_VALUES.includes(overIdStr as EquipmentStatusType)) {
      return overIdStr as EquipmentStatusType;
    }

    const overItem = find(items, { id: overIdStr });
    return overItem ? overItem.status : null;
  };

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(String(event.active.id));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveId(null);
    const draggedId = String(event.active.id);
    const draggedItem = find(items, { id: draggedId });
    if (
      !draggedItem ||
      (!isAdmin && draggedItem.createdById !== currentUserId)
    ) {
      return;
    }

    const nextStatus = resolveDropStatus(event);
    if (!nextStatus || nextStatus === draggedItem.status) {
      return;
    }

    onStatusMove(draggedItem.id, nextStatus);
  };

  return (
    <div className="space-y-4">
      <EquipmentToolbar
        filters={filters}
        onFiltersChange={onFiltersChange}
        onResetFilters={onResetFilters}
        categories={categories}
        employees={employees}
        view="board"
        onViewChange={onViewChange}
      />

      {errorMessage ? (
        <Alert variant="destructive">
          <AlertCircle />
          <AlertTitle>Failed to load equipment board</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>{errorMessage}</span>
            <Button variant="outline" size="sm" onClick={onRetry}>
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onDragCancel={() => setActiveId(null)}
        >
          <div className="flex gap-3 overflow-x-auto pb-2">
            {EQUIPMENT_STATUS_VALUES.map((status) => (
              <BoardColumn
                key={status}
                currentUserId={currentUserId}
                isAdmin={isAdmin}
                status={status}
                items={grouped[status] ?? []}
                updatingId={updatingId}
                isLoading={isLoading}
                onTogglePin={onTogglePin}
                onView={onView}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            ))}
          </div>

          <DragOverlay dropAnimation={null}>
            {activeItem ? <EquipmentCard item={activeItem} isOverlay /> : null}
          </DragOverlay>
        </DndContext>
      )}
    </div>
  );
};
