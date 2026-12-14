import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  createUserSchema,
  updateUserSchema,
  type CreateUserInput,
  type Role,
  type UpdateUserInput,
  type UserListItem,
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
  useCreateUserMutation,
  useUpdateUserMutation,
} from "./use-users";

interface UserFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingUser: UserListItem | null;
}

export function UserFormDialog({
  open,
  onOpenChange,
  editingUser,
}: UserFormDialogProps) {
  const createMutation = useCreateUserMutation();
  const updateMutation = useUpdateUserMutation();
  const [formError, setFormError] = useState<string | null>(null);

  const isEditing = Boolean(editingUser);

  const form = useForm<CreateUserInput | UpdateUserInput>({
    resolver: zodResolver(isEditing ? updateUserSchema : createUserSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      role: "SALES",
    },
  });

  useEffect(() => {
    if (open) {
      setFormError(null);
      if (editingUser) {
        form.reset({
          name: editingUser.name,
          email: editingUser.email,
          password: "",
          role: editingUser.role,
        });
      } else {
        form.reset({
          name: "",
          email: "",
          password: "",
          role: "SALES",
        });
      }
    }
  }, [open, editingUser, form]);

  const isPending = createMutation.isPending || updateMutation.isPending;

  const onSubmit = async (values: CreateUserInput | UpdateUserInput) => {
    setFormError(null);
    try {
      if (editingUser) {
        await updateMutation.mutateAsync({
          id: editingUser.id,
          input: values as UpdateUserInput,
        });
        toast.success(`Pengguna ${values.name} berhasil diperbarui.`);
      } else {
        await createMutation.mutateAsync(values as CreateUserInput);
        toast.success(`Pengguna ${values.name} berhasil ditambahkan.`);
      }
      onOpenChange(false);
    } catch (err) {
      if (err instanceof ApiRequestError) {
        if (err.errors && err.errors.length > 0) {
          let mappedAny = false;
          for (const fieldErr of err.errors) {
            if (
              fieldErr.field === "name" ||
              fieldErr.field === "email" ||
              fieldErr.field === "password" ||
              fieldErr.field === "role"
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
        setFormError("Gagal menyimpan data pengguna. Silakan coba lagi.");
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Pengguna" : "Tambah Pengguna"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Perbarui informasi akun dan role pengguna."
              : "Buat akun baru dan tentukan role aksesnya."}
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
            <Label htmlFor="user-name">
              Nama Lengkap <span aria-hidden="true">*</span>
            </Label>
            <Input
              id="user-name"
              placeholder="Contoh: Raka Pratama"
              aria-invalid={Boolean(form.formState.errors.name)}
              {...form.register("name")}
            />
            {form.formState.errors.name && (
              <p role="alert" className="text-xs text-destructive">
                {form.formState.errors.name.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="user-email">
              Email <span aria-hidden="true">*</span>
            </Label>
            <Input
              id="user-email"
              type="email"
              placeholder="nama@perusahaan.test"
              aria-invalid={Boolean(form.formState.errors.email)}
              {...form.register("email")}
            />
            {form.formState.errors.email && (
              <p role="alert" className="text-xs text-destructive">
                {form.formState.errors.email.message}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="user-role">
                Role <span aria-hidden="true">*</span>
              </Label>
              <Controller
                name="role"
                control={form.control}
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={(val) => field.onChange(val as Role)}
                  >
                    <SelectTrigger id="user-role" className="w-full">
                      <SelectValue placeholder="Pilih role" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="SALES">SALES</SelectItem>
                      <SelectItem value="ADMIN">ADMIN</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
              {form.formState.errors.role && (
                <p role="alert" className="text-xs text-destructive">
                  {form.formState.errors.role.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="user-password">
                {isEditing ? "Password Baru" : "Password"}{" "}
                {!isEditing && <span aria-hidden="true">*</span>}
              </Label>
              <Input
                id="user-password"
                type="password"
                placeholder={isEditing ? "Kosongkan jika tetap" : "Min. 6 karakter"}
                aria-invalid={Boolean(form.formState.errors.password)}
                {...form.register("password")}
              />
              {form.formState.errors.password && (
                <p role="alert" className="text-xs text-destructive">
                  {form.formState.errors.password.message}
                </p>
              )}
            </div>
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
