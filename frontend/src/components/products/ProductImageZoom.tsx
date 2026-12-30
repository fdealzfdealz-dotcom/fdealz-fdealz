"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { productImageUrl, protectedImageProps } from "@/utils";

interface ZoomImage {
  url: string;
  altText?: string | null;
}

/**
 * The main product photo. On desktop, hovering shows an Amazon-style blue lens
 * over the photo and a large side-by-side magnified preview panel; clicking
 * (or tapping on mobile) opens the full-screen viewer.
 */
export function ZoomableProductImage({
  image,
  fallbackAlt,
  onOpen,
  className,
}: {
  image: ZoomImage;
  fallbackAlt: string;
  onOpen: () => void;
  className?: string;
}) {
  const [lensPos, setLensPos] = useState({ x: 50, y: 50, bgX: 50, bgY: 50 });
  const [hovering, setHovering] = useState(false);
  const src = productImageUrl(image.url);

  // Lens is 36% of container width/height -> 2.78x magnification
  const LENS_HALF = 18;

  return (
    <div
      className="relative h-full w-full"
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const rawX = ((e.clientX - r.left) / r.width) * 100;
        const rawY = ((e.clientY - r.top) / r.height) * 100;
        const clampedX = Math.max(LENS_HALF, Math.min(100 - LENS_HALF, rawX));
        const clampedY = Math.max(LENS_HALF, Math.min(100 - LENS_HALF, rawY));
        const bgX = ((clampedX - LENS_HALF) / (100 - LENS_HALF * 2)) * 100;
        const bgY = ((clampedY - LENS_HALF) / (100 - LENS_HALF * 2)) * 100;
        setLensPos({ x: clampedX, y: clampedY, bgX, bgY });
      }}
      onMouseEnter={() => {
        if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
          setHovering(true);
        }
      }}
      onMouseLeave={() => setHovering(false)}
    >
      <button
        type="button"
        onClick={onOpen}
        aria-label="Zoom image"
        className="group relative block h-full w-full cursor-zoom-in overflow-hidden rounded-2xl"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={image.altText ?? fallbackAlt}
          {...protectedImageProps}
          className={`${className ?? ""} protected-img`}
        />

        {/* Amazon-style blue-tinted zoom lens */}
        {hovering && (
          <span
            aria-hidden="true"
            style={{
              left: `${lensPos.x - LENS_HALF}%`,
              top: `${lensPos.y - LENS_HALF}%`,
              width: `${LENS_HALF * 2}%`,
              height: `${LENS_HALF * 2}%`,
              backgroundImage:
                "radial-gradient(rgba(59,130,246,0.35) 1px, transparent 1px)",
              backgroundSize: "4px 4px",
            }}
            className="pointer-events-none absolute hidden border border-sky-400/80 bg-sky-300/20 shadow-sm lg:block"
          />
        )}

        <span className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-white/90 px-3 py-1 text-[11px] font-medium text-teal-800 shadow-sm ring-1 ring-slate-200/80">
          <span className="hidden sm:inline">Click to see full view</span>
          <span className="sm:hidden">Tap to zoom</span>
        </span>
      </button>

      {/* Side-by-side magnified flyout panel (desktop) */}
      {hovering && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-[calc(100%+16px)] top-0 z-40 hidden h-[480px] w-[480px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl xl:h-[540px] xl:w-[540px] lg:block"
        >
          <div
            className="h-full w-full"
            style={{
              backgroundImage: `url("${src}")`,
              backgroundRepeat: "no-repeat",
              backgroundSize: "278% 278%",
              backgroundPosition: `${lensPos.bgX}% ${lensPos.bgY}%`,
            }}
          />
        </div>
      )}
    </div>
  );
}

/**
 * Full-screen photo viewer: tap or click a photo to zoom in 2.5x, then drag
 * or scroll to move around; arrows / swipe-free buttons and keys for next and
 * previous; Esc or ✕ closes.
 */
