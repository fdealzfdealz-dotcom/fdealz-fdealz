"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Logo } from "@/components/brand/Logo";
import { useAuth } from "@/hooks";
import { apiRequest } from "@/services";
import type { ApiResponse } from "@/types";
import { AdminNavIcon, type AdminNavIconName } from "./AdminNavIcon";

interface NavItem {
  label: string;
  href: string;
  icon: AdminNavIconName;
  /** Staff roles the API lets in, besides a super admin. */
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
  { label: "Dashboard & Reports", href: "/admin", icon: "dashboard" },
  { label: "Categories", href: "/admin/categories", icon: "categories", permission: "catalog:read", roles: ["CATEGORY_MANAGER"] },
  { label: "Brands", href: "/admin/brands", icon: "brands", permission: "catalog:read", roles: ["PRODUCT_MANAGER", "CATEGORY_MANAGER"] },
  { label: "Attributes & Specs", href: "/admin/attributes", icon: "attributes", permission: "catalog:read", roles: ["CATEGORY_MANAGER", "PRODUCT_MANAGER"] },
  { label: "Products", href: "/admin/products", icon: "products", permission: "catalog:read", roles: ["PRODUCT_MANAGER"] },
  { label: "Inventory", href: "/admin/inventory", icon: "inventory", permission: "inventory:read", roles: ["INVENTORY_MANAGER"] },
  { label: "Orders", href: "/admin/orders", icon: "orders", permission: "orders:read", roles: ["ORDER_MANAGER", "CUSTOMER_SUPPORT"] },
  { label: "Shipments", href: "/admin/shipments", icon: "shipments", permission: "orders:read", roles: ["ORDER_MANAGER"] },
  { label: "Payments & Refunds", href: "/admin/payments", icon: "payments", permission: "orders:read", roles: ["ORDER_MANAGER"] },
  { label: "Returns", href: "/admin/returns", icon: "returns", permission: "orders:read", roles: ["ORDER_MANAGER", "CUSTOMER_SUPPORT"] },
  { label: "Reviews", href: "/admin/reviews", icon: "reviews", permission: "catalog:read", roles: ["CUSTOMER_SUPPORT", "PRODUCT_MANAGER"] },
  { label: "Coupons", href: "/admin/coupons", icon: "coupons", permission: "marketing:write" },
  { label: "Banners & CMS", href: "/admin/marketing", icon: "marketing", permission: "marketing:write" },
  { label: "Customers", href: "/admin/customers", icon: "customers", permission: "customers:read" },
  { label: "Messages", href: "/admin/messages", icon: "messages", permission: "customers:read" },
  { label: "Staff & Roles", href: "/admin/staff", icon: "staff", permission: "users:read" },
  { label: "Settings", href: "/admin/settings", icon: "settings", permission: "settings:write" },
];

