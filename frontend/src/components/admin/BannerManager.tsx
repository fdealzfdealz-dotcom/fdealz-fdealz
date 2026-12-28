"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import {
  EyeIcon,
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
  adminSelectClass,
} from "@/components/admin/formStyles";
import { useAdminCollection } from "@/components/admin/useAdminCollection";
import { categoryService, type StoreBanner } from "@/services";

type AdminBanner = StoreBanner & { isActive: boolean };

const EMPTY_FORM = {
  title: "",
  subtitle: "",
  imageUrl: "",
  linkUrl: "",
  placement: "HOME_HERO",
  sortOrder: "0",
  isActive: true,
};

const PLACEMENTS: Record<string, string> = {
  HOME_HERO: "Hero Section (Top Carousel)",
  PROMO: "Homepage Offer Card",
};

const PLACEMENT_DIMENSIONS: Record<
  string,
  { label: string; previewClass: string }
> = {
  HOME_HERO: {
    label: "Fixed ratio 16:10 · Recommended 1600 × 1000 px",
    previewClass: "aspect-[16/10] w-full max-w-md",
  },
  PROMO: {
    label: "Fixed height 180 px · Recommended 1200 × 450 px",
    previewClass: "h-[180px] w-full max-w-xl",
  },
};

export function BannerManager() {
  const {
    items: banners,
    busy,
    error,
    run,
    save,
    remove,
  } = useAdminCollection<AdminBanner>("/admin/banners");

  const [form, setForm] = useState(EMPTY_FORM);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewing, setViewing] = useState<AdminBanner | null>(null);
  const [deleting, setDeleting] = useState<AdminBanner | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function openCreate(placement: "HOME_HERO" | "PROMO" = "HOME_HERO") {
    setEditingId(null);
    setViewing(null);
    setNotice(null);
    setForm({ ...EMPTY_FORM, placement });
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
  }

  function openEdit(banner: AdminBanner) {
    setViewing(null);
    setNotice(null);
    setEditingId(banner.id);
    setForm({
      title: banner.title,
      subtitle: banner.subtitle ?? "",
      imageUrl: banner.imageUrl,
      linkUrl: banner.linkUrl ?? "",
      placement: banner.placement,
      sortOrder: String(banner.sortOrder),
      isActive: banner.isActive,
    });
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setNotice(null);
    const wasEditing = Boolean(editingId);
    const saved = await save(editingId, {
      title: form.title,
      subtitle: form.subtitle,
      imageUrl: form.imageUrl,
      linkUrl: form.linkUrl,
      placement: form.placement,
      sortOrder: Number(form.sortOrder) || 0,
      isActive: form.isActive,
    });
    if (saved) {
      setNotice(wasEditing ? "Banner updated." : "Banner created.");
      closeForm();
    }
  }

  async function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    await run(async () => {
      const { url } = await categoryService.uploadImage(file);
      setForm((prev) => ({ ...prev, imageUrl: url }));
    });
  }

  async function handleToggle(banner: AdminBanner) {
    setNotice(null);
    const ok = await save(banner.id, { isActive: !banner.isActive });
    if (ok) {
      setNotice(
        banner.isActive
          ? `"${banner.title}" hidden from storefront.`
          : `"${banner.title}" is now live on storefront.`
      );
      if (viewing?.id === banner.id) {
        setViewing({ ...banner, isActive: !banner.isActive });
      }
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    const target = deleting;
    setDeleting(null);
    setNotice(null);
    const ok = await remove(target.id);
    if (ok) {
      setNotice(`Deleted "${target.title}".`);
      if (editingId === target.id) closeForm();
      if (viewing?.id === target.id) setViewing(null);
    }
  }

  const field = (key: Exclude<keyof typeof EMPTY_FORM, "isActive">) => ({
    id: `banner-${key}`,
    value: form[key],
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setForm((prev) => ({ ...prev, [key]: e.target.value })),
  });

  return (
    <section className="min-w-0 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Hero Section &amp; Banners ({banners.length})
          </h2>
          <p className="text-xs text-slate-500">
            Add, upload, view, edit, toggle, or delete Hero Section images and
            homepage offer banners.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {!showForm && (
            <button
              type="button"
              onClick={() => openCreate("HOME_HERO")}
              className={adminPrimaryButtonClass}
            >
              + Add Hero Image
            </button>
          )}
          <button
            type="button"
            onClick={() => (showForm ? closeForm() : openCreate("PROMO"))}
            className={adminSecondaryButtonClass}
          >
            {showForm ? "Close Form" : "+ Add Offer Banner"}
          </button>
        </div>
      </div>

      <AdminNotice error={error} notice={notice} />

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className={`${adminFormCardClass} border-teal-200`}
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-900">
              {editingId ? "Edit Banner" : "Add New Banner"}
            </h3>
            <button
              type="button"
              onClick={closeForm}
              className={adminSecondaryButtonClass}
            >
              Cancel
            </button>
          </div>

          <div className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <label htmlFor="banner-title" className={adminFormLabelClass}>
                Title *
              </label>
              <input
                type="text"
                required
                maxLength={191}
                placeholder="e.g. Festive Deals"
                className={adminInputClass}
                {...field("title")}
              />
            </div>
            <div>
              <label htmlFor="banner-placement" className={adminFormLabelClass}>
                Where it shows
              </label>
              <select className={adminSelectClass} {...field("placement")}>
                {Object.entries(PLACEMENTS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="banner-subtitle" className={adminFormLabelClass}>
                Subtitle
              </label>
              <input
                type="text"
                maxLength={500}
                placeholder="Short line under the title"
                className={adminInputClass}
                {...field("subtitle")}
              />
            </div>
            <div className="sm:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="banner-imageUrl" className={adminFormLabelClass}>
                  Image URL *
                </label>
                <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-800 ring-1 ring-teal-200/70">
                  {(
                    PLACEMENT_DIMENSIONS[form.placement] ??
                    PLACEMENT_DIMENSIONS.HOME_HERO
                  ).label}
                </span>
              </div>
              <input
                type="text"
                required
                placeholder="https://... or upload below"
                className={adminInputClass}
                {...field("imageUrl")}
              />
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                onChange={handleFile}
                disabled={busy}
                aria-label="Upload banner image"
                className="mt-2 block w-full text-xs text-slate-600"
              />

              <div className="mt-3">
                <div className="mb-1 flex items-center justify-between">
                  <p className="text-[11px] font-semibold text-slate-500">
                    Banner Preview (
                    {form.placement === "PROMO" ? "Offer Card" : "Top Banner"})
                  </p>
                  <span className="text-[11px] text-slate-400">
                    {form.placement === "PROMO"
                      ? "1200 × 450 px (180 px)"
                      : "1600 × 1000 px (16:10)"}
                  </span>
                </div>
                <div
                  className={`relative overflow-hidden rounded-xl border border-slate-200 bg-gradient-to-br from-[#04242d] via-[#06333f] to-[#0a4b56] ${
                    (
                      PLACEMENT_DIMENSIONS[form.placement] ??
                      PLACEMENT_DIMENSIONS.HOME_HERO
                    ).previewClass
                  }`}
                >
                  {form.imageUrl.trim() ? (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={form.imageUrl}
                        alt="Banner preview"
                        className="h-full w-full object-cover"
                      />
                      {form.placement === "PROMO" && (
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 bg-gradient-to-r from-[#04242d]/90 via-[#04242d]/60 to-transparent"
                        />
                      )}
                    </>
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center px-4 text-center text-teal-100/80">
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        className="mb-1.5 h-7 w-7 text-[#3ee8c4]"
                        aria-hidden="true"
                      >
                        <rect width="18" height="14" x="3" y="5" rx="2" />
                        <circle cx="8.5" cy="10.5" r="1.5" />
                        <path d="m21 15-5-5L5 19" />
                      </svg>
                      <p className="text-xs font-semibold text-white">
                        Upload or paste an image URL to preview
                      </p>
                      <p className="mt-0.5 text-[11px] text-teal-200/80">
                        {(
                          PLACEMENT_DIMENSIONS[form.placement] ??
                          PLACEMENT_DIMENSIONS.HOME_HERO
                        ).label}
                      </p>
                    </div>
                  )}
                  {(form.title.trim() || form.subtitle.trim()) &&
                    form.placement === "PROMO" && (
                      <div className="pointer-events-none absolute inset-y-0 left-0 flex max-w-[75%] flex-col justify-center p-4 text-white">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-teal-300">
                          Special Offer
                        </span>
                        {form.title.trim() && (
                          <p className="mt-0.5 truncate text-sm font-bold">
                            {form.title}
                          </p>
                        )}
                        {form.subtitle.trim() && (
                          <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-200">
                            {form.subtitle}
                          </p>
                        )}
                      </div>
                    )}
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="banner-linkUrl" className={adminFormLabelClass}>
                Link
              </label>
              <input
                type="text"
                placeholder="/products"
                className={adminInputClass}
                {...field("linkUrl")}
              />
            </div>
            <div>
              <label htmlFor="banner-sortOrder" className={adminFormLabelClass}>
                Display order
              </label>
              <input
                type="number"
                min={0}
                className={adminInputClass}
                {...field("sortOrder")}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, isActive: e.target.checked }))
                  }
                  className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                />
                <span>Active (show on storefront)</span>
              </label>
            </div>
          </div>

          <div className="flex gap-2 border-t border-slate-100 pt-3">
            <button
              type="submit"
              disabled={busy}
              className={adminPrimaryButtonClass}
            >
              {busy
                ? "Saving..."
                : editingId
                  ? "Update Banner"
                  : "Create Banner"}
            </button>
            <button
              type="button"
              onClick={closeForm}
              className={adminSecondaryButtonClass}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {viewing && !showForm && (
        <div className="rounded-xl border border-teal-200 bg-white p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                Banner Details
              </p>
              <h3 className="text-base font-bold text-slate-900">
                {viewing.title}
              </h3>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => openEdit(viewing)}
                className={adminPrimaryButtonClass}
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => setViewing(null)}
                className={adminSecondaryButtonClass}
              >
                Close
              </button>
            </div>
          </div>

          <div
            className={`relative overflow-hidden rounded-xl border border-slate-200 bg-slate-900 ${
              (
                PLACEMENT_DIMENSIONS[viewing.placement] ??
                PLACEMENT_DIMENSIONS.HOME_HERO
              ).previewClass
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={viewing.imageUrl}
              alt={viewing.title}
              className="h-full w-full object-cover"
            />
          </div>

          <dl className="grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <dt className="text-slate-400">Placement</dt>
              <dd className="mt-0.5 font-semibold text-slate-900">
                {PLACEMENTS[viewing.placement] ?? viewing.placement}
              </dd>
            </div>
            <div>
              <dt className="text-slate-400">Status</dt>
              <dd className="mt-0.5">
                <StatusPill
                  status={viewing.isActive ? "ACTIVE" : "INACTIVE"}
                  label={viewing.isActive ? "Showing" : "Hidden"}
                />
              </dd>
            </div>
            <div>
              <dt className="text-slate-400">Link</dt>
              <dd className="mt-0.5 font-mono text-slate-800">
                {viewing.linkUrl || "—"}
              </dd>
            </div>
            <div>
              <dt className="text-slate-400">Display Order</dt>
              <dd className="mt-0.5 font-semibold text-slate-900">
                {viewing.sortOrder}
              </dd>
            </div>
            {viewing.subtitle && (
              <div className="sm:col-span-2 lg:col-span-4">
                <dt className="text-slate-400">Subtitle</dt>
                <dd className="mt-0.5 text-slate-700">{viewing.subtitle}</dd>
              </div>
            )}
          </dl>
        </div>
      )}

      {!showForm && (
        <AdminTable
          columns={[
            "Preview",
            "Title",
            "Placement",
            "Link",
            "Order",
            "Status",
            "Actions",
          ]}
          loading={busy && banners.length === 0}
          isEmpty={banners.length === 0}
          emptyText="No banners added yet. Click + Add Banner to create one."
          pagination={null}
          onPage={() => undefined}
        >
          {banners.map((b) => (
            <tr key={b.id} className="hover:bg-slate-50/70">
              <td className="p-3.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={b.imageUrl}
                  alt={b.title}
                  className="h-11 w-20 rounded-lg border border-slate-200 bg-slate-100 object-cover"
                />
              </td>
              <td className="max-w-[14rem] p-3.5">
                <p className="truncate font-semibold text-slate-900">
                  {b.title}
                </p>
                {b.subtitle && (
                  <p className="truncate text-[11px] text-slate-500">
                    {b.subtitle}
                  </p>
                )}
              </td>
              <td className="p-3.5 text-xs text-slate-700">
                {PLACEMENTS[b.placement] ?? b.placement}
              </td>
              <td className="p-3.5 font-mono text-xs text-slate-600">
                {b.linkUrl || "—"}
              </td>
              <td className="p-3.5 tabular-nums text-xs text-slate-700">
                {b.sortOrder}
              </td>
              <td className="p-3.5">
                <StatusPill
                  status={b.isActive ? "ACTIVE" : "INACTIVE"}
                  label={b.isActive ? "Showing" : "Hidden"}
                />
              </td>
              <td className="p-3.5">
                <div className="flex justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => setViewing(b)}
                    aria-label={`View ${b.title}`}
                    title="View"
                    className={adminIconButtonClass}
                  >
                    <EyeIcon />
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(b)}
                    aria-label={`Edit ${b.title}`}
                    title="Edit"
                    className={adminIconButtonClass}
                  >
                    <PencilIcon />
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleToggle(b)}
                    aria-label={`${b.isActive ? "Hide" : "Show"} ${b.title}`}
                    title={b.isActive ? "Hide" : "Show"}
                    className={adminIconButtonClass}
                  >
                    <PowerIcon />
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setDeleting(b)}
                    aria-label={`Delete ${b.title}`}
                    title="Delete"
                    className={adminIconDangerButtonClass}
                  >
                    <TrashIcon />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </AdminTable>
      )}

      <ConfirmDialog
        open={deleting !== null}
        title={deleting ? `Delete "${deleting.title}"?` : "Delete banner?"}
        description="This banner will be permanently removed from the database and storefront."
        confirmLabel="Delete"
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleting(null)}
      />
    </section>
  );
}
