import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarIcon, Check, ChevronsUpDown, Plus } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  createActivitySchema,
  type CreateActivityInput,
  type EntityOption,
  type UserDto,
} from "@visit-flow/shared";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { EntityFormDialog } from "@/features/entities/entity-form-dialog";
import { ApiRequestError } from "@/lib/api";
import {
  formatDisplayDate,
  formatLocalIsoDate,
  parseLocalIsoDate,
} from "@/lib/date";
import { cn } from "@/lib/utils";
import {
  useCreateActivityMutation,
  useEntitiesQuery,
} from "./use-activities";

interface CreateActivityDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentUser: UserDto;
}

export function CreateActivityDialog({
  open,
  onOpenChange,
  currentUser,
}: CreateActivityDialogProps) {
  const [entityPopoverOpen, setEntityPopoverOpen] = useState(false);
  const [datePopoverOpen, setDatePopoverOpen] = useState(false);
  const [createEntityOpen, setCreateEntityOpen] = useState(false);
  const [entitySearch, setEntitySearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedEntity, setSelectedEntity] = useState<EntityOption | null>(
    null,
  );
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(entitySearch);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [entitySearch]);

  const entitiesQuery = useEntitiesQuery(debouncedSearch, open);
  const createMutation = useCreateActivityMutation();

  const form = useForm<CreateActivityInput>({
    resolver: zodResolver(createActivitySchema),
    defaultValues: {
      entityId: "",
      visitDate: formatLocalIsoDate(new Date()),
    },
  });

  useEffect(() => {
    if (!open) {
      form.reset({
        entityId: "",
        visitDate: formatLocalIsoDate(new Date()),
      });
      setSelectedEntity(null);
      setEntitySearch("");
      setDebouncedSearch("");
      setFormError(null);
    }
  }, [open, form]);

  const handleSelectEntity = (entity: EntityOption) => {
    setSelectedEntity(entity);
    form.setValue("entityId", entity.id, { shouldValidate: true });
    setEntityPopoverOpen(false);
  };

  const handleEntityCreated = (created: EntityOption) => {
    setSelectedEntity(created);
    form.setValue("entityId", created.id, { shouldValidate: true });
    setEntityPopoverOpen(false);
  };

  const onSubmit = async (values: CreateActivityInput) => {
    setFormError(null);
    try {
      const created = await createMutation.mutateAsync(values);
      toast.success(
        `Rencana kunjungan ke ${created.entityName} (${created.entityType}) berhasil disimpan.`,
      );
      onOpenChange(false);
    } catch (err) {
      if (err instanceof ApiRequestError) {
        if (err.errors && err.errors.length > 0) {
          let mappedAny = false;
          for (const fieldErr of err.errors) {
            if (
              fieldErr.field === "entityId" ||
              fieldErr.field === "visitDate"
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
        setFormError("Gagal menyimpan rencana kunjungan. Silakan coba lagi.");
      }
    }
  };

  const entityOptions = entitiesQuery.data ?? [];

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Tambah Rencana Kunjungan</DialogTitle>
            <DialogDescription>
              Pilih entitas tujuan (atau tambahkan entitas baru) lalu tentukan
              tanggal kunjungan.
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

            <div className="rounded-md border bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
              Sales penanggung jawab:{" "}
              <span className="font-medium text-foreground">
                {currentUser.name}
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="create-entity-trigger">
                  Entitas Tujuan <span aria-hidden="true">*</span>
                </Label>
                {currentUser.role === "ADMIN" && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() => setCreateEntityOpen(true)}
                  >
                    <Plus aria-hidden="true" className="size-3.5" />
                    Entitas Baru
                  </Button>
                )}
              </div>

              <Popover
                open={entityPopoverOpen}
                onOpenChange={setEntityPopoverOpen}
              >
                <PopoverTrigger asChild>
                  <Button
                    id="create-entity-trigger"
                    type="button"
                    variant="outline"
                    role="combobox"
                    aria-expanded={entityPopoverOpen}
                    aria-invalid={Boolean(form.formState.errors.entityId)}
                    aria-describedby={
                      form.formState.errors.entityId
                        ? "create-entity-error"
                        : undefined
                    }
                    className={cn(
                      "w-full justify-between font-normal",
                      !selectedEntity && "text-muted-foreground",
                    )}
                  >
                    <span className="truncate">
                      {selectedEntity
                        ? `${selectedEntity.name} (${selectedEntity.type})`
                        : "Cari atau pilih entitas..."}
                    </span>
                    <ChevronsUpDown
                      aria-hidden="true"
                      className="size-4 shrink-0 opacity-50"
                    />
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  className="w-[var(--radix-popover-trigger-width)] p-0"
                  align="start"
                >
                  <Command shouldFilter={false}>
                    <CommandInput
                      value={entitySearch}
                      onValueChange={setEntitySearch}
                      placeholder="Ketik nama entitas..."
                    />
                    <CommandList>
                      {entitiesQuery.isLoading ? (
                        <div className="py-6 text-center text-sm text-muted-foreground">
                          Mencari entitas...
                        </div>
                      ) : entitiesQuery.isError ? (
                        <div className="px-3 py-4 text-center text-sm text-destructive">
                          Gagal memuat daftar entitas.
                        </div>
                      ) : entityOptions.length === 0 ? (
                        <CommandEmpty>Entitas tidak ditemukan.</CommandEmpty>
                      ) : (
                        <CommandGroup>
                          {entityOptions.map((entity) => {
                            const isSelected = selectedEntity?.id === entity.id;
                            return (
                              <CommandItem
                                key={entity.id}
                                value={entity.id}
                                onSelect={() => handleSelectEntity(entity)}
                                className="flex items-center justify-between gap-2"
                              >
                                <div className="min-w-0">
                                  <div className="truncate font-medium">
                                    {entity.name} ({entity.type})
                                    {entity.source === "history" && (
                                      <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                                        (diarsipkan)
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-xs text-muted-foreground">
                                    {entity.segment} • {entity.region}
                                  </div>
                                </div>
                                <div className="flex shrink-0 items-center gap-1.5">
                                  {entity.source === "history" && (
                                    <Badge
                                      variant="secondary"
                                      className="text-[11px]"
                                    >
                                      Riwayat
                                    </Badge>
                                  )}
                                  <Check
                                    aria-hidden="true"
                                    className={cn(
                                      "size-4",
                                      isSelected ? "opacity-100" : "opacity-0",
                                    )}
                                  />
                                </div>
                              </CommandItem>
                            );
                          })}
                        </CommandGroup>
                      )}
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
              {form.formState.errors.entityId && (
                <p
                  id="create-entity-error"
                  role="alert"
                  className="text-xs text-destructive"
                >
                  {form.formState.errors.entityId.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="create-visit-date">
                Tanggal Kunjungan <span aria-hidden="true">*</span>
              </Label>
              <Controller
                name="visitDate"
                control={form.control}
                render={({ field }) => {
                  const selectedDate = parseLocalIsoDate(field.value);
                  return (
                    <Popover
                      open={datePopoverOpen}
                      onOpenChange={setDatePopoverOpen}
                    >
                      <PopoverTrigger asChild>
                        <Button
                          id="create-visit-date"
                          type="button"
                          variant="outline"
                          aria-invalid={Boolean(
                            form.formState.errors.visitDate,
                          )}
                          aria-describedby={
                            form.formState.errors.visitDate
                              ? "create-date-error"
                              : undefined
                          }
                          className={cn(
                            "w-full justify-start text-left font-normal",
                            !field.value && "text-muted-foreground",
                          )}
                        >
                          <CalendarIcon
                            aria-hidden="true"
                            className="size-4 shrink-0"
                          />
                          <span>
                            {field.value
                              ? formatDisplayDate(field.value)
                              : "Pilih tanggal"}
                          </span>
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={selectedDate}
                          onSelect={(date) => {
                            if (date) {
                              field.onChange(formatLocalIsoDate(date));
                              setDatePopoverOpen(false);
                            }
                          }}
                        />
                      </PopoverContent>
                    </Popover>
                  );
                }}
              />
              {form.formState.errors.visitDate && (
                <p
                  id="create-date-error"
                  role="alert"
                  className="text-xs text-destructive"
                >
                  {form.formState.errors.visitDate.message}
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
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending ? "Menyimpan..." : "Simpan Rencana"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {currentUser.role === "ADMIN" && (
        <EntityFormDialog
          open={createEntityOpen}
          onOpenChange={setCreateEntityOpen}
          editingEntity={null}
          onCreated={handleEntityCreated}
        />
      )}
    </>
  );
}
