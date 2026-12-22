export const EQUIPMENT_STATUS_VALUES = [
  "AVAILABLE",
  "IN_USE",
  "MAINTENANCE",
  "RETIRED",
] as const;

export type EquipmentStatusType = (typeof EQUIPMENT_STATUS_VALUES)[number];

export interface EquipmentEmployeeSummary {
  id: string;
  name: string;
  email: string;
}

export interface EquipmentCategoryParentSummary {
  id: string;
  name: string;
}

export interface EquipmentCategoryItem {
  id: string;
  name: string;
  description: string | null;
  parentId: string | null;
  parent: EquipmentCategoryParentSummary | null;
  children: {
    id: string;
    name: string;
    description: string | null;
    parentId: string | null;
    equipmentCount: number;
  }[];
  equipmentCount: number;
}

export interface EquipmentListItem {
  id: string;
  name: string;
  description: string | null;
  status: EquipmentStatusType;
  categoryId: string;
  category: {
    id: string;
    name: string;
    parentId: string | null;
    parent: EquipmentCategoryParentSummary | null;
  };
  assignedToId: string | null;
  assignedTo: EquipmentEmployeeSummary | null;
  createdById: string;
  createdBy: EquipmentEmployeeSummary;
  createdAt: Date;
  updatedAt: Date;
  isPinned: boolean;
}

export interface EquipmentStats {
  total: number;
  available: number;
  inUse: number;
  maintenance: number;
  retired: number;
}

export interface PaginatedEquipmentResult {
  items: EquipmentListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export type EquipmentSortBy =
  | "name"
  | "createdAt"
  | "updatedAt"
  | "status"
  | "pinned";
export type SortOrder = "asc" | "desc";

export interface EquipmentSocketPayload {
  id: string;
  name?: string;
  status?: EquipmentStatusType;
  categoryId?: string;
  assignedToId?: string | null;
  updatedAt: string;
  actorId: string;
}

export type EquipmentSocketEventName =
  | "equipment:created"
  | "equipment:updated"
  | "equipment:deleted";

