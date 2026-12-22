"use client";

import find from "lodash/find";
import isEmpty from "lodash/isEmpty";
import { ArrowUpDown, Kanban, Search, TableProperties, X } from "lucide-react";
import {
  hasActiveEquipmentFilters,
  type EquipmentFilterState,
} from "@/components/common/equipment/equipment-filters";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type {
  EquipmentCategoryItem,
  EquipmentEmployeeSummary,
  EquipmentSortBy,
  SortOrder,
} from "@/types/equipment";

interface EquipmentToolbarProps {
  filters: EquipmentFilterState;
  onFiltersChange: (next: Partial<EquipmentFilterState>) => void;
  onResetFilters: () => void;
  categories: EquipmentCategoryItem[];
  employees: EquipmentEmployeeSummary[];
  view: "table" | "board";
  onViewChange: (view: "table" | "board") => void;
  selectedCount?: number;
}

const SORT_OPTIONS: {
  value: `${EquipmentSortBy}:${SortOrder}`;
  label: string;
}[] = [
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
  onViewChange,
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
    <div className="space-y-2.5">
      {/* Row 1: Search box + Compact View Tabs & Columns */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={filters.search}
            onChange={(event) =>
              onFiltersChange({ search: event.target.value })
            }
            placeholder="Search name, description, category, employee..."
            className="h-9 pl-9 text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Compact Table / Board view switcher */}
          <div
            role="tablist"
            aria-label="View mode"
            className="inline-flex h-8 items-center rounded-lg border bg-muted p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={view === "table"}
              onClick={() => onViewChange("table")}
              className={cn(
                "inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-all cursor-pointer",
                view === "table"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <TableProperties className="size-3.5" />
              <span>Table</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={view === "board"}
              onClick={() => onViewChange("board")}
              className={cn(
                "inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-all cursor-pointer",
                view === "board"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Kanban className="size-3.5" />
              <span>Board</span>
            </button>
          </div>
        </div>
      </div>

      {/* Row 2: Category, Subcategory, Employee, Sort + X Clear-all icon button */}
      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={filters.categoryId}
          onValueChange={(value) =>
            onFiltersChange({
              categoryId: value,
              subcategoryId: "ALL",
            })
          }
        >
          <SelectTrigger className="h-9 w-[170px] text-xs">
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
            <SelectTrigger className="h-9 w-[195px] text-xs">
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
          <SelectTrigger className="h-9 w-[180px] text-xs">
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

        <Select
          value={`${filters.sortBy}:${filters.sortOrder}`}
          onValueChange={handleSortChange}
        >
          <SelectTrigger className="h-9 w-[175px] text-xs">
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

        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-9 shrink-0 text-muted-foreground hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive"
          onClick={onResetFilters}
          disabled={!hasFilters}
          title="Clear all filters"
          aria-label="Clear all filters"
        >
          <X className="size-4" />
        </Button>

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
