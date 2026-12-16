"use client";

import { useState, type ReactNode } from "react";
import { adminInputClass } from "@/components/admin/formStyles";
import { ApiClientError, productService, type AiListing } from "@/services";

export type AiListingPart =
  | "name"
  | "bulletPoints"
  | "shortDescription"
  | "highlights"
  | "specifications"
  | "seo";

const PART_LABELS: Record<AiListingPart, string> = {
  name: "Title",
  bulletPoints: "Description points",
  shortDescription: "Short summary",
  highlights: "Key features",
  specifications: "Specifications",
  seo: "Google (SEO) title, description, keywords",
};

const ALL_PARTS = Object.keys(PART_LABELS) as AiListingPart[];

interface AiListingPanelProps {
  name: string;
  brand?: string;
  category?: string;
  imageUrls: string[];
  onApply: (listing: AiListing, parts: Set<AiListingPart>) => void;
}

/**
 * "Generate with AI": Gemini writes the listing text from the seller's notes
 * and photos. Nothing is saved here: the admin picks what to copy into the
 * form, checks it, and saves the product as usual.
 */
export function AiListingPanel({ name, brand, category, imageUrls, onApply }: AiListingPanelProps) {
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState("");
  const [usePhotos, setUsePhotos] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AiListing | null>(null);
  const [parts, setParts] = useState<Set<AiListingPart>>(new Set(ALL_PARTS));
  const [applied, setApplied] = useState(false);

  const photos = imageUrls.map((u) => u.trim()).filter(Boolean).slice(0, 6);

  async function generate() {
    if (!name.trim() && !notes.trim() && !(usePhotos && photos.length)) {
      setError("Type the product name, or paste some details, first.");
      return;
    }
    setBusy(true);
    setError(null);
    setApplied(false);
    try {
      const res = await productService.aiGenerate({
        name: name.trim() || undefined,
        notes: notes.trim() || undefined,
        brand: brand || undefined,
        category: category || undefined,
        imageUrls: usePhotos && photos.length ? photos : undefined,
      });
      setResult(res.data ?? null);
      // A title the admin typed is kept unless they tick the AI's one
      setParts(new Set(name.trim() ? ALL_PARTS.filter((p) => p !== "name") : ALL_PARTS));
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "AI could not write the listing. Try again.");
    } finally {
      setBusy(false);
    }
  }

  function toggle(part: AiListingPart) {
    setParts((prev) => {
      const next = new Set(prev);
      if (next.has(part)) next.delete(part);
      else next.add(part);
      return next;
    });
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-violet-200 bg-gradient-to-r from-violet-50 to-indigo-50 px-4 py-2.5 text-sm font-semibold text-violet-800 transition hover:from-violet-100 hover:to-indigo-100"
      >
        ✨ Generate 10 points &amp; 10 key features with AI (from title + photos)
      </button>
    );
  }

  return (
    <div className="space-y-3 rounded-xl border border-violet-200 bg-violet-50/40 p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-sm font-bold text-violet-900">✨ Generate listing with AI</p>
          <p className="text-[11px] text-slate-600">
            Type the product title and upload the photos, then press Generate: AI writes 10
            description points and 10 key features from them. Extra details below are optional but
            make it more accurate.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-slate-600 hover:bg-slate-50"
        >
          Hide
        </button>
      </div>

      <textarea
        rows={5}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder={"Optional extra details, e.g.\n6.35mm stereo male to 2 x 6.35mm stereo female Y splitter\n2 pieces in the pack\nnickel plated, black plastic body\nfor mixers, amplifiers, headphones"}
        className={`${adminInputClass} font-normal`}
      />

      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-1.5 text-xs text-slate-700">
          <input
            type="checkbox"
            checked={usePhotos}
            onChange={(e) => setUsePhotos(e.target.checked)}
            disabled={photos.length === 0}
          />
          {photos.length
            ? `Let AI look at the product photos (${photos.length})`
            : "Add product photos above to let AI look at them"}
        </label>
        <button
          type="button"
          onClick={generate}
          disabled={busy}
          className="ml-auto rounded-lg bg-violet-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-violet-700 disabled:cursor-wait disabled:opacity-60"
        >
          {busy ? "Writing… (10–30 sec)" : result ? "↻ Generate again" : "✨ Generate"}
        </button>
      </div>

      {error && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>
      )}

      {result && (
        <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-700">
          <p className="rounded-md bg-amber-50 px-2.5 py-1.5 text-[11px] font-medium text-amber-800">
            ⚠ AI can get numbers wrong. Check lengths, sizes, piece counts and specs against the real
            product before saving.
          </p>

          <Preview label="Title" on={parts.has("name")} onToggle={() => toggle("name")}>
            <p className="font-semibold text-slate-900">{result.name}</p>
          </Preview>

          <Preview label="Description points" on={parts.has("bulletPoints")} onToggle={() => toggle("bulletPoints")}>
            <ul className="list-disc space-y-1 pl-4">
              {result.bulletPoints.map((p, i) => (
                <li key={i}>{p}</li>
              ))}
            </ul>
          </Preview>

          <Preview label="Short summary" on={parts.has("shortDescription")} onToggle={() => toggle("shortDescription")}>
            <p>{result.shortDescription}</p>
          </Preview>

          <Preview label="Key features" on={parts.has("highlights")} onToggle={() => toggle("highlights")}>
            <ul className="list-disc space-y-0.5 pl-4">
              {result.highlights.map((h, i) => (
                <li key={i}>{h}</li>
              ))}
            </ul>
          </Preview>

          <Preview label="Specifications" on={parts.has("specifications")} onToggle={() => toggle("specifications")}>
            {result.specifications.length ? (
              <table className="w-full text-left">
                <tbody>
                  {result.specifications.map((s, i) => (
                    <tr key={i} className="border-t border-slate-100">
                      <td className="py-0.5 pr-2 text-slate-500">{s.label}</td>
                      <td className="py-0.5">
                        {s.value}
                        {s.unit ? ` ${s.unit}` : ""}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="text-slate-400">None: not enough facts given.</p>
            )}
          </Preview>

          <Preview label="Google (SEO)" on={parts.has("seo")} onToggle={() => toggle("seo")}>
            <p className="font-medium text-blue-800">{result.metaTitle}</p>
            <p>{result.metaDescription}</p>
            <p className="text-slate-500">{result.metaKeywords}</p>
          </Preview>

          <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2.5">
            <button
              type="button"
              disabled={parts.size === 0}
              onClick={() => {
                onApply(result, parts);
                setApplied(true);
              }}
              className="rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-teal-700 disabled:opacity-50"
            >
              Copy ticked parts into the form
            </button>
            {applied && (
              <span className="text-[11px] font-medium text-teal-700">
                ✓ Copied. Check the fields below, then save the product.
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Preview({
  label,
  on,
  onToggle,
  children,
}: {
  label: string;
  on: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <div className={on ? "" : "opacity-50"}>
      <label className="mb-1 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">
        <input type="checkbox" checked={on} onChange={onToggle} />
        {label}
      </label>
      {children}
    </div>
  );
}
