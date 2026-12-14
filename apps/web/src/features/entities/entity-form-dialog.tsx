import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  createEntitySchema,
  type CreateEntityInput,
  type EntityOption,
  type Segment,
} from "@visit-flow/shared";
import { Alert, AlertDescription } from "@/components/ui/alert";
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
import { ApiRequestError } from "@/lib/api";
import {
  useCreateEntityMutation,
  useUpdateEntityMutation,
} from "./use-entities";

interface EntityFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingEntity: EntityOption | null;
  onCreated?: (entity: EntityOption) => void;
}

export function EntityFormDialog({
  open,
  onOpenChange,
  editingEntity,
  onCreated,
}: EntityFormDialogProps) {
  const createMutation = useCreateEntityMutation();
  const updateMutation = useUpdateEntityMutation();
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<CreateEntityInput>({
    resolver: zodResolver(createEntitySchema),
    defaultValues: {
      name: "",
      type: "Instansi",
      segment: "B2G",
      region: "",
    },
  });

  useEffect(() => {
    if (open) {
      setFormError(null);
      if (editingEntity) {
        form.reset({
          name: editingEntity.name,
          type: editingEntity.type,
          segment: editingEntity.segment,
          region: editingEntity.region,
        });
      } else {
        form.reset({
          name: "",
          type: "Instansi",
          segment: "B2G",
          region: "",
        });
      }
    }
  }, [open, editingEntity, form]);

  const isPending = createMutation.isPending || updateMutation.isPending;

  const onSubmit = async (values: CreateEntityInput) => {
    setFormError(null);
    try {
      if (editingEntity) {
        await updateMutation.mutateAsync({ id: editingEntity.id, input: values });
        toast.success(`Entitas ${values.name} berhasil diperbarui.`);
      } else {
        const created = await createMutation.mutateAsync(values);
        toast.success(`Entitas ${values.name} berhasil ditambahkan.`);
        onCreated?.(created);
      }
      onOpenChange(false);
    } catch (err) {
      if (err instanceof ApiRequestError) {
        if (err.errors && err.errors.length > 0) {
          let mappedAny = false;
          for (const fieldErr of err.errors) {
            if (
              fieldErr.field === "name" ||
              fieldErr.field === "type" ||
              fieldErr.field === "segment" ||
              fieldErr.field === "region"
            ) {
              form.setError(fieldErr.field, { message: fieldErr.message });
              mappedAny = true;
            }
          }
          if (!mappedAny) {
            setFormError(err.message);
          }
        } else {
          setFormError(err.message);
        }
      } else {
        setFormError("Gagal menyimpan data entitas. Silakan coba lagi.");
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {editingEntity ? "Edit Entitas" : "Tambah Entitas"}
          </DialogTitle>
          <DialogDescription>
            {editingEntity
              ? "Perbarui informasi entitas master."
              : "Tambahkan entitas baru ke daftar master."}
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
          className="space-y-4"
        >
          {formError && (
            <Alert variant="destructive" role="alert">
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="entity-name">
              Nama Entitas <span aria-hidden="true">*</span>
            </Label>
            <Input
              id="entity-name"
              placeholder="Contoh: Dinas Kesehatan Kota Bandung"
              aria-invalid={Boolean(form.formState.errors.name)}
              {...form.register("name")}
            />
            {form.formState.errors.name && (
              <p role="alert" className="text-xs text-destructive">
                {form.formState.errors.name.message}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="entity-type">
                Jenis Entitas <span aria-hidden="true">*</span>
              </Label>
              <Input
                id="entity-type"
                placeholder="Instansi / Perusahaan"
                aria-invalid={Boolean(form.formState.errors.type)}
                {...form.register("type")}
              />
              {form.formState.errors.type && (
                <p role="alert" className="text-xs text-destructive">
                  {form.formState.errors.type.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="entity-segment">
                Segmen <span aria-hidden="true">*</span>
              </Label>
              <Controller
                name="segment"
                control={form.control}
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={(val) => field.onChange(val as Segment)}
                  >
                    <SelectTrigger id="entity-segment" className="w-full">
                      <SelectValue placeholder="Pilih segmen" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="B2G">B2G</SelectItem>
                      <SelectItem value="B2B">B2B</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
              {form.formState.errors.segment && (
                <p role="alert" className="text-xs text-destructive">
                  {form.formState.errors.segment.message}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="entity-region">
              Wilayah <span aria-hidden="true">*</span>
            </Label>
            <Input
              id="entity-region"
              placeholder="Contoh: Jakarta Pusat"
              aria-invalid={Boolean(form.formState.errors.region)}
              {...form.register("region")}
            />
            {form.formState.errors.region && (
              <p role="alert" className="text-xs text-destructive">
                {form.formState.errors.region.message}
              </p>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Batal
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Menyimpan..." : "Simpan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
