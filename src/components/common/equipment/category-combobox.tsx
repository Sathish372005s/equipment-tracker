"use client";

import { useId, useMemo, useState } from "react";
import find from "lodash/find";
import isEmpty from "lodash/isEmpty";
import toLower from "lodash/toLower";
import trim from "lodash/trim";
import { Check, ChevronDown, Loader2, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { trpc } from "@/lib/trpc/client";
import { cn } from "@/lib/utils";

export interface CategoryOption {
  id: string;
  name: string;
}

interface CategoryComboboxProps {
  id?: string;
  value: string;
  options: CategoryOption[];
  placeholder: string;
  searchPlaceholder?: string;
  parentId?: string | null;
  allowNoneOption?: boolean;
  noneLabel?: string;
  disabled?: boolean;
  invalid?: boolean;
  onChange: (value: string) => void;
}

export const CategoryCombobox = ({
  id,
  value,
  options,
  placeholder,
  searchPlaceholder = "Search or create category...",
  parentId = null,
  allowNoneOption = false,
  noneLabel = "Use parent category",
  disabled = false,
  invalid = false,
  onChange,
}: CategoryComboboxProps) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const listboxId = useId();
  const utils = trpc.useUtils();

  const createCategoryMutation = trpc.category.create.useMutation({
    onSuccess: async (created) => {
      await Promise.all([
        utils.equipment.getCategories.invalidate(),
        utils.category.getAll.invalidate(),
      ]);
      onChange(created.id);
      setQuery("");
      setOpen(false);
      toast.success(
        parentId
          ? `Subcategory "${created.name}" created.`
          : `Category "${created.name}" created.`,
      );
    },
    onError: (error) => {
      toast.error(error.message || "Failed to create category.");
    },
  });

  const trimmedQuery = trim(query);
  const normalizedQuery = toLower(trimmedQuery);

  const filteredOptions = useMemo(() => {
    if (isEmpty(normalizedQuery)) {
      return options;
    }
    return options.filter((option) =>
      toLower(option.name).includes(normalizedQuery),
    );
  }, [options, normalizedQuery]);

  const hasExactMatch = useMemo(() => {
    if (isEmpty(normalizedQuery)) {
      return true;
    }
    return options.some(
      (option) => toLower(trim(option.name)) === normalizedQuery,
    );
  }, [options, normalizedQuery]);

  const canCreate = trimmedQuery.length >= 2 && !hasExactMatch;

  const selectedLabel =
    allowNoneOption && value === "NONE"
      ? noneLabel
      : find(options, { id: value })?.name;

  const handleCreate = () => {
    if (!canCreate || createCategoryMutation.isPending) {
      return;
    }
    createCategoryMutation.mutate({
      name: trimmedQuery,
      parentId: parentId ?? null,
    });
  };

  return (
    <Popover
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) {
          setQuery("");
        }
      }}
    >
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-controls={listboxId}
          aria-invalid={invalid}
          disabled={disabled}
          className={cn(
            "border-input flex h-10 w-full items-center justify-between gap-2 rounded-md border bg-background px-3 py-2 text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer",
            invalid && "border-destructive ring-destructive/20",
            !selectedLabel && "text-muted-foreground",
          )}
        >
          <span className="truncate">{selectedLabel ?? placeholder}</span>
          <ChevronDown className="size-4 shrink-0 opacity-50" />
        </button>
      </PopoverTrigger>

      <PopoverContent className="p-0" align="start">
        <div className="p-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && canCreate) {
                  event.preventDefault();
                  handleCreate();
                }
              }}
              placeholder={searchPlaceholder}
              className="h-9 bg-muted/60 pl-8 text-sm"
              autoFocus
            />
          </div>
        </div>

        <div
          id={listboxId}
          role="listbox"
          className="max-h-52 overflow-y-auto px-1.5 pb-1.5"
        >
          {allowNoneOption && isEmpty(normalizedQuery) && (
            <button
              type="button"
              onClick={() => {
                onChange("NONE");
                setOpen(false);
              }}
              className={cn(
                "flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-sm transition-colors hover:bg-accent hover:text-accent-foreground cursor-pointer",
                value === "NONE" && "bg-accent/70 font-medium",
              )}
            >
              <span className="truncate text-muted-foreground">
                {noneLabel}
              </span>
              {value === "NONE" && (
                <Check className="size-4 shrink-0 text-primary" />
              )}
            </button>
          )}

          {filteredOptions.length > 0 ? (
            filteredOptions.map((option) => {
              const isSelected = value === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => {
                    onChange(option.id);
                    setOpen(false);
                    setQuery("");
                  }}
                  className={cn(
                    "flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-sm transition-colors hover:bg-accent hover:text-accent-foreground cursor-pointer",
                    isSelected && "bg-accent/70 font-medium",
                  )}
                >
                  <span className="truncate">{option.name}</span>
                  {isSelected && (
                    <Check className="size-4 shrink-0 text-primary" />
                  )}
                </button>
              );
            })
          ) : (
            <p className="px-2.5 py-3 text-center text-xs text-muted-foreground">
              No matching {parentId ? "subcategories" : "categories"} found.
            </p>
          )}
        </div>

        {canCreate && (
          <>
            <Separator />
            <div className="p-1.5">
              <button
                type="button"
                disabled={createCategoryMutation.isPending}
                onClick={handleCreate}
                className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm font-medium text-primary transition-colors hover:bg-accent disabled:opacity-50 cursor-pointer"
              >
                {createCategoryMutation.isPending ? (
                  <Loader2 className="size-4 shrink-0 animate-spin" />
                ) : (
                  <Plus className="size-4 shrink-0" />
                )}
                <span className="truncate">
                  {createCategoryMutation.isPending
                    ? `Creating "${trimmedQuery}"...`
                    : `Create "${trimmedQuery}"`}
                </span>
              </button>
            </div>
          </>
        )}
      </PopoverContent>
    </Popover>
  );
};
