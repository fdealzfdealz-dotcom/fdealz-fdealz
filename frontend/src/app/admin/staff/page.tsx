"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { PencilIcon, TrashIcon } from "@/components/admin/AdminActionIcons";
import {
  AdminNotice,
  AdminTable,
  StatusPill,
  statusLabel,
} from "@/components/admin/AdminList";
import { AdminShell } from "@/components/admin/AdminShell";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import {
  adminFormCardClass,
  adminFormLabelClass,
  adminIconButtonClass,
  adminIconDangerButtonClass,
  adminInputClass,
  adminPrimaryButtonClass,
  adminSecondaryButtonClass,
  adminSelectClass,
} from "@/components/admin/formStyles";
import { useAuth } from "@/hooks";
import { ApiClientError, apiRequest } from "@/services";
import type { ApiResponse } from "@/types";
import { formatDate } from "@/utils/format";

interface PermissionItem {
  id: string;
  code: string;
  module: string;
  description: string | null;
}

interface Role {
  id: string;
  name: string;
  description: string | null;
  permissions: Array<{
    permission: { id: string; description: string | null; code: string };
  }>;
}

interface StaffRow {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  isActive: boolean;
  lastLoginAt: string | null;
  roles: Array<{ role: { id: string; name: string } }>;
}

interface AuditLogRow {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  changes: Record<string, unknown> | null;
  createdAt: string;
  adminUser: {
    id: string;
    email: string;
    firstName: string | null;
    lastName: string | null;
  };
}

const EMPTY_FORM = {
  firstName: "",
  lastName: "",
  email: "",
  password: "",
  roleId: "",
  isActive: true,
};

const staffRoleOf = (staff: StaffRow) =>
  staff.roles.find(({ role }) => role.name !== "CUSTOMER")?.role;

