"use client";

import type { Table } from "@tanstack/react-table";
import find from "lodash/find";
import isEmpty from "lodash/isEmpty";
import { ArrowUpDown, RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import { STATUS_META } from "@/components/common/equipment/equipment-constants";
import {
  hasActiveEquipmentFilters,
  type EquipmentFilterState,
} from "@/components/common/equipment/equipment-filters";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  EQUIPMENT_STATUS_VALUES,
  type EquipmentCategoryItem,
  type EquipmentEmployeeSummary,
  type EquipmentListItem,
  type EquipmentSortBy,
  type SortOrder,
} from "@/types/equipment";

interface EquipmentToolbarProps {
  filters: EquipmentFilterState;
  onFiltersChange: (next: Partial<EquipmentFilterState>) => void;
  onResetFilters: () => void;
  categories: EquipmentCategoryItem[];
  employees: EquipmentEmployeeSummary[];
  view: "table" | "board";
  table?: Table<EquipmentListItem>;
  selectedCount?: number;
}

const COLUMN_LABELS: Record<string, string> = {
  name: "Equipment",
  category: "Category",
  status: "Status",
  assignedTo: "Assigned Employee",
  createdAt: "Created Date",
  updatedAt: "Updated Date",
};

const SORT_OPTIONS: { value: `${EquipmentSortBy}:${SortOrder}`; label: string }[] = [
  { value: "updatedAt:desc", label: "Recently updated" },
  { value: "updatedAt:asc", label: "Oldest updated" },
  { value: "createdAt:desc", label: "Newest created" },
  { value: "createdAt:asc", label: "Oldest created" },
  { value: "name:asc", label: "Name (A → Z)" },
  { value: "name:desc", label: "Name (Z → A)" },
  { value: "status:asc", label: "Status (A → Z)" },
  { value: "status:desc", label: "Status (Z → A)" },
];

export const EquipmentToolbar = ({
  filters,
  onFiltersChange,
  onResetFilters,
  categories,
  employees,
  view,
  table,
  selectedCount = 0,
}: EquipmentToolbarProps) => {
  const selectedCategory =
    filters.categoryId !== "ALL"
      ? find(categories, { id: filters.categoryId })
      : undefined;
  const subcategories = selectedCategory?.children ?? [];
  const hasFilters = hasActiveEquipmentFilters(filters);

  const handleSortChange = (value: string) => {
    const [sortBy, sortOrder] = value.split(":") as [
      EquipmentSortBy,
      SortOrder,
    ];
    onFiltersChange({ sortBy, sortOrder });
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 lg:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={filters.search}
            onChange={(event) =>
              onFiltersChange({ search: event.target.value })
            }
            placeholder="Search name, description, category, employee..."
            className="pl-9"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={`${filters.sortBy}:${filters.sortOrder}`}
            onValueChange={handleSortChange}
          >
            <SelectTrigger className="w-[175px]">
              <ArrowUpDown className="size-3.5 text-muted-foreground" />
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              {SORT_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {view === "table" && table && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="default">
                  <SlidersHorizontal />
                  <span>Columns</span>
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
          )}

          {hasFilters && (
            <Button variant="ghost" size="default" onClick={onResetFilters}>
              <RotateCcw />
              <span>Clear filters</span>
            </Button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={filters.status}
          onValueChange={(value) =>
            onFiltersChange({
              status: value as EquipmentFilterState["status"],
            })
          }
        >
          <SelectTrigger className="w-[155px]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All statuses</SelectItem>
            {EQUIPMENT_STATUS_VALUES.map((status) => (
              <SelectItem key={status} value={status}>
                {STATUS_META[status].label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={filters.categoryId}
          onValueChange={(value) =>
            onFiltersChange({
              categoryId: value,
              subcategoryId: "ALL",
            })
          }
        >
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All categories</SelectItem>
            {categories.map((category) => (
              <SelectItem key={category.id} value={category.id}>
                {category.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {!isEmpty(subcategories) && (
          <Select
            value={filters.subcategoryId}
            onValueChange={(value) =>
              onFiltersChange({ subcategoryId: value })
            }
          >
            <SelectTrigger className="w-[210px]">
              <SelectValue placeholder="Subcategory" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All subcategories</SelectItem>
              {subcategories.map((sub) => (
                <SelectItem key={sub.id} value={sub.id}>
                  {sub.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        <Select
          value={filters.assignedToId}
          onValueChange={(value) => onFiltersChange({ assignedToId: value })}
        >
          <SelectTrigger className="w-[195px]">
            <SelectValue placeholder="Assigned employee" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All employees</SelectItem>
            <SelectItem value="unassigned">Unassigned</SelectItem>
            {employees.map((employee) => (
              <SelectItem key={employee.id} value={employee.id}>
                {employee.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {view === "table" && selectedCount > 0 && (
          <span className="ml-auto text-xs font-medium text-muted-foreground">
            {selectedCount} row{selectedCount === 1 ? "" : "s"} selected on this
            page
          </span>
        )}
      </div>
    </div>
  );
};

