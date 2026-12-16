"use client";

import { useState, type Dispatch, type SetStateAction } from "react";
import {
  adminFormLabelClass,
  adminInputClass,
} from "@/components/admin/formStyles";
import { ApiClientError, productService } from "@/services";

export const MAX_MANUFACTURER_IMAGES = 15;

interface ManufacturerImagesFieldProps {
  urls: string[];
  onChange: Dispatch<SetStateAction<string[]>>;
  onError: (message: string | null) => void;
}

/**
 * "From the manufacturer" photos: large pictures (banners, feature graphics,
 * size charts) shown one under another at the bottom of the product page,
 * like the A+ content on an Amazon listing.
 */
export function ManufacturerImagesField({
  urls,
  onChange,
  onError,
}: ManufacturerImagesFieldProps) {
  const [uploadingIdx, setUploadingIdx] = useState<number | null>(null);
  /** "3 / 7" while several pictures upload at once */
  const [bulkProgress, setBulkProgress] = useState<string | null>(null);
  const busy = uploadingIdx !== null || bulkProgress !== null;

  /** Uploads the chosen pictures one by one, in order, after the current ones. */
  async function uploadMany(files: File[]) {
    const room = MAX_MANUFACTURER_IMAGES - urls.filter((u) => u.trim()).length;
    const picked = files.slice(0, Math.max(0, room));
    if (picked.length === 0) {
      onError(`At most ${MAX_MANUFACTURER_IMAGES} pictures.`);
      return;
    }
    onError(
      picked.length < files.length
        ? `Only ${picked.length} added: at most ${MAX_MANUFACTURER_IMAGES} pictures.`
        : null
    );
    // Empty rows are dropped, so new pictures follow the filled ones
    onChange((prev) => prev.filter((u) => u.trim()));
    for (let i = 0; i < picked.length; i++) {
      setBulkProgress(`${i + 1} / ${picked.length}`);
      try {
        const uploaded = await productService.uploadImage(picked[i]);
        onChange((prev) => [...prev, uploaded.url]);
      } catch (err) {
        onError(
          `${picked[i].name}: ${err instanceof ApiClientError ? err.message : "upload failed"}`
        );
      }
    }
    setBulkProgress(null);
  }

  const setAt = (idx: number, value: string) =>
    onChange((prev) => prev.map((item, i) => (i === idx ? value : item)));

  const move = (idx: number, by: -1 | 1) =>
    onChange((prev) => {
      const to = idx + by;
      if (to < 0 || to >= prev.length) return prev;
      const next = [...prev];
      [next[idx], next[to]] = [next[to], next[idx]];
      return next;
    });

  const smallButton =
    "rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-40";

  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-2">
        <label className={adminFormLabelClass}>
          From the manufacturer (pictures at the bottom of the product page)
        </label>
        <div className="flex flex-wrap gap-2">
          <label
            className={`rounded-lg border border-teal-700 bg-teal-700 px-3 py-1 text-xs font-semibold text-white transition hover:bg-teal-800 ${
              busy || urls.length >= MAX_MANUFACTURER_IMAGES
                ? "pointer-events-none opacity-50"
                : "cursor-pointer"
            }`}
          >
            {bulkProgress ? `Uploading ${bulkProgress}...` : "Upload Pictures"}
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              disabled={busy}
              onChange={(e) => {
                // Keep the order the files are named in (1.jpg, 2.jpg, ...)
                const files = Array.from(e.target.files ?? []).sort((a, b) =>
                  a.name.localeCompare(b.name, undefined, { numeric: true })
                );
                e.target.value = "";
                if (files.length > 0) void uploadMany(files);
              }}
            />
          </label>
          <button
            type="button"
            disabled={busy || urls.length >= MAX_MANUFACTURER_IMAGES}
            onClick={() => onChange((prev) => [...prev, ""])}
            className="rounded-lg border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 transition hover:bg-teal-100 disabled:opacity-50"
          >
            + Add by URL
          </button>
        </div>
      </div>
      <p className="mb-2 text-[11px] text-slate-500">
        Select several pictures at once with Upload Pictures; they are added in
        file-name order (1, 2, 3...). Wide pictures work best (about 1464 px
        wide), shown in this order, one under another. The FDealz watermark is
        added automatically.
      </p>
      <div className="space-y-2">
        {urls.length === 0 && (
          <p className="rounded-xl border border-dashed border-slate-300 bg-white px-3 py-3 text-xs text-slate-400">
            No pictures yet. This section is hidden on the product page until
            you add one.
          </p>
        )}
        {urls.map((url, idx) => (
          <div key={idx} className="flex flex-wrap items-center gap-2">
            {url.trim() ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={url.trim()}
                alt={`Manufacturer picture ${idx + 1}`}
                className="h-12 w-20 flex-shrink-0 rounded-xl border border-slate-200 bg-white object-contain p-1"
              />
            ) : (
              <div className="flex h-12 w-20 flex-shrink-0 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white text-[10px] font-semibold text-slate-400">
                Preview
              </div>
            )}
            <input
              type="text"
              placeholder={`Picture ${idx + 1} URL (https://... or /images/...)`}
              value={url}
              onChange={(e) => setAt(idx, e.target.value)}
              className={`${adminInputClass} min-w-[200px] flex-1`}
            />
            <label className="cursor-pointer rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-100">
              {uploadingIdx === idx ? "Uploading..." : "Upload"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                disabled={busy}
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (!file) return;
                  onError(null);
                  setUploadingIdx(idx);
                  try {
                    const uploaded = await productService.uploadImage(file);
                    setAt(idx, uploaded.url);
                  } catch (err) {
                    onError(
                      err instanceof ApiClientError ? err.message : "Image upload failed"
                    );
                  } finally {
                    setUploadingIdx(null);
                  }
                }}
              />
            </label>
            <button
              type="button"
              className={smallButton}
              disabled={idx === 0}
              onClick={() => move(idx, -1)}
              aria-label="Move up"
              title="Move up"
            >
              ↑
            </button>
            <button
              type="button"
              className={smallButton}
              disabled={idx === urls.length - 1}
              onClick={() => move(idx, 1)}
              aria-label="Move down"
              title="Move down"
            >
              ↓
            </button>
            <button
              type="button"
              onClick={() => onChange((prev) => prev.filter((_, i) => i !== idx))}
              aria-label="Remove picture"
              title="Remove picture"
              className="rounded-lg border border-red-200 bg-red-50/70 px-2.5 py-1.5 text-[11px] font-semibold text-red-600 hover:bg-red-100"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