export default function AdminStaffPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<"staff" | "roles" | "audit">("staff");
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [allPermissions, setAllPermissions] = useState<PermissionItem[]>([]);
  const [selectedRoleId, setSelectedRoleId] = useState<string>("");
  const [rolePermIds, setRolePermIds] = useState<string[]>([]);

  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>([]);
  const [auditSearch, setAuditSearch] = useState("");
  const [auditEntityFilter, setAuditEntityFilter] = useState("");

  const [editing, setEditing] = useState<StaffRow | null>(null);
  const [deleting, setDeleting] = useState<StaffRow | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const isSuperAdmin = Boolean(user?.roles.includes("SUPER_ADMIN"));

  const load = useCallback(async () => {
    const [staffRes, rolesRes, permsRes] = await Promise.all([
      apiRequest<ApiResponse<StaffRow[]>>("/admin/staff"),
      apiRequest<ApiResponse<Role[]>>("/admin/roles"),
      apiRequest<ApiResponse<PermissionItem[]>>("/admin/permissions"),
    ]);
    setStaff(staffRes.data ?? []);
    const filteredRoles = (rolesRes.data ?? []).filter(
      (r) => r.name !== "CUSTOMER"
    );
    setRoles(filteredRoles);
    setAllPermissions(permsRes.data ?? []);
    if (!selectedRoleId && filteredRoles.length > 0) {
      const defaultRole =
        filteredRoles.find((r) => r.name !== "SUPER_ADMIN") ?? filteredRoles[0];
      setSelectedRoleId(defaultRole.id);
      setRolePermIds(
        defaultRole.permissions.map((p) => p.permission.id)
      );
    }
  }, [selectedRoleId]);

  const loadAuditLogs = useCallback(async () => {
    const params = new URLSearchParams({ limit: "100" });
    if (auditEntityFilter) params.set("entityType", auditEntityFilter);
    if (auditSearch.trim()) params.set("search", auditSearch.trim());
    const res = await apiRequest<ApiResponse<{ items: AuditLogRow[] }>>(
      `/admin/audit-logs?${params.toString()}`
    );
    setAuditLogs(res.data?.items ?? []);
  }, [auditEntityFilter, auditSearch]);

  const run = useCallback(
    async (action: () => Promise<unknown>, success?: string) => {
      setBusy(true);
      setError(null);
      setNotice(null);
      try {
        await action();
        if (success) setNotice(success);
        return true;
      } catch (err) {
        setError(
          err instanceof ApiClientError
            ? err.message
            : "That did not work. Please try again."
        );
        return false;
      } finally {
        setBusy(false);
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    void run(load);
  }, [run, load]);

  useEffect(() => {
    if (activeTab === "audit") {
      void run(loadAuditLogs);
    }
  }, [activeTab, run, loadAuditLogs]);

  function selectRoleForMatrix(roleId: string) {
    setSelectedRoleId(roleId);
    const found = roles.find((r) => r.id === roleId);
    setRolePermIds(found ? found.permissions.map((p) => p.permission.id) : []);
  }

  function togglePermission(permId: string) {
    setRolePermIds((prev) =>
      prev.includes(permId)
        ? prev.filter((id) => id !== permId)
        : [...prev, permId]
    );
  }

  async function handleSaveRolePermissions() {
    if (!selectedRoleId) return;
    await run(async () => {
      await apiRequest(`/admin/roles/${selectedRoleId}/permissions`, {
        method: "PUT",
        body: JSON.stringify({ permissionIds: rolePermIds }),
      });
      await load();
    }, "Role permissions updated and logged in audit trail.");
  }

  function closeForm() {
    setEditing(null);
    setForm(EMPTY_FORM);
  }

  function openEdit(row: StaffRow) {
    setEditing(row);
    setForm({
      firstName: row.firstName ?? "",
      lastName: row.lastName ?? "",
      email: row.email,
      password: "",
      roleId: staffRoleOf(row)?.id ?? "",
      isActive: row.isActive,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    const { password, isActive, ...profile } = form;
    const saved = await run(
      async () => {
        await apiRequest(editing ? `/admin/staff/${editing.id}` : "/admin/staff", {
          method: editing ? "PATCH" : "POST",
          body: JSON.stringify({
            ...profile,
            ...(editing && { isActive }),
            ...(password && { password }),
          }),
        });
        await load();
      },
      editing ? "Staff member updated." : "Staff member created."
    );
    if (saved) closeForm();
  }

  async function handleDelete() {
    if (!deleting) return;
    const { id } = deleting;
    setDeleting(null);
    const deleted = await run(async () => {
      await apiRequest(`/admin/staff/${id}`, { method: "DELETE" });
      await load();
    }, "Staff member deleted.");
    if (deleted && editing?.id === id) closeForm();
  }

  const chosenRole = roles.find((r) => r.id === form.roleId);
  const permsByModule = allPermissions.reduce<Record<string, PermissionItem[]>>(
    (acc, p) => {
      acc[p.module] = acc[p.module] ?? [];
      acc[p.module].push(p);
      return acc;
    },
    {}
  );

  const field = (
    key: "firstName" | "lastName" | "email" | "password",
    label: string,
    type = "text",
    required = true
  ) => (
    <div>
      <label htmlFor={`staff-${key}`} className={adminFormLabelClass}>
        {label}
      </label>
      <input
        id={`staff-${key}`}
        type={type}
        required={required}
        minLength={key === "password" ? 8 : undefined}
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        className={adminInputClass}
      />
    </div>
  );

  return (
    <AdminShell title="Admin Roles, Permissions & Audit Logs">
      <div className="space-y-5">
        <div className="flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
          {[
            { id: "staff" as const, label: "Staff Accounts" },
            { id: "roles" as const, label: "Roles & Module Permissions" },
            { id: "audit" as const, label: "Admin Audit Logs" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                activeTab === tab.id
                  ? "bg-teal-700 text-white"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <AdminNotice error={error} notice={notice} />

        {activeTab === "staff" && (
          <>
            <form onSubmit={handleSave} className={adminFormCardClass}>
              <h2 className="text-sm font-bold text-slate-900">
                {editing ? `Edit ${editing.email}` : "Add Staff Member"}
              </h2>
              <div className="grid gap-3 sm:grid-cols-3">
                {field("firstName", "First Name *")}
                {field("lastName", "Last Name *")}
                {field("email", "Email *", "email")}
                {field(
                  "password",
                  editing ? "New Password (leave empty to keep)" : "Password *",
                  "password",
                  !editing
                )}
                <div>
                  <label htmlFor="staff-role" className={adminFormLabelClass}>
                    Role *
                  </label>
                  <select
                    id="staff-role"
                    required
                    value={form.roleId}
                    onChange={(e) => setForm({ ...form, roleId: e.target.value })}
                    className={adminSelectClass}
                  >
                    <option value="">Choose a role</option>
                    {roles.map((r) => (
                      <option key={r.id} value={r.id}>
                        {statusLabel(r.name)}
                      </option>
                    ))}
                  </select>
                </div>
                {editing && (
                  <label className="flex items-center gap-2 self-end pb-2 text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(e) =>
                        setForm({ ...form, isActive: e.target.checked })
                      }
                    />
                    Can sign in
                  </label>
                )}
              </div>
              {chosenRole && (
                <p className="text-xs text-slate-600">
                  <span className="font-semibold">
                    {statusLabel(chosenRole.name)} can:
                  </span>{" "}
                  {chosenRole.permissions
                    .map(({ permission }) => permission.description ?? permission.code)
                    .join(", ") || "no permissions assigned yet."}
                </p>
              )}
              <div className="flex gap-2">
                <button type="submit" disabled={busy} className={adminPrimaryButtonClass}>
                  {editing ? "Save Changes" : "Create Staff Member"}
                </button>
                {editing && (
                  <button
                    type="button"
                    onClick={closeForm}
                    className={adminSecondaryButtonClass}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>

            <AdminTable
              columns={["Name", "Email", "Role", "Last Sign-in", "Status", "Actions"]}
              loading={loading}
              isEmpty={staff.length === 0}
              emptyText="No staff members yet."
              pagination={null}
              onPage={() => undefined}
            >
              {staff.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/70">
                  <td className="p-3.5 font-medium text-slate-900">
                    {[row.firstName, row.lastName].filter(Boolean).join(" ") || "—"}
                    {row.id === user?.id && (
                      <span className="ml-1 text-xs text-slate-500">(you)</span>
                    )}
                  </td>
                  <td className="p-3.5 text-slate-700">{row.email}</td>
                  <td className="p-3.5 text-slate-700">
                    {statusLabel(staffRoleOf(row)?.name ?? "")}
                  </td>
                  <td className="p-3.5 text-xs text-slate-600">
                    {row.lastLoginAt ? formatDate(row.lastLoginAt) : "Never"}
                  </td>
                  <td className="p-3.5">
                    <StatusPill status={row.isActive ? "ACTIVE" : "INACTIVE"} />
                  </td>
                  <td className="p-3.5">
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        title="Edit"
                        aria-label={`Edit ${row.email}`}
                        onClick={() => openEdit(row)}
                        className={adminIconButtonClass}
                      >
                        <PencilIcon />
                      </button>
                      {row.id !== user?.id && (
                        <button
                          type="button"
                          title="Delete"
                          aria-label={`Delete ${row.email}`}
                          onClick={() => setDeleting(row)}
                          className={adminIconDangerButtonClass}
                        >
                          <TrashIcon />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </AdminTable>
          </>
        )}

        {activeTab === "roles" && (
          <div className={`${adminFormCardClass} space-y-5`}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Module-Wise Role Permissions
                </h2>
                <p className="text-xs text-slate-500">
                  Super Admin can configure viewing, creating, editing, deleting, approving, and exporting permissions per role.
                </p>
              </div>
              <select
                value={selectedRoleId}
                onChange={(e) => selectRoleForMatrix(e.target.value)}
                className={`${adminSelectClass} max-w-xs`}
              >
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {statusLabel(r.name)}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Object.entries(permsByModule).map(([mod, perms]) => (
                <div
                  key={mod}
                  className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5"
                >
                  <p className="text-xs font-bold uppercase tracking-wider text-teal-800">
                    {mod}
                  </p>
                  <div className="mt-2.5 space-y-2">
                    {perms.map((p) => (
                      <label
                        key={p.id}
                        className="flex cursor-pointer items-start gap-2 text-xs text-slate-700"
                      >
                        <input
                          type="checkbox"
                          disabled={!isSuperAdmin}
                          checked={rolePermIds.includes(p.id)}
                          onChange={() => togglePermission(p.id)}
                          className="mt-0.5 h-3.5 w-3.5 accent-teal-700"
                        />
                        <span>
                          <span className="font-semibold text-slate-900">
                            {p.description ?? p.code}
                          </span>
                          <span className="block font-mono text-[10px] text-slate-500">
                            {p.code}
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {isSuperAdmin ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleSaveRolePermissions()}
                className={adminPrimaryButtonClass}
              >
                {busy ? "Saving..." : "Save Role Permissions"}
              </button>
            ) : (
              <p className="text-xs text-amber-700">
                Only a Super Admin can modify role permissions.
              </p>
            )}
          </div>
        )}

        {activeTab === "audit" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
              <input
                type="text"
                placeholder="Search by admin email, action, or entity ID..."
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                className={`${adminInputClass} max-w-xs`}
              />
              <select
                value={auditEntityFilter}
                onChange={(e) => setAuditEntityFilter(e.target.value)}
                className={`${adminSelectClass} max-w-xs`}
              >
                <option value="">All Modules</option>
                <option value="ORDER">Orders</option>
                <option value="INVENTORY">Inventory / Stock</option>
                <option value="PAYMENT">Payments &amp; Refunds</option>
                <option value="PRODUCT">Products &amp; Pricing</option>
                <option value="ROLE">Roles &amp; Permissions</option>
              </select>
            </div>

            <AdminTable
              columns={["Timestamp", "Admin", "Action", "Module / Entity", "Details"]}
              loading={busy}
              isEmpty={auditLogs.length === 0}
              emptyText="No audit log entries recorded yet."
              pagination={null}
              onPage={() => undefined}
            >
              {auditLogs.map((log) => (
                <tr key={log.id} className="align-top hover:bg-slate-50/70">
                  <td className="whitespace-nowrap p-3.5 text-xs text-slate-500">
                    {formatDate(log.createdAt)}
                  </td>
                  <td className="p-3.5 text-xs font-semibold text-slate-800">
                    {log.adminUser.email}
                  </td>
                  <td className="p-3.5 font-mono text-xs font-semibold text-teal-800">
                    {log.action}
                  </td>
                  <td className="p-3.5 text-xs text-slate-700">
                    <span className="font-semibold">{log.entityType}</span>
                    {log.entityId && (
                      <span className="block font-mono text-[10px] text-slate-500">
                        {log.entityId}
                      </span>
                    )}
                  </td>
                  <td className="max-w-md break-all p-3.5 font-mono text-[11px] text-slate-600">
                    {log.changes ? JSON.stringify(log.changes) : "—"}
                  </td>
                </tr>
              ))}
            </AdminTable>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={deleting !== null}
        title="Delete staff member?"
        description={`${deleting?.email} will no longer be able to open the admin panel.`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />
    </AdminShell>
  );
}
