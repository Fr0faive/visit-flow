import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import {
  AlertCircle,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import type { Role, UserListItem } from "@visit-flow/shared";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useCurrentUser } from "@/features/auth/auth-context";
import {
  useDeleteUserMutation,
  useUsersQuery,
} from "@/features/users/use-users";
import { UserFormDialog } from "@/features/users/user-form-dialog";
import { ApiRequestError } from "@/lib/api";

export function UsersPage() {
  const { data: currentUser } = useCurrentUser();
  const isAdmin = currentUser?.role === "ADMIN";

  const [searchText, setSearchText] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [role, setRole] = useState<Role | undefined>(undefined);
  const [formOpen, setFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserListItem | null>(null);
  const [deletingUser, setDeletingUser] = useState<UserListItem | null>(null);

  useEffect(() => {
    document.title = "Kelola Pengguna | Visit Flow";
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchText.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchText]);

  const usersQuery = useUsersQuery(
    { role, search: debouncedSearch || undefined },
    isAdmin,
  );
  const deleteMutation = useDeleteUserMutation();

  if (currentUser && !isAdmin) {
    return <Navigate to="/" replace />;
  }

  const handleOpenCreate = () => {
    setEditingUser(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (user: UserListItem) => {
    setEditingUser(user);
    setFormOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deletingUser) return;
    try {
      await deleteMutation.mutateAsync(deletingUser.id);
      toast.success(`Pengguna ${deletingUser.name} berhasil dihapus.`);
      setDeletingUser(null);
    } catch (err) {
      const msg =
        err instanceof ApiRequestError
          ? err.message
          : "Gagal menghapus pengguna.";
      toast.error(msg);
    }
  };

  const items = usersQuery.data ?? [];

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Kelola Pengguna & Role
          </h1>
          <p className="text-sm text-muted-foreground">
            Tambah akun sales/admin, ubah role, atau hapus pengguna terdaftar.
          </p>
        </div>

        <Button type="button" onClick={handleOpenCreate}>
          <Plus aria-hidden="true" className="size-4" />
          Tambah Pengguna
        </Button>
      </div>

      <search aria-label="Filter daftar pengguna">
        <div className="grid gap-3 rounded-lg border bg-card p-4 sm:grid-cols-[1fr_180px]">
          <div className="space-y-1.5">
            <Label htmlFor="user-filter-search">Cari nama atau email</Label>
            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                id="user-filter-search"
                type="search"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Cari pengguna..."
                className="pl-9"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="user-filter-role">Role</Label>
            <Select
              value={role ?? "ALL"}
              onValueChange={(val) =>
                setRole(val === "ALL" ? undefined : (val as Role))
              }
            >
              <SelectTrigger id="user-filter-role" className="w-full">
                <SelectValue placeholder="Semua role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua role</SelectItem>
                <SelectItem value="ADMIN">ADMIN</SelectItem>
                <SelectItem value="SALES">SALES</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </search>

      {usersQuery.isError ? (
        <Alert variant="destructive" role="alert">
          <AlertCircle aria-hidden="true" className="size-4" />
          <AlertTitle>Gagal memuat daftar pengguna</AlertTitle>
          <AlertDescription className="mt-2 flex items-center justify-between gap-3">
            <span>
              {usersQuery.error instanceof Error
                ? usersQuery.error.message
                : "Terjadi gangguan saat menghubungi server."}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => usersQuery.refetch()}
            >
              <RefreshCw aria-hidden="true" className="size-4" />
              Coba lagi
            </Button>
          </AlertDescription>
        </Alert>
      ) : usersQuery.isLoading ? (
        <div className="space-y-3 rounded-lg border bg-card p-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <Skeleton key={idx} className="h-10 w-full" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-lg border bg-card px-6 py-12 text-center">
          <h2 className="text-base font-semibold text-foreground">
            Tidak ada pengguna ditemukan
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Coba ubah kata kunci pencarian atau tambahkan pengguna baru.
          </p>
        </div>
      ) : (
        <div
          tabIndex={0}
          role="region"
          aria-labelledby="users-table-caption"
          className="rounded-lg border bg-card"
        >
          <Table>
            <caption id="users-table-caption" className="sr-only">
              Daftar pengguna dan role akses
            </caption>
            <TableHeader>
              <TableRow>
                <TableHead scope="col">Nama</TableHead>
                <TableHead scope="col">Email</TableHead>
                <TableHead scope="col">Role</TableHead>
                <TableHead scope="col" className="text-right">
                  Aksi
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((user) => {
                const isSelf = user.id === currentUser?.id;
                return (
                  <TableRow key={user.id}>
                    <TableCell className="font-medium text-foreground">
                      {user.name}
                      {isSelf && (
                        <span className="ml-2 text-xs text-muted-foreground">
                          (Anda)
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {user.email}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={user.role === "ADMIN" ? "default" : "outline"}
                      >
                        {user.role}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleOpenEdit(user)}
                          aria-label={`Edit ${user.name}`}
                        >
                          <Pencil aria-hidden="true" className="size-3.5" />
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isSelf}
                          onClick={() => setDeletingUser(user)}
                          aria-label={`Hapus ${user.name}`}
                        >
                          <Trash2 aria-hidden="true" className="size-3.5" />
                          Hapus
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <UserFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        editingUser={editingUser}
      />

      <Dialog
        open={Boolean(deletingUser)}
        onOpenChange={(open) => {
          if (!open) setDeletingUser(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Hapus Pengguna</DialogTitle>
            <DialogDescription>
              Apakah Anda yakin ingin menghapus akun{" "}
              <span className="font-medium text-foreground">
                {deletingUser?.name} ({deletingUser?.email})
              </span>
              ? Seluruh rencana kunjungan milik pengguna ini juga akan terhapus.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeletingUser(null)}
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deleteMutation.isPending}
              onClick={handleConfirmDelete}
            >
              {deleteMutation.isPending ? "Menghapus..." : "Hapus"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}
