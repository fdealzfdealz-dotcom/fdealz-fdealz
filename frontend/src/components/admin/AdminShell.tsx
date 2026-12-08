"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useAuth } from "@/hooks";
import { apiRequest } from "@/services";
import type { ApiResponse } from "@/types";

interface NavItem {
  label: string;
  href: string;
  roles?: string[];
  permission?: string;
}

const ADMIN_ROLE_SET = new Set([
  "SUPER_ADMIN",
  "PRODUCT_MANAGER",
  "CATEGORY_MANAGER",
  "INVENTORY_MANAGER",
  "ORDER_MANAGER",
  "CUSTOMER_SUPPORT",
  "MARKETING_MANAGER",
]);

const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard & Reports", href: "/admin" },
  { label: "Categories", href: "/admin/categories", permission: "catalog:read" },
  { label: "Brands", href: "/admin/brands", permission: "catalog:read" },
  { label: "Attributes & Specs", href: "/admin/attributes", permission: "catalog:read" },
  { label: "Products", href: "/admin/products", permission: "catalog:read" },
  { label: "Inventory", href: "/admin/inventory", permission: "inventory:read" },
  { label: "Orders", href: "/admin/orders", permission: "orders:read" },
  { label: "Shipments", href: "/admin/shipments", permission: "orders:read" },
  { label: "Payments & Refunds", href: "/admin/payments", permission: "orders:read" },
  { label: "Returns", href: "/admin/returns", permission: "orders:read" },
  { label: "Reviews", href: "/admin/reviews", permission: "catalog:read" },
  { label: "Coupons", href: "/admin/coupons", permission: "marketing:write" },
  { label: "Banners & CMS", href: "/admin/marketing", permission: "marketing:write" },
  { label: "Customers", href: "/admin/customers", permission: "customers:read" },
  { label: "Staff & Roles", href: "/admin/staff", permission: "users:read" },
  { label: "Settings", href: "/admin/settings", permission: "settings:write" },
];

export function AdminShell({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isLoading, logout } = useAuth();

  const [collapsed, setCollapsed] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<
    Array<{ id: string; title: string; message: string; isRead: boolean }>
  >([]);

  const isAdmin = Boolean(user?.roles.some((r) => ADMIN_ROLE_SET.has(r)));

  useEffect(() => {
    if (!isLoading && (!user || !isAdmin)) {
      router.replace("/admin/login");
    }
  }, [isLoading, user, isAdmin, router]);

  useEffect(() => {
    if (!isAdmin) return;
    apiRequest<
      ApiResponse<Array<{ id: string; title: string; message: string; isRead: boolean }>>
    >("/admin/notifications")
      .then((res) => setNotifications(res.data ?? []))
      .catch(() => setNotifications([]));
  }, [isAdmin]);

  if (isLoading || !user || !isAdmin) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <p className="text-sm text-slate-600">Verifying admin session...</p>
      </main>
    );
  }

  const isSuperAdmin = user.roles.includes("SUPER_ADMIN");
  const visibleNav = NAV_ITEMS.filter((item) => {
    if (isSuperAdmin) return true;
    if (item.permission && !user.permissions.includes(item.permission)) {
      return false;
    }
    return true;
  });

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Collapsible Sidebar */}
      <aside
        className={`flex flex-col border-r border-slate-200 bg-slate-900 text-slate-200 transition-all ${
          collapsed ? "w-16" : "w-64"
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-4">
          {!collapsed && (
            <span className="text-sm font-bold tracking-tight text-white">
              Admin Console
            </span>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="rounded p-1 text-xs text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Toggle sidebar"
          >
            {collapsed ? "»" : "«"}
          </button>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto p-2 text-xs">
          {visibleNav.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                title={item.label}
                className={`block rounded-md px-3 py-2 font-medium transition ${
                  active
                    ? "bg-blue-600 text-white"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                {collapsed ? item.label.slice(0, 2).toUpperCase() : item.label}
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col overflow-x-hidden">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-white px-6 py-3">
          <h1 className="text-lg font-bold text-slate-900">{title}</h1>

          <div className="flex items-center gap-4">
            <input
              type="search"
              placeholder="Quick search..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && searchTerm.trim()) {
                  router.push(
                    `/admin/products?search=${encodeURIComponent(searchTerm.trim())}`
                  );
                }
              }}
              className="hidden rounded-md border border-slate-300 px-3 py-1.5 text-xs sm:block"
            />

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                className="rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Notifications ({unreadCount})
              </button>
              {notifOpen && (
                <div className="absolute right-0 top-full z-40 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
                  <p className="text-xs font-semibold text-slate-800">
                    Notifications
                  </p>
                  {notifications.length === 0 ? (
                    <p className="mt-2 text-xs text-slate-500">
                      No notifications.
                    </p>
                  ) : (
                    <ul className="mt-2 max-h-60 space-y-2 overflow-y-auto text-xs">
                      {notifications.map((n) => (
                        <li
                          key={n.id}
                          className="rounded border border-slate-100 p-2"
                        >
                          <p className="font-semibold">{n.title}</p>
                          <p className="text-slate-600">{n.message}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className="hidden font-medium text-slate-700 md:inline">
                {user.email} ({user.roles[0]})
              </span>
              <button
                type="button"
                onClick={async () => {
                  await logout(true);
                  router.push("/admin/login");
                }}
                className="rounded border border-slate-300 px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-100"
              >
                Sign Out
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
