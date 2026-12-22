"use client";

import { Calendar, FolderTree, Loader2, UserRound } from "lucide-react";
import {
  STATUS_META,
  formatCategoryLabel,
  formatDateTime,
} from "@/components/common/equipment/equipment-constants";
import {
  EquipmentForm,
  type EquipmentFormSubmitValues,
} from "@/components/common/equipment/equipment-form";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type {
  EquipmentCategoryItem,
  EquipmentEmployeeSummary,
  EquipmentListItem,
} from "@/types/equipment";

export const EquipmentFormDialog = ({
  open,
  mode,
  item,
  categories,
  employees,
  isSubmitting,
  serverError,
  onOpenChange,
  onSubmit,
}: {
  open: boolean;
  mode: "create" | "edit";
  item?: EquipmentListItem;
  categories: EquipmentCategoryItem[];
  employees: EquipmentEmployeeSummary[];
  isSubmitting: boolean;
  serverError: string | null;
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: EquipmentFormSubmitValues) => void;
}) => {
  if (mode === "edit") {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="right">
          <SheetHeader>
            <div className="flex flex-wrap items-center gap-2 pr-6">
              <SheetTitle>Edit Equipment</SheetTitle>
              {item && (
                <Badge className={STATUS_META[item.status].badgeClass}>
                  <span
                    className={`size-1.5 rounded-full ${STATUS_META[item.status].dotClass}`}
                  />
                  {STATUS_META[item.status].label}
                </Badge>
              )}
            </div>
            <SheetDescription>
              Update equipment details, category, status, or assigned employee.
            </SheetDescription>
          </SheetHeader>

          <SheetBody className="space-y-5">
            <EquipmentForm
              key={`edit-${item?.id ?? "none"}`}
              mode="edit"
              initialValues={item}
              categories={categories}
              employees={employees}
              isSubmitting={isSubmitting}
              serverError={serverError}
              onSubmit={onSubmit}
              onCancel={() => onOpenChange(false)}
            />

            {item && (
              <>
                <Separator />
                <dl className="grid gap-3 text-xs sm:grid-cols-2">
                  <div className="space-y-1">
                    <dt className="text-muted-foreground">Created by</dt>
                    <dd className="font-medium text-foreground">
                      {item.createdBy.name}
                    </dd>
                  </div>
                  <div className="space-y-1">
                    <dt className="text-muted-foreground">Timestamps</dt>
                    <dd className="space-y-0.5 text-muted-foreground">
                      <p>Created: {formatDateTime(item.createdAt)}</p>
                      <p>Updated: {formatDateTime(item.updatedAt)}</p>
                    </dd>
                  </div>
                </dl>
              </>
            )}
          </SheetBody>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Add Equipment</DialogTitle>
          <DialogDescription>
            Register a company-owned asset and optionally assign a responsible
            employee.
          </DialogDescription>
        </DialogHeader>

        <EquipmentForm
          key="create-new"
          mode="create"
          categories={categories}
          employees={employees}
          isSubmitting={isSubmitting}
          serverError={serverError}
          onSubmit={onSubmit}
          onCancel={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
};

export const EquipmentDetailDialog = ({
  item,
  canModify,
  open,
  onOpenChange,
  onEdit,
}: {
  item: EquipmentListItem | null;
  canModify: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: (item: EquipmentListItem) => void;
}) => {
  if (!item) {
    return null;
  }

  const meta = STATUS_META[item.status];

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right">
        <SheetHeader>
          <div className="flex flex-wrap items-center gap-2 pr-6">
            <SheetTitle>{item.name}</SheetTitle>
            <Badge className={meta.badgeClass}>
              <span className={`size-1.5 rounded-full ${meta.dotClass}`} />
              {meta.label}
            </Badge>
          </div>
          <SheetDescription>
            Company-owned equipment record details
          </SheetDescription>
        </SheetHeader>

        <SheetBody className="space-y-5 text-sm">
          {item.description ? (
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-muted-foreground">
                Description
              </p>
              <p className="leading-relaxed text-foreground">
                {item.description}
              </p>
            </div>
          ) : (
            <p className="italic text-muted-foreground">
              No description provided.
            </p>
          )}

          <Separator />

          <dl className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <FolderTree className="size-3.5" />
                <span>Category</span>
              </dt>
              <dd className="font-medium text-foreground">
                {formatCategoryLabel(item.category)}
              </dd>
            </div>

            <div className="space-y-1">
              <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <UserRound className="size-3.5" />
                <span>Assigned employee</span>
              </dt>
              <dd className="font-medium text-foreground">
                {item.assignedTo ? (
                  <span>
                    {item.assignedTo.name}
                    <span className="block text-xs font-normal text-muted-foreground">
                      {item.assignedTo.email}
                    </span>
                  </span>
                ) : (
                  <span className="text-muted-foreground">Unassigned</span>
                )}
              </dd>
            </div>

            <div className="space-y-1">
              <dt className="text-xs text-muted-foreground">Created by</dt>
              <dd className="font-medium text-foreground">
                {item.createdBy.name}
                <span className="block text-xs font-normal text-muted-foreground">
                  {item.createdBy.email}
                </span>
              </dd>
            </div>

            <div className="space-y-1">
              <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Calendar className="size-3.5" />
                <span>Timestamps</span>
              </dt>
              <dd className="space-y-0.5 text-xs text-muted-foreground">
                <p>Created: {formatDateTime(item.createdAt)}</p>
                <p>Updated: {formatDateTime(item.updatedAt)}</p>
              </dd>
            </div>
          </dl>
        </SheetBody>

        <SheetFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          {canModify && (
            <Button
              onClick={() => {
                onOpenChange(false);
                onEdit(item);
              }}
            >
              Edit Equipment
            </Button>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
};

export const EquipmentDeleteDialog = ({
  item,
  open,
  isDeleting,
  onOpenChange,
  onConfirm,
}: {
  item: EquipmentListItem | null;
  open: boolean;
  isDeleting: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}) => {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete equipment?</AlertDialogTitle>
          <AlertDialogDescription>
            This will permanently remove{" "}
            <span className="font-medium text-foreground">
              {item?.name ?? "this equipment"}
            </span>{" "}
            from the EyeROV inventory. This action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
          <AlertDialogAction disabled={isDeleting} onClick={onConfirm}>
            {isDeleting && <Loader2 className="animate-spin" />}
            <span>{isDeleting ? "Deleting..." : "Delete"}</span>
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
