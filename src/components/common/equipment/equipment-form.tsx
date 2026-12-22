"use client";

import { useState, type FormEvent } from "react";
import find from "lodash/find";
import isEmpty from "lodash/isEmpty";
import { AlertCircle, Loader2 } from "lucide-react";
import { STATUS_META } from "@/components/common/equipment/equipment-constants";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { createEquipmentSchema } from "@/lib/equipment/validation";
import {
  EQUIPMENT_STATUS_VALUES,
  type EquipmentCategoryItem,
  type EquipmentEmployeeSummary,
  type EquipmentListItem,
  type EquipmentStatusType,
} from "@/types/equipment";

export interface EquipmentFormSubmitValues {
  name: string;
  description: string | null;
  status: EquipmentStatusType;
  categoryId: string;
  assignedToId: string | null;
}

interface EquipmentFormProps {
  mode: "create" | "edit";
  initialValues?: EquipmentListItem;
  categories: EquipmentCategoryItem[];
  employees: EquipmentEmployeeSummary[];
  isSubmitting: boolean;
  serverError: string | null;
  onSubmit: (values: EquipmentFormSubmitValues) => void;
  onCancel: () => void;
}

type FieldErrors = Partial<
  Record<"name" | "description" | "status" | "categoryId", string>
>;

export const EquipmentForm = ({
  mode,
  initialValues,
  categories,
  employees,
  isSubmitting,
  serverError,
  onSubmit,
  onCancel,
}: EquipmentFormProps) => {
  const initialParentId = initialValues?.category.parentId
    ? initialValues.category.parentId
    : (initialValues?.category.id ?? "");
  const initialSubcategoryId = initialValues?.category.parentId
    ? initialValues.category.id
    : "NONE";

  const [name, setName] = useState(initialValues?.name ?? "");
  const [description, setDescription] = useState(
    initialValues?.description ?? "",
  );
  const [status, setStatus] = useState<EquipmentStatusType>(
    initialValues?.status ?? "AVAILABLE",
  );
  const [parentCategoryId, setParentCategoryId] = useState(initialParentId);
  const [subcategoryId, setSubcategoryId] = useState(initialSubcategoryId);
  const [assignedToId, setAssignedToId] = useState(
    initialValues?.assignedToId ?? "UNASSIGNED",
  );
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const selectedParent = parentCategoryId
    ? find(categories, { id: parentCategoryId })
    : undefined;
  const availableSubcategories = selectedParent?.children ?? [];

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFieldErrors({});

    const resolvedCategoryId =
      subcategoryId !== "NONE" && !isEmpty(subcategoryId)
        ? subcategoryId
        : parentCategoryId;

    const parsed = createEquipmentSchema.safeParse({
      name,
      description: description || null,
      status,
      categoryId: resolvedCategoryId,
      assignedToId: assignedToId === "UNASSIGNED" ? null : assignedToId,
    });

    if (!parsed.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof FieldErrors | undefined;
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    onSubmit({
      name: parsed.data.name,
      description: parsed.data.description ?? null,
      status: parsed.data.status,
      categoryId: parsed.data.categoryId,
      assignedToId: parsed.data.assignedToId ?? null,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {serverError && (
        <Alert variant="destructive">
          <AlertCircle />
          <AlertDescription>{serverError}</AlertDescription>
        </Alert>
      )}

      <div className="space-y-2">
        <Label htmlFor="equipment-name">Equipment name</Label>
        <Input
          id="equipment-name"
          placeholder="e.g., Digital Pressure Gauge DP-500"
          value={name}
          onChange={(event) => setName(event.target.value)}
          aria-invalid={!isEmpty(fieldErrors.name)}
          disabled={isSubmitting}
          required
        />
        {fieldErrors.name && (
          <p className="text-xs text-destructive">{fieldErrors.name}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="equipment-description">Description</Label>
        <Textarea
          id="equipment-description"
          placeholder="Serial number, calibration notes, or usage details..."
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          disabled={isSubmitting}
          rows={3}
        />
        {fieldErrors.description && (
          <p className="text-xs text-destructive">{fieldErrors.description}</p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="equipment-category">Category</Label>
          <Select
            value={parentCategoryId}
            onValueChange={(value) => {
              setParentCategoryId(value);
              setSubcategoryId("NONE");
            }}
            disabled={isSubmitting}
          >
            <SelectTrigger
              id="equipment-category"
              aria-invalid={!isEmpty(fieldErrors.categoryId)}
            >
              <SelectValue placeholder="Select category" />
            </SelectTrigger>
            <SelectContent>
              {categories.map((category) => (
                <SelectItem key={category.id} value={category.id}>
                  {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {fieldErrors.categoryId && (
            <p className="text-xs text-destructive">{fieldErrors.categoryId}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="equipment-subcategory">Subcategory</Label>
          <Select
            value={subcategoryId}
            onValueChange={setSubcategoryId}
            disabled={isSubmitting || isEmpty(availableSubcategories)}
          >
            <SelectTrigger id="equipment-subcategory">
              <SelectValue
                placeholder={
                  isEmpty(availableSubcategories)
                    ? "No subcategories"
                    : "Optional subcategory"
                }
              />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="NONE">Use parent category</SelectItem>
              {availableSubcategories.map((sub) => (
                <SelectItem key={sub.id} value={sub.id}>
                  {sub.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="equipment-status">Status</Label>
          <Select
            value={status}
            onValueChange={(value) => setStatus(value as EquipmentStatusType)}
            disabled={isSubmitting}
          >
            <SelectTrigger id="equipment-status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {EQUIPMENT_STATUS_VALUES.map((value) => (
                <SelectItem key={value} value={value}>
                  {STATUS_META[value].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="equipment-assignee">Assigned employee</Label>
          <Select
            value={assignedToId}
            onValueChange={setAssignedToId}
            disabled={isSubmitting}
          >
            <SelectTrigger id="equipment-assignee">
              <SelectValue placeholder="Unassigned" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="UNASSIGNED">Unassigned</SelectItem>
              {employees.map((employee) => (
                <SelectItem key={employee.id} value={employee.id}>
                  {employee.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isSubmitting}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="animate-spin" />}
          <span>
            {isSubmitting
              ? mode === "create"
                ? "Adding..."
                : "Saving..."
              : mode === "create"
                ? "Add Equipment"
                : "Save Changes"}
          </span>
        </Button>
      </div>
    </form>
  );
};