export function ProductImageLightbox({
  images,
  index,
  fallbackAlt,
  onClose,
  onIndexChange,
}: {
  images: ZoomImage[];
  index: number;
  fallbackAlt: string;
  onClose: () => void;
  onIndexChange: (index: number) => void;
}) {
  const [zoomed, setZoomed] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; left: number; top: number; moved: boolean } | null>(null);
  const count = images.length;
  const image = images[index];

  const go = useCallback(
    (step: number) => {
      setZoomed(false);
      onIndexChange((index + step + count) % count);
    },
    [count, index, onIndexChange]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight" && count > 1) go(1);
      if (e.key === "ArrowLeft" && count > 1) go(-1);
    };
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [count, go, onClose]);

  if (!image) return null;

  function toggleZoom(e: React.MouseEvent<HTMLImageElement>) {
    if (drag.current?.moved) return; // a drag, not a click
    const el = scrollRef.current;
    if (!el) return;
    if (zoomed) {
      setZoomed(false);
      return;
    }
    // Zoom in on the clicked spot
    const r = e.currentTarget.getBoundingClientRect();
    const fx = (e.clientX - r.left) / r.width;
    const fy = (e.clientY - r.top) / r.height;
    setZoomed(true);
    requestAnimationFrame(() => {
      el.scrollLeft = fx * el.scrollWidth - el.clientWidth / 2;
      el.scrollTop = fy * el.scrollHeight - el.clientHeight / 2;
    });
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Product photos"
      className="fixed inset-0 z-[80] flex flex-col bg-slate-950/95"
    >
      <div className="flex items-center justify-between px-4 py-3 text-white">
        <span className="text-sm font-medium">
          {index + 1} / {count}
          <span className="ml-3 text-xs text-white/60">
            {zoomed ? "Drag to move · tap to zoom out" : "Tap the photo to zoom in"}
          </span>
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="rounded-full bg-white/10 px-3 py-1.5 text-lg leading-none hover:bg-white/20"
        >
          ✕
        </button>
      </div>

      <div
        ref={scrollRef}
        className={`relative flex-1 ${zoomed ? "overflow-auto" : "overflow-hidden"}`}
        onMouseDown={(e) => {
          const el = scrollRef.current;
          if (!zoomed || !el) return;
          drag.current = { x: e.clientX, y: e.clientY, left: el.scrollLeft, top: el.scrollTop, moved: false };
        }}
        onMouseMove={(e) => {
          const el = scrollRef.current;
          const d = drag.current;
          if (!d || !el) return;
          const dx = e.clientX - d.x;
          const dy = e.clientY - d.y;
          if (Math.abs(dx) + Math.abs(dy) > 4) d.moved = true;
          el.scrollLeft = d.left - dx;
          el.scrollTop = d.top - dy;
        }}
        onMouseUp={() => {
          setTimeout(() => (drag.current = null), 0);
        }}
        onMouseLeave={() => (drag.current = null)}
      >
        <div
          className={
            zoomed
              ? "h-[250%] w-[250%]"
              : "flex h-full w-full items-center justify-center p-4"
          }
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={productImageUrl(image.url)}
            alt={image.altText ?? fallbackAlt}
            onClick={toggleZoom}
            {...protectedImageProps}
            className={
              zoomed
                ? "protected-img h-full w-full cursor-zoom-out select-none object-contain"
                : "protected-img max-h-full max-w-full cursor-zoom-in select-none rounded-lg bg-white object-contain"
            }
          />
        </div>
      </div>

      {count > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous photo"
            onClick={() => go(-1)}
            className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 px-3 py-2 text-lg font-bold text-slate-900 shadow hover:bg-white"
          >
            ‹
          </button>
          <button
            type="button"
            aria-label="Next photo"
            onClick={() => go(1)}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 px-3 py-2 text-lg font-bold text-slate-900 shadow hover:bg-white"
          >
            ›
          </button>
          <div className="flex gap-1.5 overflow-x-auto px-4 py-3">
            {images.map((img, i) => (
              <button
                key={`${img.url}-${i}`}
                type="button"
                onClick={() => {
                  setZoomed(false);
                  onIndexChange(i);
                }}
                className={`h-12 w-12 flex-shrink-0 overflow-hidden rounded-md border-2 bg-white p-0.5 ${
                  i === index ? "border-teal-400" : "border-transparent opacity-70 hover:opacity-100"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={productImageUrl(img.url)} alt="" {...protectedImageProps} className="protected-img h-full w-full object-contain" />
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
