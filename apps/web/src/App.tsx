import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import {
  AuthSessionWatcher,
  ProtectedRoute,
} from "@/features/auth/auth-context";
import { LoginPage } from "@/pages/login-page";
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
              <VisitsPage />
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
