import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "@/components/app-shell";
import { Toaster } from "@/components/ui/sonner";
import {
  AuthSessionWatcher,
  ProtectedRoute,
} from "@/features/auth/auth-context";
import { DashboardPage } from "@/pages/dashboard-page";
import { EntitiesPage } from "@/pages/entities-page";
import { LoginPage } from "@/pages/login-page";
import { UsersPage } from "@/pages/users-page";
import { VisitsPage } from "@/pages/visits-page";

export function AppRoutes() {
  return (
    <>
      <AuthSessionWatcher />
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <AppShell>
                <DashboardPage />
              </AppShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/activities"
          element={
            <ProtectedRoute>
              <AppShell>
                <VisitsPage />
              </AppShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/entities"
          element={
            <ProtectedRoute>
              <AppShell>
                <EntitiesPage />
              </AppShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/users"
          element={
            <ProtectedRoute>
              <AppShell>
                <UsersPage />
              </AppShell>
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toaster position="top-right" richColors />
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
