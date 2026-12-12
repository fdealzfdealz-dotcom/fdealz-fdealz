import type { ReactNode } from "react";
import { adminSecondaryButtonClass } from "./formStyles";
import type { ListPage } from "./useAdminList";

export function AdminNotice({
  error,
  notice,
}: {
  error: string | null;
  notice?: string | null;
}) {
  if (error) {
    return (
      <p
        role="alert"
        className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
      >
        {error}
      </p>
    );
  }
  if (!notice) return null;
  return (
    <p
      role="status"
      className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"
    >
      {notice}
    </p>
  );
}

/** Table card with its column headings, empty text and page buttons. */
export function AdminTable({
  columns,
  loading,
  isEmpty,
  emptyText,
  pagination,
  onPage,
  children,
}: {
  /** The last column holds the actions and is right-aligned. */
  columns: string[];
  loading: boolean;
  isEmpty: boolean;
  emptyText: string;
  pagination: ListPage | null;
  onPage: (page: number) => void;
  children: ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      {isEmpty ? (
        <p className="p-5 text-sm text-slate-500">
          {loading ? "Loading..." : emptyText}
        </p>
      ) : (
        <div className="overflow-x-auto" aria-busy={loading}>
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                {columns.map((column) => (
                  <th
                    key={column}
                    className={`p-3.5 ${column === "Actions" ? "text-right" : ""}`}
                  >
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">{children}</tbody>
          </table>
        </div>
      )}
      {pagination && pagination.totalPages > 1 && (
        <Pager pagination={pagination} onPage={onPage} />
      )}
    </div>
  );
}

export function Pager({
  pagination: { page, total, totalPages },
  onPage,
}: {
  pagination: ListPage;
  onPage: (page: number) => void;
}) {
  return (
    <nav
      aria-label="Pages"
      className="flex items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-xs text-slate-600"
    >
      <span>
        Page {page} of {totalPages} · {total} in total
      </span>
      <span className="flex gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPage(page - 1)}
          className={`${adminSecondaryButtonClass} disabled:opacity-50`}
        >
          Previous
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPage(page + 1)}
          className={`${adminSecondaryButtonClass} disabled:opacity-50`}
        >
          Next
        </button>
      </span>
    </nav>
  );
}

const TONES: Record<string, string> = {
  good: "bg-emerald-50 text-emerald-800",
  waiting: "bg-amber-50 text-amber-800",
  bad: "bg-red-50 text-red-700",
  neutral: "bg-slate-100 text-slate-700",
};

const STATUS_TONES: Record<string, keyof typeof TONES> = {
  ACTIVE: "good",
  APPROVED: "good",
  CAPTURED: "good",
  DELIVERED: "good",
  SUCCEEDED: "good",
  PENDING: "waiting",
  REQUESTED: "waiting",
  CANCELLED: "bad",
  FAILED: "bad",
  INACTIVE: "bad",
  REJECTED: "bad",
};

export function StatusPill({ status, label }: { status: string; label?: string }) {
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${
        TONES[STATUS_TONES[status] ?? "neutral"]
      }`}
    >
      {label ?? statusLabel(status)}
    </span>
  );
}

/** OUT_FOR_DELIVERY → Out for delivery */
export function statusLabel(status: string): string {
  const words = status.toLowerCase().replace(/_/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}
