"use client";

import { useState } from "react";
import { TrashIcon } from "@/components/admin/AdminActionIcons";
import { AdminNotice, AdminTable, StatusPill } from "@/components/admin/AdminList";
import { AdminShell } from "@/components/admin/AdminShell";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { adminIconDangerButtonClass } from "@/components/admin/formStyles";
import { useAdminList } from "@/components/admin/useAdminList";
import { useAuth } from "@/hooks";
import { apiRequest } from "@/services";
import { formatDate } from "@/utils/format";

interface MessageRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  orderNumber: string | null;
  message: string;
  isHandled: boolean;
  createdAt: string;
}

export default function AdminMessagesPage() {
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [handled, setHandled] = useState("false");
  const [deleting, setDeleting] = useState<MessageRow | null>(null);
  const list = useAdminList<MessageRow>("/admin/messages", { search, handled });

  const canDelete =
    user?.roles.includes("SUPER_ADMIN") ||
    user?.permissions.includes("users:write");

  function handleDelete() {
    if (!deleting) return;
    const { id } = deleting;
    setDeleting(null);
    void list.act(
      () => apiRequest(`/admin/messages/${id}`, { method: "DELETE" }),
      "Message deleted."
    );
  }

  return (
    <AdminShell
      title="Customer Messages"
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search by name, email, mobile or order number..."
      headerFilter={
        <select
          aria-label="Filter messages"
          value={handled}
          onChange={(e) => setHandled(e.target.value)}
          className="h-9 rounded-full border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:border-teal-600 focus:border-teal-700 focus:outline-none"
        >
          <option value="false">To answer</option>
          <option value="true">Answered</option>
          <option value="">All Messages</option>
        </select>
      }
    >
      <div className="space-y-5">
        <AdminNotice error={list.error} notice={list.notice} />
        <AdminTable
          columns={["From", "Message", "Status", "Actions"]}
          loading={list.loading}
          isEmpty={list.items.length === 0}
          emptyText="No messages here. Messages from the Contact Us page appear in this list."
          pagination={list.pagination}
          onPage={list.setPage}
        >
          {list.items.map((message) => (
            <tr key={message.id} className="align-top hover:bg-slate-50/70">
              <td className="p-3.5 text-xs text-slate-600">
                <span className="block text-sm font-semibold text-slate-900">
                  {message.name}
                </span>
                <a
                  href={`mailto:${message.email}`}
                  className="block text-teal-700 hover:underline"
                >
                  {message.email}
                </a>
                <a href={`tel:${message.phone}`} className="block hover:underline">
                  {message.phone}
                </a>
                <span className="text-slate-500">{formatDate(message.createdAt)}</span>
              </td>
              <td className="max-w-xl p-3.5 text-sm text-slate-700">
                <span className="font-semibold text-slate-900">
                  {message.subject}
                  {message.orderNumber && ` · ${message.orderNumber}`}
                </span>
                <p className="mt-1 whitespace-pre-line break-words">
                  {message.message}
                </p>
              </td>
              <td className="p-3.5">
                <StatusPill
                  status={message.isHandled ? "APPROVED" : "PENDING"}
                  label={message.isHandled ? "Answered" : "To answer"}
                />
              </td>
              <td className="p-3.5">
                <div className="flex justify-end gap-1.5">
                  <button
                    type="button"
                    disabled={list.busy}
                    onClick={() =>
                      void list.act(
                        () =>
                          apiRequest(`/admin/messages/${message.id}`, {
                            method: "PATCH",
                            body: JSON.stringify({ isHandled: !message.isHandled }),
                          }),
                        message.isHandled
                          ? "Message moved back to To answer."
                          : "Message marked as answered."
                      )
                    }
                    className="whitespace-nowrap rounded-lg border border-slate-300 px-2.5 py-1 text-xs hover:bg-slate-50 disabled:opacity-50"
                  >
                    {message.isHandled ? "Reopen" : "Mark answered"}
                  </button>
                  {canDelete && (
                    <button
                      type="button"
                      title="Delete"
                      aria-label={`Delete message from ${message.name}`}
                      onClick={() => setDeleting(message)}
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
        title="Delete this message?"
        description={`The message from ${deleting?.name} is removed for good.`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />
    </AdminShell>
  );
}
