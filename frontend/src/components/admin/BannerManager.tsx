"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import {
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
};

const PLACEMENTS: Record<string, string> = {
  HOME_HERO: "Homepage top banner",
  PROMO: "Homepage offer card",
};

const PLACEMENT_DIMENSIONS: Record<string, { label: string; previewClass: string }> = {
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
  const [editingId, setEditingId] = useState<string | null>(null);

  function reset() {
    setEditingId(null);
    setForm(EMPTY_FORM);
  }

  function edit(banner: AdminBanner) {
    setEditingId(banner.id);
    setForm({
      title: banner.title,
      subtitle: banner.subtitle ?? "",
      imageUrl: banner.imageUrl,
      linkUrl: banner.linkUrl ?? "",
      placement: banner.placement,
      sortOrder: String(banner.sortOrder),
    });
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const saved = await save(editingId, {
      ...form,
      sortOrder: Number(form.sortOrder) || 0,
    });
    if (saved) reset();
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

  async function handleDelete(banner: AdminBanner) {
    if (!window.confirm(`Delete banner "${banner.title}"?`)) return;
    if ((await remove(banner.id)) && editingId === banner.id) reset();
  }

  const field = (key: keyof typeof EMPTY_FORM) => ({
    id: `banner-${key}`,
    value: form[key],
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setForm((prev) => ({ ...prev, [key]: e.target.value })),
  });

  return (
    <section className="min-w-0 space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="font-semibold">Banners</h2>
      {error && <div className="alert-error">{error}</div>}
      <form
        onSubmit={handleSubmit}
        className="grid gap-3 text-sm sm:grid-cols-2"
      >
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
              {(PLACEMENT_DIMENSIONS[form.placement] ?? PLACEMENT_DIMENSIONS.HOME_HERO).label}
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
                Banner Preview ({form.placement === "PROMO" ? "Offer Card" : "Top Banner"})
              </p>
              <span className="text-[11px] text-slate-400">
                {form.placement === "PROMO" ? "1200 × 450 px (180 px)" : "1600 × 1000 px (16:10)"}
              </span>
            </div>
            <div
              className={`relative overflow-hidden rounded-xl border border-slate-200 bg-gradient-to-br from-[#04242d] via-[#06333f] to-[#0a4b56] ${
                (PLACEMENT_DIMENSIONS[form.placement] ?? PLACEMENT_DIMENSIONS.HOME_HERO).previewClass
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
                    {(PLACEMENT_DIMENSIONS[form.placement] ?? PLACEMENT_DIMENSIONS.HOME_HERO).label}
                  </p>
                </div>
              )}
              {(form.title.trim() || form.subtitle.trim()) && form.placement === "PROMO" && (
                <div className="pointer-events-none absolute inset-y-0 left-0 flex max-w-[75%] flex-col justify-center p-4 text-white">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-teal-300">
                    Special Offer
                  </span>
                  {form.title.trim() && (
                    <p className="mt-0.5 truncate text-sm font-bold">{form.title}</p>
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
        <div className="flex gap-2 sm:col-span-2">
          <button
            type="submit"
            disabled={busy}
            className={adminPrimaryButtonClass}
          >
            {editingId ? "Save Banner" : "Add Banner"}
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

      {banners.length === 0 ? (
        <p className="text-xs text-slate-500">No banners added yet.</p>
      ) : (
        <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 text-xs">
          {banners.map((b) => (
            <li key={b.id} className="flex items-center gap-3 p-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={b.imageUrl}
                alt=""
                className="h-10 w-16 flex-shrink-0 rounded-md bg-slate-100 object-cover"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-slate-900">{b.title}</p>
                <p className="text-slate-500">
                  {PLACEMENTS[b.placement] ?? b.placement} ·{" "}
                  {b.isActive ? "Showing" : "Hidden"}
                </p>
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => edit(b)}
                  aria-label={`Edit ${b.title}`}
                  title="Edit"
                  className={adminIconButtonClass}
                >
                  <PencilIcon />
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => save(b.id, { isActive: !b.isActive })}
                  aria-label={`${b.isActive ? "Hide" : "Show"} ${b.title}`}
                  title={b.isActive ? "Hide" : "Show"}
                  className={adminIconButtonClass}
                >
                  <PowerIcon />
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleDelete(b)}
                  aria-label={`Delete ${b.title}`}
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
