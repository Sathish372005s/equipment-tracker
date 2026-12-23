"use client";

import { useMemo, useState } from "react";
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
  Ban,
  CheckCircle2,
  Loader2,
  Search,
  Shield,
  Trash2,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";
import { UserAvatarMenu } from "@/components/common/auth/user-avatar-menu";
import { formatShortDate } from "@/components/common/equipment/equipment-constants";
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
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { trpc } from "@/lib/trpc/client";
import type { AuthUser } from "@/types/auth";

interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  isAdmin: boolean;
  isActive: boolean;
  createdAt: Date;
  _count: {
    createdEquipment: number;
    assignedEquipment: number;
  };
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

export const UsersAdminView = ({ user }: { user: AuthUser }) => {
  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [deleteTarget, setDeleteTarget] = useState<AdminUserRow | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const utils = trpc.useUtils();

  const usersQuery = trpc.users.getAll.useQuery();

  const toggleActiveMutation = trpc.users.toggleActive.useMutation({
    onMutate: ({ userId }) => {
      setTogglingId(userId);
    },
    onSuccess: async (updated) => {
      toast.success(
        updated.isActive
          ? `${updated.name} has been enabled.`
          : `${updated.name} has been disabled.`,
      );
      await Promise.all([
        utils.users.getAll.invalidate(),
        utils.equipment.getEmployees.invalidate(),
      ]);
    },
    onError: (error) => {
      toast.error(error.message || "Failed to update user status.");
    },
    onSettled: () => {
      setTogglingId(null);
    },
  });

  const deleteMutation = trpc.users.delete.useMutation({
    onSuccess: async () => {
      toast.success("User deleted successfully.");
      setDeleteTarget(null);
      await Promise.all([
        utils.users.getAll.invalidate(),
        utils.equipment.getEmployees.invalidate(),
      ]);
    },
    onError: (error) => {
      toast.error(error.message || "Failed to delete user.");
    },
  });

  const rows = useMemo<AdminUserRow[]>(
    () => usersQuery.data ?? [],
    [usersQuery.data],
  );

  const columns = useMemo<ColumnDef<AdminUserRow>[]>(
    () => [
      {
        accessorKey: "name",
        header: ({ column }) => (
          <SortHeader
            label="User"
            isSorted={column.getIsSorted()}
            onClick={() =>
              column.toggleSorting(column.getIsSorted() === "asc")
            }
          />
        ),
        cell: ({ row }) => (
          <div className="space-y-0.5">
            <p className="font-medium text-foreground">{row.original.name}</p>
            <p className="text-xs text-muted-foreground">
              {row.original.email}
            </p>
          </div>
        ),
      },
      {
        accessorKey: "isAdmin",
        header: ({ column }) => (
          <SortHeader
            label="Role"
            isSorted={column.getIsSorted()}
            onClick={() =>
              column.toggleSorting(column.getIsSorted() === "asc")
            }
          />
        ),
        cell: ({ row }) =>
          row.original.isAdmin ? (
            <Badge className="gap-1 bg-primary text-primary-foreground">
              <Shield className="size-3" />
              Admin
            </Badge>
          ) : (
            <Badge variant="secondary">User</Badge>
          ),
      },
      {
        accessorKey: "isActive",
        header: ({ column }) => (
          <SortHeader
            label="Status"
            isSorted={column.getIsSorted()}
            onClick={() =>
              column.toggleSorting(column.getIsSorted() === "asc")
            }
          />
        ),
        cell: ({ row }) =>
          row.original.isActive ? (
            <Badge variant="success" className="gap-1">
              <CheckCircle2 className="size-3" />
              Active
            </Badge>
          ) : (
            <Badge variant="destructive" className="gap-1">
              <Ban className="size-3" />
              Disabled
            </Badge>
          ),
      },
      {
        id: "createdEquipment",
        accessorFn: (row) => row._count.createdEquipment,
        header: ({ column }) => (
          <SortHeader
            label="Equipment Created"
            isSorted={column.getIsSorted()}
            onClick={() =>
              column.toggleSorting(column.getIsSorted() === "asc")
            }
          />
        ),
        cell: ({ row }) => (
          <span className="text-sm text-foreground">
            {row.original._count.createdEquipment}
          </span>
        ),
      },
      {
        accessorKey: "createdAt",
        header: ({ column }) => (
          <SortHeader
            label="Joined"
            isSorted={column.getIsSorted()}
            onClick={() =>
              column.toggleSorting(column.getIsSorted() === "asc")
            }
          />
        ),
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground whitespace-nowrap">
            {formatShortDate(row.original.createdAt)}
          </span>
        ),
      },
      {
        id: "actions",
        enableSorting: false,
        header: () => <div className="text-right">Actions</div>,
        cell: ({ row }) => {
          const isSelf = row.original.id === user.id;
          const isToggling = togglingId === row.original.id;

          return (
            <div className="flex items-center justify-end gap-2">
              {isSelf ? (
                <span className="text-xs text-muted-foreground">
                  Current admin
                </span>
              ) : (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 gap-1.5 text-xs"
                    disabled={isToggling}
                    onClick={() =>
                      toggleActiveMutation.mutate({
                        userId: row.original.id,
                        isActive: !row.original.isActive,
                      })
                    }
                  >
                    {isToggling ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : row.original.isActive ? (
                      <Ban className="size-3.5" />
                    ) : (
                      <UserCheck className="size-3.5" />
                    )}
                    <span>{row.original.isActive ? "Disable" : "Enable"}</span>
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    aria-label={`Delete ${row.original.name}`}
                    title="Delete user"
                    onClick={() => setDeleteTarget(row.original)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </>
              )}
            </div>
          );
        },
      },
    ],
    [user.id, togglingId, toggleActiveMutation],
  );

  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: rows,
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
        row.original.email.toLowerCase().includes(q)
      );
    },
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const filteredCount = table.getFilteredRowModel().rows.length;

  return (
    <main className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <NavSidebarSheet isAdmin={user.isAdmin} />
            <h1 className="text-lg font-semibold tracking-tight text-foreground sm:text-xl">
              Users
            </h1>
          </div>
          <UserAvatarMenu user={user} />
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
              placeholder="Search users by name or email..."
              className="h-9 pl-9 text-sm"
            />
          </div>
          <p className="text-xs text-muted-foreground">
            {filteredCount} of {rows.length} user{rows.length === 1 ? "" : "s"}
          </p>
        </div>

        {usersQuery.error ? (
          <Alert variant="destructive">
            <AlertCircle />
            <AlertTitle>Failed to load users</AlertTitle>
            <AlertDescription className="flex items-center justify-between gap-2">
              <span>{usersQuery.error.message}</span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void usersQuery.refetch()}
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
                {usersQuery.isLoading ? (
                  Array.from({ length: 4 }).map((_, index) => (
                    <TableRow key={`user-skel-${index}`}>
                      {columns.map((column, colIndex) => (
                        <TableCell key={`${column.id ?? colIndex}-${index}`}>
                          <Skeleton className="h-5 w-full max-w-[140px]" />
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
                      No users match your search.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete user?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete{" "}
              <span className="font-medium text-foreground">
                {deleteTarget?.name ?? "this user"}
              </span>
              . Users who have created equipment cannot be deleted and should be
              disabled instead.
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
                  deleteMutation.mutate({ userId: deleteTarget.id });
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
