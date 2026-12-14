"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Container } from "@/components";
import type { StoreBanner } from "@/services";
import type { CategoryTreeNode } from "@/types";
import { HeroShowcase, SHOWCASE_ITEMS, showcaseHref } from "./HeroShowcase";

const SLIDE_MS = 4500;
const BANNER_MS = 6000;
const SWIPE_DISTANCE = 40;

const FACTS = [
  {
    title: "Delivery across India",
    text: "Live courier tracking",
    icon: "M14 18V6H2v12h3m9 0H9m10 0h3v-5l-4-5h-4M9 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm10 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z",
  },
  {
    title: "GST invoice",
    text: "With every order",
    icon: "M6 2h9l4 4v16l-3-2-2 2-2-2-2 2-2-2-2 2V2Zm3 7h7M9 13h7",
  },
  {
    title: "Pay your way",
    text: "UPI, card or cash on delivery",
    icon: "M2 6h20v12H2zM2 10h20M6 15h4",
  },
];

/** Circuit tracks behind the hero; a pulse of current runs along each one. */
const TRACKS = [
  "M0 90h330l56 56h210l60-60h260",
  "M0 250h210l40 40h330l70-70h200",
  "M1440 120h-170l-60 60h-120",
  "M1440 400h-250l-50-50h-130",
  "M0 430h420l44-44h260",
];

function CircuitTracks() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1440 500"
      preserveAspectRatio="xMidYMid slice"
      className="hero-tracks pointer-events-none absolute inset-0 h-full w-full"
      fill="none"
    >
      {TRACKS.map((d, index) => (
        <g key={d}>
          <path d={d} className="hero-track" />
          <path
            d={d}
            pathLength={100}
            className="hero-pulse"
            style={{ animationDelay: `${index * 1.3}s` }}
          />
        </g>
      ))}
    </svg>
  );
}

/** Moves to the next slide on a timer, unless the visitor paused it. */
function useSlides(count: number, delay: number) {
  const [index, setIndex] = useState(0);
  const [stopped, setStopped] = useState(false);
  const [held, setHeld] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStopped(true);
    }
  }, []);

  useEffect(() => setIndex(0), [count]);

  useEffect(() => {
    if (count < 2 || stopped || held) return;
    const timer = setTimeout(() => setIndex((i) => (i + 1) % count), delay);
    return () => clearTimeout(timer);
  }, [count, delay, stopped, held, index]);

  return {
    index: Math.min(index, count - 1),
    select: (next: number) => setIndex((next + count) % count),
    stopped,
    toggle: () => setStopped((s) => !s),
    hold: setHeld,
  };
}

interface HeroSectionProps {
  /** Banners the admin created; the product showcase is shown without them. */
  banners: StoreBanner[];
  categories: CategoryTreeNode[];
}

