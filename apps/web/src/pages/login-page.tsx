import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff } from "lucide-react";
import { useForm } from "react-hook-form";
import { loginSchema, type LoginInput } from "@visit-flow/shared";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  useCurrentUser,
  useLoginMutation,
} from "@/features/auth/auth-context";
import { ApiRequestError } from "@/lib/api";

const DEMO_ACCOUNTS = [
  { label: "Admin", email: "admin@demo.test", role: "ADMIN" },
  { label: "Sales 1 (Raka)", email: "sales1@demo.test", role: "SALES" },
  { label: "Sales 2 (Nadia)", email: "sales2@demo.test", role: "SALES" },
] as const;

export function LoginPage() {
  const navigate = useNavigate();
  const { data: currentUser, isLoading: checkingAuth } = useCurrentUser();
  const loginMutation = useLoginMutation();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  useEffect(() => {
    document.title = "Masuk | Visit Flow";
  }, []);

  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  if (!checkingAuth && currentUser) {
    return <Navigate to="/" replace />;
  }

  const onSubmit = async (values: LoginInput) => {
    setServerError(null);
    try {
      await loginMutation.mutateAsync(values);
      navigate("/", { replace: true });
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setServerError(err.message);
      } else {
        setServerError("Tidak dapat terhubung ke server. Silakan coba lagi.");
      }
    }
  };

  const fillDemo = (email: string) => {
    form.setValue("email", email, { shouldValidate: true });
    form.setValue("password", "demo1234", { shouldValidate: true });
    setServerError(null);
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-md space-y-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Visit Flow
          </h1>
          <p className="text-sm text-muted-foreground">
            Manajemen rencana dan realisasi kunjungan lapangan.
          </p>
        </div>

        <Card className="shadow-none">
          <CardHeader>
            <CardTitle className="text-lg">Masuk ke Akun</CardTitle>
            <CardDescription>
              Gunakan email dan password akun terdaftar Anda.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              noValidate
              className="space-y-4"
            >
              {serverError && (
                <Alert variant="destructive" role="alert">
                  <AlertDescription>{serverError}</AlertDescription>
                </Alert>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="login-email">Email</Label>
                <Input
                  id="login-email"
                  type="email"
                  autoComplete="username"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="nama@perusahaan.test"
                  aria-invalid={Boolean(form.formState.errors.email)}
                  aria-describedby={
                    form.formState.errors.email ? "login-email-error" : undefined
                  }
                  {...form.register("email")}
                />
                {form.formState.errors.email && (
                  <p
                    id="login-email-error"
                    role="alert"
                    className="text-xs text-destructive"
                  >
                    {form.formState.errors.email.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="login-password">Password</Label>
                <div className="relative">
                  <Input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    className="pr-10"
                    aria-invalid={Boolean(form.formState.errors.password)}
                    aria-describedby={
                      form.formState.errors.password
                        ? "login-password-error"
                        : undefined
                    }
                    {...form.register("password")}
                  />
                  <button
                    type="button"
                    aria-pressed={showPassword}
                    aria-label={
                      showPassword
                        ? "Sembunyikan password"
                        : "Tampilkan password"
                    }
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1.5 text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    {showPassword ? (
                      <EyeOff aria-hidden="true" className="size-4" />
                    ) : (
                      <Eye aria-hidden="true" className="size-4" />
                    )}
                  </button>
                </div>
                {form.formState.errors.password && (
                  <p
                    id="login-password-error"
                    role="alert"
                    className="text-xs text-destructive"
                  >
                    {form.formState.errors.password.message}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                className="w-full"
                disabled={loginMutation.isPending}
              >
                {loginMutation.isPending ? "Memproses..." : "Masuk"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <section
          aria-label="Akun demo untuk pengujian"
          className="rounded-lg border bg-card p-4"
        >
          <p className="text-xs font-medium text-foreground">
            Akun demo (password: <code className="font-mono">demo1234</code>)
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <Button
                key={acc.email}
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fillDemo(acc.email)}
              >
                {acc.label}
              </Button>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
