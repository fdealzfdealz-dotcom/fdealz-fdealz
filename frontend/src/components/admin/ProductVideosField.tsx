"use client";

import { useState, type Dispatch, type SetStateAction } from "react";
import {
  adminFormLabelClass,
  adminInputClass,
} from "@/components/admin/formStyles";
import {
  ProductVideoPlayer,
  ProductVideoThumb,
} from "@/components/products/ProductVideo";
import { ApiClientError, productService } from "@/services";

const MAX_VIDEOS = 5;
const MAX_UPLOAD_MB = 50;

interface ProductVideosFieldProps {
  urls: string[];
  onChange: Dispatch<SetStateAction<string[]>>;
  uploading: boolean;
  onUploadingChange: (uploading: boolean) => void;
}

export function ProductVideosField({
  urls,
  onChange,
  uploading,
  onUploadingChange,
}: ProductVideosFieldProps) {
  const [upload, setUpload] = useState<{ idx: number; percent: number } | null>(
    null
  );
  const [previewIdx, setPreviewIdx] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(idx: number, file: File) {
    setError(null);
    if (!["video/mp4", "video/webm"].includes(file.type)) {
      setError(
        "Only MP4 or WebM videos can be uploaded. For other formats, use a YouTube link."
      );
      return;
    }
    if (file.size > MAX_UPLOAD_MB * 1024 * 1024) {
      setError(
        `This video is ${Math.ceil(file.size / 1024 / 1024)} MB. The limit is ${MAX_UPLOAD_MB} MB; put longer videos on YouTube and paste the link.`
      );
      return;
    }
    onUploadingChange(true);
    setUpload({ idx, percent: 0 });
    try {
      const { url } = await productService.uploadVideo(file, (percent) =>
        setUpload({ idx, percent })
      );
      onChange((prev) => prev.map((item, i) => (i === idx ? url : item)));
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Video upload failed"
      );
    } finally {
      setUpload(null);
      onUploadingChange(false);
    }
  }

  return (
    <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className={`${adminFormLabelClass} mb-0`}>
            Product Videos (Optional)
          </p>
          <p className="text-[11px] text-slate-500">
            Upload MP4/WebM up to {MAX_UPLOAD_MB} MB, or paste a YouTube link.
            Shown after the images on the product page.
          </p>
        </div>
        <button
          type="button"
          disabled={urls.length >= MAX_VIDEOS}
          onClick={() => onChange((prev) => [...prev, ""])}
          className="rounded-lg border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 transition hover:bg-teal-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          + Add Video
        </button>
      </div>

      {error && (
        <p role="alert" className="text-xs font-medium text-red-600">
          {error}
        </p>
      )}

      {urls.map((url, idx) => {
        const trimmed = url.trim();
        return (
          <div key={idx} className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <div className="h-8 w-8 flex-shrink-0">
                {trimmed ? (
                  <ProductVideoThumb url={trimmed} />
                ) : (
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white text-[10px] font-semibold text-slate-400">
                    {idx + 1}
                  </div>
                )}
              </div>
              <input
                type="text"
                aria-label={`Video ${idx + 1} link`}
                placeholder="YouTube link (https://youtu.be/...) or click Upload"
                value={url}
                onChange={(e) => {
                  const next = e.target.value;
                  onChange((prev) =>
                    prev.map((item, i) => (i === idx ? next : item))
                  );
                }}
                className={`${adminInputClass} min-w-[200px] flex-1`}
              />
              <label
                className={`rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 transition ${
                  uploading
                    ? "cursor-not-allowed opacity-60"
                    : "cursor-pointer hover:bg-slate-100"
                }`}
              >
                {upload?.idx !== idx
                  ? "Upload"
                  : upload.percent < 100
                    ? `Uploading ${upload.percent}%`
                    : "Saving..."}
                <input
                  type="file"
                  accept="video/mp4,video/webm"
                  aria-label={`Upload video ${idx + 1}`}
                  className="hidden"
                  disabled={uploading}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (file) void handleFile(idx, file);
                  }}
                />
              </label>
              {trimmed && (
                <button
                  type="button"
                  onClick={() => setPreviewIdx(previewIdx === idx ? null : idx)}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-medium text-slate-600 hover:bg-slate-100"
                >
                  {previewIdx === idx ? "Hide" : "Preview"}
                </button>
              )}
              <button
                type="button"
                disabled={uploading}
                onClick={() => {
                  setPreviewIdx(null);
                  onChange((prev) =>
                    prev.length > 1 ? prev.filter((_, i) => i !== idx) : [""]
                  );
                }}
                aria-label="Remove video"
                title="Remove video"
                className="rounded-lg border border-red-200 bg-red-50/70 px-2.5 py-1.5 text-[11px] font-semibold text-red-600 hover:bg-red-100 disabled:opacity-50"
              >
                ✕
              </button>
            </div>
            {previewIdx === idx && trimmed && (
              <ProductVideoPlayer
                url={trimmed}
                title={`Product video ${idx + 1}`}
                className="aspect-video w-full max-w-md rounded-lg bg-black"
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
