"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  adminFormCardClass,
  adminFormLabelClass,
  adminInputClass,
  adminPrimaryButtonClass,
  adminSelectClass,
} from "@/components/admin/formStyles";
import { ApiClientError, apiRequest } from "@/services";
import type { ApiResponse } from "@/types";

export default function AdminStaffPage() {
  const [staff, setStaff] = useState<Array<{ id: string; email: string; firstName: string | null; roles: Array<{ role: { name: string } }> }>>([]);
  const [roles, setRoles] = useState<Array<{ id: string; name: string }>>([]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [roleId, setRoleId] = useState("");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [sRes, rRes] = await Promise.all([
        apiRequest<ApiResponse<typeof staff>>("/admin/staff"),
        apiRequest<ApiResponse<typeof roles>>("/admin/roles"),
      ]);
      setStaff(sRes.data ?? []);
      setRoles((rRes.data ?? []).filter((r) => r.name !== "CUSTOMER"));
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Load failed");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleCreateStaff(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await apiRequest("/admin/staff", {
        method: "POST",
        body: JSON.stringify({ email, password, firstName, lastName, roleId }),
      });
      setEmail("");
      setPassword("");
      setFirstName("");
      setLastName("");
      await load();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Create failed");
    }
  }

  return (
    <AdminShell title="Staff, Roles & Permissions">
      <div className="space-y-6">
        {error && (
          <div className="rounded-md bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <form
          onSubmit={handleCreateStaff}
          className={`${adminFormCardClass} grid items-end gap-3 sm:grid-cols-3`}
        >
          <div>
            <label className={adminFormLabelClass}>First Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. Rahul"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className={adminInputClass}
            />
          </div>
          <div>
            <label className={adminFormLabelClass}>Last Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. Sharma"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className={adminInputClass}
            />
          </div>
          <div>
            <label className={adminFormLabelClass}>Staff Email *</label>
            <input
              type="email"
              required
              placeholder="name@fdealz.in"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={adminInputClass}
            />
          </div>
          <div>
            <label className={adminFormLabelClass}>Password *</label>
            <input
              type="password"
              required
              minLength={8}
              placeholder="Minimum 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={adminInputClass}
            />
          </div>
          <div>
            <label className={adminFormLabelClass}>Assigned Role *</label>
            <select
              required
              value={roleId}
              onChange={(e) => setRoleId(e.target.value)}
              className={adminSelectClass}
            >
              <option value="">Select Role</option>
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className={adminPrimaryButtonClass}
          >
            Create Staff User
          </button>
        </form>

        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="p-3.5">Email</th>
                <th className="p-3.5">Assigned Roles</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {staff.length === 0 ? (
                <tr>
                  <td colSpan={2} className="p-5 text-slate-500">
                    No staff users found.
                  </td>
                </tr>
              ) : (
                staff.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="p-3.5 font-medium text-slate-900">
                      {s.email}
                    </td>
                    <td className="p-3.5 font-mono text-xs text-slate-600">
                      {s.roles.map((r) => r.role.name).join(", ")}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
