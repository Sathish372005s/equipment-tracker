import isEmpty from "lodash/isEmpty";
import trim from "lodash/trim";
import type {
  EquipmentSortBy,
  EquipmentStatusType,
  SortOrder,
} from "@/types/equipment";

export interface EquipmentFilterState {
  search: string;
  status: EquipmentStatusType | "ALL";
  categoryId: string;
  subcategoryId: string;
  assignedToId: string;
  sortBy: EquipmentSortBy;
  sortOrder: SortOrder;
}

export const DEFAULT_EQUIPMENT_FILTERS: EquipmentFilterState = {
  search: "",
  status: "ALL",
  categoryId: "ALL",
  subcategoryId: "ALL",
  assignedToId: "ALL",
  sortBy: "updatedAt",
  sortOrder: "desc",
};

export const hasActiveEquipmentFilters = (
  filters: EquipmentFilterState,
): boolean => {
  return (
    !isEmpty(trim(filters.search)) ||
    filters.status !== "ALL" ||
    filters.categoryId !== "ALL" ||
    filters.subcategoryId !== "ALL" ||
    filters.assignedToId !== "ALL"
  );
};

