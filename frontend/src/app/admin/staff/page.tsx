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

interface Role {
  id: string;
  name: string;
  description: string | null;
  permissions: Array<{ permission: { description: string | null; code: string } }>;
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

const EMPTY_FORM = {
  firstName: "",
  lastName: "",
  email: "",
  password: "",
  roleId: "",
  isActive: true,
};

/** A staff member can also be a customer; only the staff role matters here. */
const staffRoleOf = (staff: StaffRow) =>
  staff.roles.find(({ role }) => role.name !== "CUSTOMER")?.role;

export default function AdminStaffPage() {
  const { user } = useAuth();
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [editing, setEditing] = useState<StaffRow | null>(null);
  const [deleting, setDeleting] = useState<StaffRow | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [staffRes, rolesRes] = await Promise.all([
      apiRequest<ApiResponse<StaffRow[]>>("/admin/staff"),
      apiRequest<ApiResponse<Role[]>>("/admin/roles"),
    ]);
    setStaff(staffRes.data ?? []);
    setRoles((rolesRes.data ?? []).filter((r) => r.name !== "CUSTOMER"));
  }, []);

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
            // An empty password keeps the current one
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
  const field = (
    key: "firstName" | "lastName" | "email" | "password",
    label: string,
    props: React.InputHTMLAttributes<HTMLInputElement>
  ) => (
    <div>
      <label htmlFor={`staff-${key}`} className={adminFormLabelClass}>
        {label}
      </label>
      <input
        id={`staff-${key}`}
        {...props}
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        className={adminInputClass}
      />
    </div>
  );

  return (
    <AdminShell title="Staff & Roles">
      <div className="space-y-6">
        <AdminNotice error={error} notice={notice} />

        <form
          onSubmit={handleSave}
          className={`${adminFormCardClass} ${editing ? "border-teal-300" : ""}`}
        >
          <h2 className="text-sm font-bold text-slate-900">
            {editing ? `Edit ${editing.email}` : "Add a staff member"}
          </h2>
          <div className="grid items-start gap-3 sm:grid-cols-3">
            {field("firstName", "First Name *", {
              type: "text",
              required: true,
              placeholder: "e.g. Rahul",
            })}
            {field("lastName", "Last Name *", {
              type: "text",
              required: true,
              placeholder: "e.g. Sharma",
            })}
            {field("email", "Staff Email *", {
              type: "email",
              required: true,
              placeholder: "name@fdealz.in",
            })}
            {field("password", editing ? "New Password" : "Password *", {
              type: "password",
              required: !editing,
              minLength: 8,
              autoComplete: "new-password",
              placeholder: editing
                ? "Leave empty to keep the current one"
                : "Minimum 8 characters",
            })}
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
                <option value="">Select role</option>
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
                .join(", ") || "nothing yet, this role has no permissions."}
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
