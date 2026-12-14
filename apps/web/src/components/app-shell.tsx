import { useState, type ReactNode } from "react";
import { NavLink } from "react-router-dom";
import {
  Building2,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Users,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  useCurrentUser,
  useLogoutMutation,
} from "@/features/auth/auth-context";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true, adminOnly: false },
  { to: "/activities", label: "Aktivitas", icon: ClipboardList, end: false, adminOnly: false },
  { to: "/entities", label: "Entitas", icon: Building2, end: false, adminOnly: false },
  { to: "/users", label: "Pengguna", icon: Users, end: false, adminOnly: true },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const { data: currentUser } = useCurrentUser();
  const logoutMutation = useLogoutMutation();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!currentUser) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background lg:grid lg:grid-cols-[240px_1fr]">
      {/* Mobile top bar */}
      <header className="flex items-center justify-between border-b bg-card px-4 py-3 lg:hidden">
        <div className="flex items-center gap-2.5">
          <span className="text-base font-semibold tracking-tight text-foreground">
            Visit Flow
          </span>
          <Badge variant="outline">
            {currentUser.role === "ADMIN" ? "Admin" : "Sales"}
          </Badge>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="min-h-11"
          aria-expanded={mobileOpen}
          aria-controls="sidebar-nav"
          aria-label={mobileOpen ? "Tutup menu" : "Buka menu"}
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          {mobileOpen ? (
            <X aria-hidden="true" className="size-4" />
          ) : (
            <Menu aria-hidden="true" className="size-4" />
          )}
          <span>Menu</span>
        </Button>
      </header>

      {/* Sidebar */}
      <aside
        id="sidebar-nav"
        className={cn(
          "flex flex-col justify-between border-b bg-card lg:sticky lg:top-0 lg:h-screen lg:border-r lg:border-b-0",
          mobileOpen ? "flex" : "hidden lg:flex",
        )}
      >
        <div className="space-y-6 p-4">
          <div className="hidden items-center justify-between px-2 pt-1 lg:flex">
            <span className="text-lg font-semibold tracking-tight text-foreground">
              Visit Flow
            </span>
            <Badge variant="outline">
              {currentUser.role === "ADMIN" ? "Admin" : "Sales"}
            </Badge>
          </div>

          <nav aria-label="Navigasi utama" className="space-y-1">
            {NAV_ITEMS.filter(
              (item) => !item.adminOnly || currentUser.role === "ADMIN",
            ).map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                      isActive
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground",
                    )
                  }
                >
                  <Icon aria-hidden="true" className="size-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="border-t p-4">
          <div className="mb-3 px-1">
            <p className="truncate text-sm font-medium text-foreground">
              {currentUser.name}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {currentUser.email}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-full justify-start"
            disabled={logoutMutation.isPending}
            onClick={() => logoutMutation.mutate()}
          >
            <LogOut aria-hidden="true" className="size-4" />
            Keluar
          </Button>
        </div>
      </aside>

      <div className="min-w-0">{children}</div>
    </div>
  );
}
