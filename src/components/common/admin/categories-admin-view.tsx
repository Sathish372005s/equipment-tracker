"use client";

import { useCallback, useMemo, useState, type FormEvent } from "react";
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { UserAvatarMenu } from "@/components/common/auth/user-avatar-menu";
import { NavSidebarSheet } from "@/components/common/layout/nav-sidebar-sheet";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc/client";
import type { AuthUser } from "@/types/auth";

interface FlatCategoryRow {
  id: string;
  name: string;
  description: string | null;
  parentId: string | null;
  parentName: string | null;
  equipmentCount: number;
  hasChildren: boolean;
}

const SortHeader = ({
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

export const CategoriesAdminView = ({ user }: { user: AuthUser }) => {
  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<FlatCategoryRow | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [parentId, setParentId] = useState("NONE");
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<FlatCategoryRow | null>(null);

  const utils = trpc.useUtils();
  const categoriesQuery = trpc.category.getAll.useQuery();

  const parents = useMemo(
    () => categoriesQuery.data ?? [],
    [categoriesQuery.data],
  );

  const flatRows = useMemo<FlatCategoryRow[]>(() => {
    const list: FlatCategoryRow[] = [];
    for (const parent of parents) {
      list.push({
        id: parent.id,
        name: parent.name,
        description: parent.description,
        parentId: null,
        parentName: null,
        equipmentCount: parent.equipmentCount,
        hasChildren: parent.children.length > 0,
      });
      for (const child of parent.children) {
        list.push({
          id: child.id,
          name: child.name,
          description: child.description,
          parentId: parent.id,
          parentName: parent.name,
          equipmentCount: child.equipmentCount,
          hasChildren: false,
        });
      }
    }
    return list;
  }, [parents]);

  const invalidate = async () => {
    await Promise.all([
      utils.category.getAll.invalidate(),
      utils.equipment.getAll.invalidate(),
    ]);
  };

  const createMutation = trpc.category.create.useMutation({
    onSuccess: async () => {
      toast.success("Category created successfully.");
      setSheetOpen(false);
      await invalidate();
    },
    onError: (error) => setFormError(error.message),
  });

  const updateMutation = trpc.category.update.useMutation({
    onSuccess: async () => {
      toast.success("Category updated successfully.");
      setSheetOpen(false);
      await invalidate();
    },
    onError: (error) => setFormError(error.message),
  });

  const deleteMutation = trpc.category.delete.useMutation({
    onSuccess: async () => {
      toast.success("Category deleted successfully.");
      setDeleteTarget(null);
      await invalidate();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to delete category.");
    },
  });

  const openCreate = () => {
    setEditing(null);
    setName("");
    setDescription("");
    setParentId("NONE");
    setFormError(null);
    setSheetOpen(true);
  };

  const openEdit = useCallback((row: FlatCategoryRow) => {
    setEditing(row);
    setName(row.name);
    setDescription(row.description ?? "");
    setParentId(row.parentId ?? "NONE");
    setFormError(null);
    setSheetOpen(true);
  }, []);

  const columns = useMemo<ColumnDef<FlatCategoryRow>[]>(
    () => [
      {
        accessorKey: "name",
        header: ({ column }) => (
          <SortHeader
            label="Name"
            isSorted={column.getIsSorted()}
            onClick={() =>
              column.toggleSorting(column.getIsSorted() === "asc")
            }
          />
        ),
        cell: ({ row }) => (
          <div className={row.original.parentId ? "pl-5" : ""}>
            <p className="font-medium text-foreground">
              {row.original.parentId ? `└ ${row.original.name}` : row.original.name}
            </p>
            {row.original.parentName && (
              <p className="text-xs text-muted-foreground">
                Under {row.original.parentName}
              </p>
            )}
          </div>
        ),
      },
      {
        id: "type",
        accessorFn: (row) => (row.parentId ? "Subcategory" : "Parent"),
        header: ({ column }) => (
          <SortHeader
            label="Type"
            isSorted={column.getIsSorted()}
            onClick={() =>
              column.toggleSorting(column.getIsSorted() === "asc")
            }
          />
        ),
        cell: ({ row }) =>
          row.original.parentId ? (
            <Badge variant="outline">Subcategory</Badge>
          ) : (
            <Badge variant="secondary">Parent</Badge>
          ),
      },
      {
        accessorKey: "description",
        enableSorting: false,
        header: "Description",
        cell: ({ row }) => (
          <span className="block max-w-[300px] truncate text-xs text-muted-foreground">
            {row.original.description ?? "—"}
          </span>
        ),
      },
      {
        accessorKey: "equipmentCount",
        header: ({ column }) => (
          <SortHeader
            label="Equipment Count"
            isSorted={column.getIsSorted()}
            onClick={() =>
              column.toggleSorting(column.getIsSorted() === "asc")
            }
          />
        ),
        cell: ({ row }) => (
          <span className="text-sm text-foreground">
            {row.original.equipmentCount}
          </span>
        ),
      },
      {
        id: "actions",
        enableSorting: false,
        header: () => <div className="text-right">Actions</div>,
        cell: ({ row }) => (
          <div className="flex items-center justify-end gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-8 text-muted-foreground hover:text-foreground"
              aria-label={`Edit ${row.original.name}`}
              onClick={() => openEdit(row.original)}
            >
              <Pencil className="size-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
              aria-label={`Delete ${row.original.name}`}
              onClick={() => setDeleteTarget(row.original)}
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        ),
      },
    ],
    [openEdit],
  );

  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: flatRows,
    columns,
    state: {
      sorting,
      globalFilter,
    },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    globalFilterFn: (row, _columnId, filterValue: string) => {
      const q = filterValue.trim().toLowerCase();
      if (!q) return true;
      return (
        row.original.name.toLowerCase().includes(q) ||
        (row.original.parentName?.toLowerCase().includes(q) ?? false) ||
        (row.original.description?.toLowerCase().includes(q) ?? false)
      );
    },
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const payload = {
      name: name.trim(),
      description: description.trim() || null,
      parentId: parentId === "NONE" ? null : parentId,
    };

    if (payload.name.length < 2) {
      setFormError("Category name must be at least 2 characters.");
      return;
    }

    if (editing) {
      updateMutation.mutate({ id: editing.id, ...payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const isSaving = createMutation.isPending || updateMutation.isPending;
  const filteredCount = table.getFilteredRowModel().rows.length;

  return (
    <main className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <NavSidebarSheet isAdmin={user.isAdmin} />
            <h1 className="text-lg font-semibold tracking-tight text-foreground sm:text-xl">
              Categories
            </h1>
          </div>
          <div className="flex items-center gap-2.5">
            <Button
              size="sm"
              className="h-8 gap-1.5 px-3 text-xs"
              onClick={openCreate}
            >
              <Plus className="size-3.5" />
              <span>Add Category</span>
            </Button>
            <UserAvatarMenu user={user} />
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-4 px-4 py-5 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={globalFilter}
              onChange={(event) => setGlobalFilter(event.target.value)}
              placeholder="Search categories or descriptions..."
              className="h-9 pl-9 text-sm"
            />
          </div>
          <p className="text-xs text-muted-foreground">
            {filteredCount} of {flatRows.length} categor
            {flatRows.length === 1 ? "y" : "ies"}
          </p>
        </div>

        {categoriesQuery.error ? (
          <Alert variant="destructive">
            <AlertCircle />
            <AlertTitle>Failed to load categories</AlertTitle>
            <AlertDescription className="flex items-center justify-between gap-2">
              <span>{categoriesQuery.error.message}</span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void categoriesQuery.refetch()}
              >
                Retry
              </Button>
            </AlertDescription>
          </Alert>
        ) : (
          <div className="overflow-hidden rounded-xl border bg-card shadow-xs">
            <Table>
              <TableHeader>
                {table.getHeaderGroups().map((headerGroup) => (
                  <TableRow key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <TableHead key={header.id}>
                        {header.isPlaceholder
                          ? null
                          : flexRender(
                              header.column.columnDef.header,
                              header.getContext(),
                            )}
                      </TableHead>
                    ))}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {categoriesQuery.isLoading ? (
                  Array.from({ length: 5 }).map((_, index) => (
                    <TableRow key={`cat-skel-${index}`}>
                      {columns.map((column, colIndex) => (
                        <TableCell key={`${column.id ?? colIndex}-${index}`}>
                          <Skeleton className="h-5 w-full max-w-[160px]" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : table.getRowModel().rows.length > 0 ? (
                  table.getRowModel().rows.map((row) => (
                    <TableRow key={row.id}>
                      {row.getVisibleCells().map((cell) => (
                        <TableCell key={cell.id}>
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext(),
                          )}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell
                      colSpan={columns.length}
                      className="h-32 text-center text-sm text-muted-foreground"
                    >
                      No categories match your search.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="right">
          <SheetHeader>
            <SheetTitle>
              {editing ? "Edit Category" : "Add Category"}
            </SheetTitle>
            <SheetDescription>
              {editing
                ? "Update category name, description, or parent category."
                : "Create a new top-level category or subcategory."}
            </SheetDescription>
          </SheetHeader>
          <SheetBody>
            <form onSubmit={handleSubmit} className="space-y-4">
              {formError && (
                <Alert variant="destructive">
                  <AlertCircle />
                  <AlertDescription>{formError}</AlertDescription>
                </Alert>
              )}

              <div className="space-y-2">
                <Label htmlFor="cat-name">
                  Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="cat-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Robotics"
                  disabled={isSaving}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="cat-parent">Parent category</Label>
                <Select
                  value={parentId}
                  onValueChange={setParentId}
                  disabled={isSaving || editing?.hasChildren === true}
                >
                  <SelectTrigger id="cat-parent">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONE">None (Top-level)</SelectItem>
                    {parents
                      .filter((p) => p.id !== editing?.id)
                      .map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
                {editing?.hasChildren && (
                  <p className="text-xs text-muted-foreground">
                    Parent categories with subcategories cannot be nested.
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="cat-desc">Description</Label>
                <Textarea
                  id="cat-desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Optional description..."
                  rows={3}
                  disabled={isSaving}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setSheetOpen(false)}
                  disabled={isSaving}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isSaving}>
                  {isSaving && <Loader2 className="animate-spin" />}
                  <span>{editing ? "Save Changes" : "Create Category"}</span>
                </Button>
              </div>
            </form>
          </SheetBody>
        </SheetContent>
      </Sheet>

      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete category?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete{" "}
              <span className="font-medium text-foreground">
                {deleteTarget?.name ?? "this category"}
              </span>
              ? Categories with subcategories or assigned equipment cannot be
              deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteMutation.isPending}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={deleteMutation.isPending}
              onClick={() => {
                if (deleteTarget) {
                  deleteMutation.mutate({ id: deleteTarget.id });
                }
              }}
            >
              {deleteMutation.isPending && (
                <Loader2 className="animate-spin" />
              )}
              <span>Delete</span>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
};