export function AdminShell({
  title,
  searchValue,
  onSearchChange,
  searchPlaceholder,
  headerFilter,
  children,
}: {
  title: string;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  headerFilter?: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isLoading, logout } = useAuth();

  // Phones start with the icon strip so the page itself has room
  const [collapsed, setCollapsed] = useState(
    () => typeof window !== "undefined" && window.innerWidth < 768
  );
  const [searchTerm, setSearchTerm] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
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
    if (item.roles && !item.roles.some((role) => user.roles.includes(role))) {
      return false;
    }
    if (item.permission && !user.permissions.includes(item.permission)) {
      return false;
    }
    return true;
  });

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Sticky Collapsible Sidebar */}
      <aside
        className={`sticky top-0 z-30 flex h-screen flex-shrink-0 flex-col border-r border-slate-800 bg-slate-900 text-slate-200 transition-all duration-200 ${
          collapsed ? "w-14 md:w-16" : "w-64 max-md:fixed"
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-3.5 py-3.5">
          {!collapsed && (
            <div className="flex items-center gap-2">
              <Logo variant="light" className="h-6" />
              <span className="rounded bg-teal-700/30 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-teal-300">
                Admin
              </span>
            </div>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="rounded-lg p-1.5 text-xs text-slate-400 transition hover:bg-slate-800 hover:text-white"
            aria-label="Toggle sidebar"
          >
            {collapsed ? "»" : "«"}
          </button>
        </div>

        <nav className="no-scrollbar flex-1 space-y-0.5 overflow-y-auto px-2.5 py-2 text-xs">
          {visibleNav.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                title={item.label}
                aria-label={item.label}
                aria-current={active ? "page" : undefined}
                className={`group flex items-center gap-2.5 rounded-lg py-2 font-medium transition ${
                  collapsed ? "justify-center px-2" : "px-3"
                } ${
                  active
                    ? "bg-teal-700 text-white shadow-sm"
                    : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
                }`}
              >
                <AdminNavIcon
                  name={item.icon}
                  className={`flex-shrink-0 transition ${
                    collapsed ? "h-[18px] w-[18px]" : "h-4 w-4"
                  } ${
                    active
                      ? "text-white"
                      : "text-slate-400 group-hover:text-teal-300"
                  }`}
                />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-slate-800 p-3">
          {!collapsed && (
            <Link
              href="/"
              target="_blank"
              className="flex items-center justify-between rounded-lg border border-slate-700 bg-slate-800/60 px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-teal-600 hover:text-white"
            >
              <span>View Storefront</span>
              <span aria-hidden="true">↗</span>
            </Link>
          )}
          <button
            type="button"
            onClick={async () => {
              await logout(true);
              router.push("/admin/login");
            }}
            title="Sign Out"
            className="flex w-full items-center justify-between rounded-lg border border-red-500/30 bg-red-500/10 px-2 py-2 md:px-3 text-xs font-semibold text-red-300 transition hover:border-red-400/50 hover:bg-red-500/20 hover:text-red-200"
          >
            {!collapsed && <span>Sign Out</span>}
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={`h-4 w-4 ${collapsed ? "mx-auto" : ""}`}
              aria-hidden="true"
            >
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div
        className={`flex min-w-0 flex-1 flex-col ${
          collapsed ? "" : "max-md:pl-14"
        }`}
      >
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b md:flex-nowrap border-slate-200 bg-white/95 px-4 py-2.5 shadow-sm backdrop-blur lg:px-6">
          <div className="min-w-0">
            <p className="truncate text-[10px] font-bold uppercase tracking-wider text-teal-700">
              FDealz Management
            </p>
            <h1 className="truncate text-base font-bold tracking-tight text-slate-900 lg:text-lg">
              {title}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 md:flex-shrink-0 md:flex-nowrap lg:gap-2.5">
            {headerFilter && <div className="flex items-center">{headerFilter}</div>}

            {searchOpen || Boolean(onSearchChange ? searchValue : searchTerm) ? (
              <div className="flex items-center rounded-full border border-teal-600 bg-white px-3 py-1.5 shadow-xs">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="mr-2 h-3.5 w-3.5 flex-shrink-0 text-teal-700"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.3-4.3" />
                </svg>
                <input
                  ref={searchInputRef}
                  type="search"
                  placeholder={searchPlaceholder ?? "Search products, SKU..."}
                  value={onSearchChange ? searchValue ?? "" : searchTerm}
                  onChange={(e) => {
                    if (onSearchChange) {
                      onSearchChange(e.target.value);
                    } else {
                      setSearchTerm(e.target.value);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (!onSearchChange && e.key === "Enter" && searchTerm.trim()) {
                      router.push(
                        `/admin/products?search=${encodeURIComponent(searchTerm.trim())}`
                      );
                    }
                  }}
                  className="w-36 bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none sm:w-48 xl:w-60"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (onSearchChange) {
                      onSearchChange("");
                    } else {
                      setSearchTerm("");
                    }
                    setSearchOpen(false);
                  }}
                  aria-label="Close search"
                  className="ml-1.5 text-xs text-slate-400 hover:text-slate-700"
                >
                  ✕
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setSearchOpen(true);
                  setTimeout(() => searchInputRef.current?.focus(), 0);
                }}
                aria-label="Open search"
                title="Search"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:border-teal-600 hover:text-teal-700"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="h-4 w-4"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.3-4.3" />
                </svg>
              </button>
            )}

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                aria-label="Notifications"
                className="relative flex h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition hover:border-teal-600 hover:text-teal-700"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="h-4 w-4"
                  aria-hidden="true"
                >
                  <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
                  <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
                </svg>
                <span className="rounded-full bg-teal-700 px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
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

            <div className="hidden items-center gap-2 border-l border-slate-200 pl-3 text-xs md:flex">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-700 text-xs font-bold text-white">
                  {user.email.slice(0, 2).toUpperCase()}
                </span>
                <div className="leading-tight">
                  <p className="font-semibold text-slate-800">{user.email}</p>
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-teal-700">
                    {user.roles[0]}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-3 md:p-6">{children}</main>
      </div>
    </div>
  );
}