export function HeroSection({ banners, categories }: HeroSectionProps) {
  const hasBanners = banners.length > 0;
  const count = hasBanners ? banners.length : SHOWCASE_ITEMS.length;
  const slides = useSlides(count, hasBanners ? BANNER_MS : SLIDE_MS);
  const touchStart = useRef<number | null>(null);

  const banner = hasBanners ? banners[slides.index] : null;
  const item = SHOWCASE_ITEMS[hasBanners ? 0 : slides.index];

  function endSwipe(x: number) {
    if (touchStart.current === null) return;
    const distance = x - touchStart.current;
    touchStart.current = null;
    if (Math.abs(distance) >= SWIPE_DISTANCE) {
      slides.select(slides.index + (distance < 0 ? 1 : -1));
    }
  }

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-brand-ink via-brand-deep to-brand-ocean text-white">
      <CircuitTracks />

      <Container className="relative max-w-7xl pb-5 pt-6 sm:pb-7 sm:pt-8 md:pt-10 lg:pb-9">
        <div className="grid items-center gap-x-10 gap-y-3 sm:gap-y-6 lg:min-h-[440px] lg:grid-cols-2">
          {banner ? (
            <HeroCopy
              key={banner.id}
              title={banner.title}
              text={banner.subtitle}
            >
              <Link
                href={banner.linkUrl ?? "/products"}
                className="hero-cta-primary"
              >
                Shop Now <span aria-hidden="true" className="max-[359px]:hidden">→</span>
              </Link>
              <Link href="/categories" className="hero-cta-secondary">
                Browse Categories
              </Link>
            </HeroCopy>
          ) : (
            <HeroCopy
              title={
                <>
                  Precision Electrical Components &amp;{" "}
                  <span className="text-brand-mint">Audio Systems</span>
                </>
              }
              text="Cables, switchgear, lighting, tools and audio connectors for your home, studio or job site."
            >
              <Link href="/categories" className="hero-cta-primary">
                Browse Categories <span aria-hidden="true" className="max-[359px]:hidden">→</span>
              </Link>
              <Link href="/products" className="hero-cta-secondary">
                View All Products
              </Link>
            </HeroCopy>
          )}

          <div
            role="group"
            aria-roledescription="carousel"
            aria-label={hasBanners ? "Offers" : "What we sell"}
            onMouseEnter={() => slides.hold(true)}
            onMouseLeave={() => slides.hold(false)}
            onFocus={() => slides.hold(true)}
            onBlur={() => slides.hold(false)}
            onTouchStart={(e) => {
              touchStart.current = e.touches[0].clientX;
            }}
            onTouchEnd={(e) => endSwipe(e.changedTouches[0].clientX)}
            className="hero-enter-stage min-w-0"
          >
            {banner ? (
              <Link
                href={banner.linkUrl ?? "/products"}
                className="relative block aspect-[16/10] overflow-hidden rounded-3xl bg-brand-ink shadow-2xl shadow-black/40 ring-1 ring-white/15"
              >
                {banners.map((b, index) => (
                  <picture
                    key={b.id}
                    className={`absolute inset-0 transition-opacity duration-700 ${
                      index === slides.index ? "opacity-100" : "opacity-0"
                    }`}
                  >
                    {b.mobileImageUrl && (
                      <source
                        media="(max-width: 640px)"
                        srcSet={b.mobileImageUrl}
                      />
                    )}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={b.imageUrl}
                      alt={index === slides.index ? b.title : ""}
                      className={`h-full w-full object-cover ${
                        index === slides.index ? "hero-banner-zoom" : ""
                      }`}
                    />
                  </picture>
                ))}
              </Link>
            ) : (
              <HeroShowcase
                active={slides.index}
                categories={categories}
                onSelect={slides.select}
              />
            )}

            <div className="mt-1 flex min-h-11 flex-wrap items-center justify-center gap-x-5 gap-y-0 sm:mt-3 sm:gap-y-1">
              {!banner && (
                <Link
                  key={item.label}
                  href={showcaseHref(item, categories)}
                  className="hero-caption inline-flex min-h-11 items-center justify-center gap-2 text-sm font-semibold hover:text-brand-mint sm:w-56 sm:justify-end sm:text-base"
                >
                  {item.label} <span aria-hidden="true">→</span>
                </Link>
              )}
              {count > 1 && (
                <div className="flex items-center">
                  {Array.from({ length: count }, (_, index) => {
                    const current = index === slides.index;
                    const label = hasBanners
                      ? banners[index].title
                      : SHOWCASE_ITEMS[index].label;
                    return (
                      <button
                        key={label + index}
                        type="button"
                        onClick={() => slides.select(index)}
                        aria-label={`Show ${label}`}
                        aria-current={current}
                        className="group flex h-9 items-center px-1"
                      >
                        <span
                          className={`block h-2 rounded-full transition-all duration-500 ${
                            current
                              ? "w-7 bg-brand-mint"
                              : "w-2 bg-white/35 group-hover:bg-white/70"
                          }`}
                        />
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={slides.toggle}
                    aria-label={
                      slides.stopped ? "Play slideshow" : "Pause slideshow"
                    }
                    className="ml-1 flex h-9 w-9 items-center justify-center rounded-full text-white/70 transition hover:bg-white/10 hover:text-white"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      className="h-4 w-4"
                      aria-hidden="true"
                    >
                      <path
                        d={
                          slides.stopped
                            ? "M8 5v14l11-7z"
                            : "M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"
                        }
                      />
                    </svg>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <ul className="hero-enter-facts mt-3 grid grid-cols-3 gap-x-2 border-t border-white/15 pt-4 sm:mt-6 sm:gap-x-8 sm:gap-y-4 sm:pt-5">
          {FACTS.map((fact) => (
            <li
              key={fact.title}
              className="flex flex-col items-center gap-1.5 text-center sm:flex-row sm:gap-3 sm:text-left"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-5 w-5 flex-shrink-0 text-brand-mint sm:h-6 sm:w-6"
                aria-hidden="true"
              >
                <path d={fact.icon} />
              </svg>
              <p className="text-sm leading-snug text-slate-300">
                <span className="block text-[11px] font-semibold text-white sm:text-sm">
                  {fact.title}
                </span>
                <span className="hidden sm:inline">{fact.text}</span>
              </p>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

function HeroCopy({
  title,
  text,
  children,
}: {
  title: ReactNode;
  text: string | null;
  children: ReactNode;
}) {
  return (
    <div className="hero-copy min-w-0 max-w-xl">
      <h1 className="text-balance break-words text-[1.75rem] font-extrabold leading-[1.12] tracking-tight sm:text-5xl xl:text-[3.4rem]">
        {title}
      </h1>
      {text && (
        <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-slate-200 sm:mt-4 sm:text-lg">
          {text}
        </p>
      )}
      <div className="mt-5 grid grid-cols-2 gap-2 sm:mt-6 sm:flex sm:flex-wrap sm:gap-3">
        {children}
      </div>
    </div>
  );
}
