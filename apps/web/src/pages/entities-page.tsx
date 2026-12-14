import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import {
  AlertCircle,
  Archive,
  ArchiveRestore,
  Pencil,
  Plus,
  RefreshCw,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import type { EntityOption, Segment } from "@visit-flow/shared";
import { PaginationBar } from "@/components/pagination-bar";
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
import { EntityFormDialog } from "@/features/entities/entity-form-dialog";
import {
  useDeleteEntityMutation,
  useMasterEntitiesQuery,
  useUnarchiveEntityMutation,
} from "@/features/entities/use-entities";
import { ApiRequestError } from "@/lib/api";

export function EntitiesPage() {
  const { data: currentUser } = useCurrentUser();
  const isAdmin = currentUser?.role === "ADMIN";

  const [searchText, setSearchText] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [segment, setSegment] = useState<Segment | undefined>(undefined);
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [editingEntity, setEditingEntity] = useState<EntityOption | null>(null);
  const [deletingEntity, setDeletingEntity] = useState<EntityOption | null>(
    null,
  );

  useEffect(() => {
    document.title = "Kelola Entitas | Visit Flow";
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchText.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchText]);

  const entitiesQuery = useMasterEntitiesQuery({
    segment,
    search: debouncedSearch || undefined,
    page,
    limit: 10,
  });
  const deleteMutation = useDeleteEntityMutation();
  const unarchiveMutation = useUnarchiveEntityMutation();

  const handleUnarchive = async (entity: EntityOption) => {
    try {
      await unarchiveMutation.mutateAsync(entity.id);
      toast.success(`Entitas ${entity.name} berhasil diaktifkan kembali.`);
    } catch (err) {
      const msg =
        err instanceof ApiRequestError
          ? err.message
          : "Gagal mengaktifkan entitas.";
      toast.error(msg);
    }
  };

  if (currentUser && !isAdmin) {
    return <Navigate to="/" replace />;
  }

  const handleOpenCreate = () => {
    setEditingEntity(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (entity: EntityOption) => {
    setEditingEntity(entity);
    setFormOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deletingEntity) return;
    try {
      await deleteMutation.mutateAsync(deletingEntity.id);
      toast.success(`Entitas ${deletingEntity.name} berhasil diarsipkan.`);
      setDeletingEntity(null);
    } catch (err) {
      const msg =
        err instanceof ApiRequestError
          ? err.message
          : "Gagal menghapus entitas.";
      toast.error(msg);
    }
  };

  const items = entitiesQuery.data?.data ?? [];
  const pagination = entitiesQuery.data?.pagination;

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Master Entitas
          </h1>
          <p className="text-sm text-muted-foreground">
            {isAdmin
              ? "Kelola daftar instansi dan perusahaan tujuan kunjungan."
              : "Daftar entitas master yang tersedia untuk rencana kunjungan."}
          </p>
        </div>

        {isAdmin && (
          <Button type="button" onClick={handleOpenCreate}>
            <Plus aria-hidden="true" className="size-4" />
            Tambah Entitas
          </Button>
        )}
      </div>

      <search aria-label="Filter master entitas">
        <div className="grid gap-3 rounded-lg border bg-card p-4 sm:grid-cols-[1fr_180px]">
          <div className="space-y-1.5">
            <Label htmlFor="entity-filter-search">Cari nama entitas</Label>
            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                id="entity-filter-search"
                type="search"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Cari instansi atau perusahaan..."
                className="pl-9"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="entity-filter-segment">Segmen</Label>
            <Select
              value={segment ?? "ALL"}
              onValueChange={(val) => {
                setSegment(val === "ALL" ? undefined : (val as Segment));
                setPage(1);
              }}
            >
              <SelectTrigger id="entity-filter-segment" className="w-full">
                <SelectValue placeholder="Semua segmen" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua segmen</SelectItem>
                <SelectItem value="B2G">B2G</SelectItem>
                <SelectItem value="B2B">B2B</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </search>

      {entitiesQuery.isError ? (
        <Alert variant="destructive" role="alert">
          <AlertCircle aria-hidden="true" className="size-4" />
          <AlertTitle>Gagal memuat daftar entitas</AlertTitle>
          <AlertDescription className="mt-2 flex items-center justify-between gap-3">
            <span>
              {entitiesQuery.error instanceof Error
                ? entitiesQuery.error.message
                : "Terjadi gangguan saat menghubungi server."}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => entitiesQuery.refetch()}
            >
              <RefreshCw aria-hidden="true" className="size-4" />
              Coba lagi
            </Button>
          </AlertDescription>
        </Alert>
      ) : entitiesQuery.isLoading ? (
        <div className="rounded-lg border bg-card p-4 space-y-3">
          {Array.from({ length: 5 }).map((_, idx) => (
            <Skeleton key={idx} className="h-10 w-full" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-lg border bg-card px-6 py-12 text-center">
          <h2 className="text-base font-semibold text-foreground">
            Tidak ada entitas ditemukan
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Coba ubah kata kunci pencarian atau tambahkan entitas baru.
          </p>
        </div>
      ) : (
        <div
          tabIndex={0}
          role="region"
          aria-labelledby="entities-table-caption"
          className="rounded-lg border bg-card"
        >
          <Table>
            <caption id="entities-table-caption" className="sr-only">
              Daftar master entitas kunjungan
            </caption>
            <TableHeader>
              <TableRow>
                <TableHead scope="col">No.</TableHead>
                <TableHead scope="col">Nama Entitas</TableHead>
                <TableHead scope="col">Jenis</TableHead>
                <TableHead scope="col">Segmen</TableHead>
                <TableHead scope="col">Wilayah</TableHead>
                <TableHead scope="col">Status</TableHead>
                {isAdmin && (
                  <TableHead scope="col" className="text-right">
                    Aksi
                  </TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((entity, index) => (
                <TableRow key={entity.id}>
                  <TableCell>{index + 1}</TableCell>
                  <TableCell className="font-medium text-foreground">
                    {entity.name}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {entity.type}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{entity.segment}</Badge>
                  </TableCell>
                  <TableCell className="text-foreground">
                    {entity.region}
                  </TableCell>
                  <TableCell>
                    {entity.archivedAt ? (
                      <Badge variant="secondary">Diarsipkan</Badge>
                    ) : (
                      <Badge variant="outline">Aktif</Badge>
                    )}
                  </TableCell>
                  {isAdmin && (
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleOpenEdit(entity)}
                          aria-label={`Edit ${entity.name}`}
                        >
                          <Pencil aria-hidden="true" className="size-3.5" />
                          Edit
                        </Button>
                        {entity.archivedAt ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={unarchiveMutation.isPending}
                            onClick={() => handleUnarchive(entity)}
                            aria-label={`Aktifkan ${entity.name}`}
                          >
                            <ArchiveRestore
                              aria-hidden="true"
                              className="size-3.5"
                            />
                            Aktifkan
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setDeletingEntity(entity)}
                            aria-label={`Arsipkan ${entity.name}`}
                          >
                            <Archive aria-hidden="true" className="size-3.5" />
                            Arsipkan
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {pagination && (
            <PaginationBar pagination={pagination} onPageChange={setPage} />
          )}
        </div>
      )}

      <EntityFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        editingEntity={editingEntity}
      />

      <Dialog
        open={Boolean(deletingEntity)}
        onOpenChange={(open) => {
          if (!open) setDeletingEntity(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Arsipkan Entitas</DialogTitle>
            <DialogDescription>
              Apakah Anda yakin ingin mengarsipkan{" "}
              <span className="font-medium text-foreground">
                {deletingEntity?.name} ({deletingEntity?.type})
              </span>
              ? Entitas tidak akan muncul di daftar master, namun riwayat
              kunjungan yang sudah tercatat tetap aman.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeletingEntity(null)}
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deleteMutation.isPending}
              onClick={handleConfirmDelete}
            >
              {deleteMutation.isPending ? "Mengarsipkan..." : "Arsipkan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}
