"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import {
  PencilIcon,
  PowerIcon,
  TrashIcon,
} from "@/components/admin/AdminActionIcons";
import { AdminNotice, AdminTable, StatusPill } from "@/components/admin/AdminList";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import {
  adminFormCardClass,
  adminFormLabelClass,
  adminIconButtonClass,
  adminIconDangerButtonClass,
  adminInputClass,
  adminPrimaryButtonClass,
  adminSecondaryButtonClass,
} from "@/components/admin/formStyles";
import { useAdminCollection } from "@/components/admin/useAdminCollection";
import { apiRequest } from "@/services";

interface CmsPageRow {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  isPublished: boolean;
  updatedAt: string;
}

const PRESET_SLUGS = [
  { slug: "about", title: "About FDealz" },
  { slug: "contact", title: "Contact Us" },
  { slug: "faq", title: "Frequently Asked Questions" },
  { slug: "privacy", title: "Privacy Policy" },
  { slug: "terms", title: "Terms & Conditions" },
  { slug: "shipping-policy", title: "Shipping Policy" },
  { slug: "return-policy", title: "Returns & Refunds Policy" },
];

export function CmsPageManager() {
  const {
    items: pages,
    busy,
    error,
    run,
    save,
    remove,
  } = useAdminCollection<CmsPageRow>("/admin/cms");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<CmsPageRow | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [content, setContent] = useState("");
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [isPublished, setIsPublished] = useState(true);

  function openCreate(preset?: { slug: string; title: string }) {
    setEditingId(null);
    setNotice(null);
    setTitle(preset?.title ?? "");
    setSlug(preset?.slug ?? "");
    setExcerpt("");
    setContent("");
    setMetaTitle(preset?.title ?? "");
    setMetaDescription("");
    setIsPublished(true);
    setShowForm(true);
  }

  function openEdit(page: CmsPageRow) {
    setNotice(null);
    setEditingId(page.id);
    setTitle(page.title);
    setSlug(page.slug);
    setExcerpt(page.excerpt ?? "");
    setContent(page.content);
    setMetaTitle(page.metaTitle ?? "");
    setMetaDescription(page.metaDescription ?? "");
    setIsPublished(page.isPublished);
    setShowForm(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const ok = await save(editingId, {
      title: title.trim(),
      slug: slug.trim().toLowerCase(),
      excerpt: excerpt.trim() || null,
      content: content.trim(),
      metaTitle: metaTitle.trim() || null,
      metaDescription: metaDescription.trim() || null,
      isPublished,
    });
    if (ok) {
      setShowForm(false);
      setEditingId(null);
      setNotice("Page content saved and synced with storefront.");
    }
  }

  async function handleTogglePublish(page: CmsPageRow) {
    const ok = await run(() =>
      apiRequest(`/admin/cms/${page.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isPublished: !page.isPublished }),
      })
    );
    if (ok) {
      setNotice(
        `${page.title} ${!page.isPublished ? "published" : "unpublished"}.`
      );
    }
  }

  const existingSlugs = new Set(pages.map((p) => p.slug));
  const missingPresets = PRESET_SLUGS.filter((p) => !existingSlugs.has(p.slug));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div>
          <h2 className="text-sm font-bold text-slate-900">
            Policy, About, Contact &amp; FAQ Pages
          </h2>
          <p className="text-xs text-slate-500">
            All published pages reflect immediately at{" "}
            <span className="font-mono">/pages/[slug]</span>.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {missingPresets.map((preset) => (
            <button
              key={preset.slug}
              type="button"
              onClick={() => openCreate(preset)}
              className="rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800 hover:bg-teal-100"
            >
              + {preset.title}
            </button>
          ))}
          <button
            type="button"
            onClick={() => openCreate()}
            className={adminPrimaryButtonClass}
          >
            + Custom Page
          </button>
        </div>
      </div>

      <AdminNotice error={error} notice={notice} />

      {showForm && (
        <form onSubmit={handleSubmit} className={`${adminFormCardClass} space-y-4 border-teal-200`}>
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-900">
              {editingId ? `Edit Page: ${title}` : "Create Website Page"}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className={adminSecondaryButtonClass}
            >
              Close
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className={adminFormLabelClass}>Page Title *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (!editingId && !slug) {
                    setSlug(
                      e.target.value
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, "-")
                        .replace(/^-+|-+$/g, "")
                    );
                  }
                }}
                className={adminInputClass}
              />
            </div>
            <div>
              <label className={adminFormLabelClass}>URL Slug *</label>
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="e.g. privacy, terms, faq, about"
                className={`${adminInputClass} font-mono`}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={adminFormLabelClass}>Short Summary / Excerpt</label>
              <input
                type="text"
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                className={adminInputClass}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={adminFormLabelClass}>Page Content *</label>
              <textarea
                rows={8}
                required
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Enter full policy, FAQ, or About Us content..."
                className={adminInputClass}
              />
            </div>
            <div>
              <label className={adminFormLabelClass}>SEO Meta Title</label>
              <input
                type="text"
                value={metaTitle}
                onChange={(e) => setMetaTitle(e.target.value)}
                className={adminInputClass}
              />
            </div>
            <div>
              <label className={adminFormLabelClass}>SEO Meta Description</label>
              <input
                type="text"
                value={metaDescription}
                onChange={(e) => setMetaDescription(e.target.value)}
                className={adminInputClass}
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
            />
            Published (visible to customers)
          </label>
          <div className="flex gap-2">
            <button type="submit" disabled={busy} className={adminPrimaryButtonClass}>
              {busy ? "Saving..." : "Save Page"}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className={adminSecondaryButtonClass}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <AdminTable
        columns={["Page Title", "URL", "Status", "Actions"]}
        loading={false}
        isEmpty={pages.length === 0}
        emptyText="No custom CMS pages saved yet — use the preset buttons above to customize About, FAQs, Privacy, Terms, Shipping, or Return policies."
        pagination={null}
        onPage={() => {}}
      >
        {pages.map((page) => (
          <tr key={page.id} className="hover:bg-slate-50/70">
            <td className="p-3.5 font-semibold text-slate-900">{page.title}</td>
            <td className="p-3.5 font-mono text-xs text-teal-700">
              <Link href={`/pages/${page.slug}`} target="_blank" className="hover:underline">
                /pages/{page.slug}
              </Link>
            </td>
            <td className="p-3.5">
              <StatusPill
                status={page.isPublished ? "ACTIVE" : "DRAFT"}
                label={page.isPublished ? "Published" : "Draft"}
              />
            </td>
            <td className="p-3.5">
              <div className="flex justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => openEdit(page)}
                  className={adminIconButtonClass}
                  title="Edit Page"
                >
                  <PencilIcon />
                </button>
                <button
                  type="button"
                  onClick={() => void handleTogglePublish(page)}
                  className={adminIconButtonClass}
                  title={page.isPublished ? "Unpublish" : "Publish"}
                >
                  <PowerIcon />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleting(page)}
                  className={adminIconDangerButtonClass}
                  title="Delete Page"
                >
                  <TrashIcon />
                </button>
              </div>
            </td>
          </tr>
        ))}
      </AdminTable>

      <ConfirmDialog
        open={deleting !== null}
        title={`Delete ${deleting?.title ?? "page"}?`}
        description="This removes the custom CMS page (built-in default content will be shown if it is a standard policy slug)."
        confirmLabel="Delete"
        onConfirm={async () => {
          if (!deleting) return;
          const id = deleting.id;
          setDeleting(null);
          await remove(id);
        }}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
