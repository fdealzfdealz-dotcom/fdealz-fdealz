"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import {
  EyeIcon,
  PencilIcon,
  PowerIcon,
  TrashIcon,
} from "@/components/admin/AdminActionIcons";
import {
  adminFormLabelClass,
  adminIconButtonClass,
  adminIconDangerButtonClass,
  adminInputClass,
  adminPrimaryButtonClass,
  adminSecondaryButtonClass,
} from "@/components/admin/formStyles";
import { useAdminCollection } from "@/components/admin/useAdminCollection";

interface AdminPage {
  id: string;
  title: string;
  slug: string;
  content: string;
  isPublished: boolean;
}

const EMPTY_FORM = { title: "", slug: "", content: "" };

export function CmsPageManager() {
  const {
    items: pages,
    busy,
    error,
    save,
    remove,
  } = useAdminCollection<AdminPage>("/admin/cms");
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);

  function reset() {
    setEditingId(null);
    setForm(EMPTY_FORM);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const saved = await save(
      editingId,
      editingId ? form : { ...form, isPublished: true }
    );
    if (saved) reset();
  }

  async function handleDelete(page: AdminPage) {
    if (!window.confirm(`Delete page "${page.title}"?`)) return;
    if ((await remove(page.id)) && editingId === page.id) reset();
  }

  const field = (key: keyof typeof EMPTY_FORM) => ({
    id: `page-${key}`,
    value: form[key],
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((prev) => ({ ...prev, [key]: e.target.value })),
  });

  return (
    <section className="min-w-0 space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="font-semibold">Pages</h2>
      {error && <div className="alert-error">{error}</div>}
      <form onSubmit={handleSubmit} className="space-y-3 text-sm">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="page-title" className={adminFormLabelClass}>
              Title *
            </label>
            <input
              type="text"
              required
              maxLength={191}
              placeholder="e.g. Shipping Policy"
              className={adminInputClass}
              {...field("title")}
            />
          </div>
          <div>
            <label htmlFor="page-slug" className={adminFormLabelClass}>
              Address (/pages/...) *
            </label>
            <input
              type="text"
              required
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              title="Small letters, numbers and hyphens only"
              placeholder="e.g. shipping-policy"
              className={`${adminInputClass} font-mono`}
              {...field("slug")}
            />
          </div>
        </div>
        <div>
          <label htmlFor="page-content" className={adminFormLabelClass}>
            Content *
          </label>
          <textarea
            rows={editingId ? 10 : 4}
            required
            placeholder="Write page content..."
            className={adminInputClass}
            {...field("content")}
          />
        </div>
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={busy}
            className={adminPrimaryButtonClass}
          >
            {editingId ? "Save Page" : "Publish Page"}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={reset}
              className={adminSecondaryButtonClass}
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      {pages.length === 0 ? (
        <p className="text-xs text-slate-500">
          No pages created yet. The store shows its built-in text for About,
          Contact, Shipping, Returns, FAQ, Privacy and Terms.
        </p>
      ) : (
        <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 text-xs">
          {pages.map((p) => (
            <li key={p.id} className="flex items-center gap-3 p-2.5">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-slate-900">{p.title}</p>
                <p className="truncate text-slate-500">
                  <span className="font-mono">/pages/{p.slug}</span> ·{" "}
                  {p.isPublished ? "Published" : "Hidden"}
                </p>
              </div>
              <div className="flex gap-1.5">
                <a
                  href={`/pages/${p.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`Open ${p.title} on the store`}
                  title="Open on store"
                  className={adminIconButtonClass}
                >
                  <EyeIcon />
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(p.id);
                    setForm({
                      title: p.title,
                      slug: p.slug,
                      content: p.content,
                    });
                  }}
                  aria-label={`Edit ${p.title}`}
                  title="Edit"
                  className={adminIconButtonClass}
                >
                  <PencilIcon />
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => save(p.id, { isPublished: !p.isPublished })}
                  aria-label={`${p.isPublished ? "Hide" : "Publish"} ${p.title}`}
                  title={p.isPublished ? "Hide" : "Publish"}
                  className={adminIconButtonClass}
                >
                  <PowerIcon />
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleDelete(p)}
                  aria-label={`Delete ${p.title}`}
                  title="Delete"
                  className={adminIconDangerButtonClass}
                >
                  <TrashIcon />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
