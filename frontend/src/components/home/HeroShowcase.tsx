import Link from "next/link";
import type { CategoryTreeNode } from "@/types";

export interface ShowcaseItem {
  label: string;
  src: string;
  search: string;
  /** Finds the matching store category, whatever the admin named it. */
  match: RegExp;
  href?: string;
}

export const SHOWCASE_ITEMS: ShowcaseItem[] = [
  {
    label: "Cables & Wires",
    src: "/images/hero/cables-coils.webp",
    search: "cable",
    match: /cable|wire/i,
  },
  {
    label: "Digital Multimeters",
    src: "/images/hero/multimeter.webp",
    search: "multimeter",
    match: /meter|tester/i,
  },
  {
    label: "Audio Connectors",
    src: "/images/hero/audio-connectors.webp",
    search: "banana",
    match: /audio|connector/i,
  },
  {
    label: "LED Lighting",
    src: "/images/hero/led-lighting.webp",
    search: "led",
    match: /light|led\b/i,
  },
  {
    label: "Extension Boards",
    src: "/images/hero/extension-board.webp",
    search: "extension",
    match: /extension|power strip/i,
  },
  {
    label: "MCBs & Switchgear",
    src: "/images/hero/mcb-breakers.webp",
    search: "mcb",
    match: /mcb|breaker|switchgear/i,
  },
  {
    label: "Switches & Sockets",
    src: "/images/hero/switches-sockets.webp",
    search: "socket",
    match: /socket|switches/i,
  },
  {
    label: "Electrical Tools",
    src: "/images/hero/electrical-tools.webp",
    search: "tools",
    match: /tool/i,
  },
];

/** Opens the real category when the store has one, otherwise a search. */
export function showcaseHref(
  item: ShowcaseItem,
  categories: CategoryTreeNode[]
): string {
  if (item.href) return item.href;
  const category = categories.find((c) => item.match.test(c.name));
  return category
    ? `/categories/${category.fullPath}`
    : `/products?search=${item.search}`;
}

/** Steps from the product in the centre, taking the shorter way round. */
function offsetFrom(active: number, index: number, count: number): number {
  const steps = (index - active + count) % count;
  return steps > count / 2 ? steps - count : steps;
}

function slideClass(offset: number): string {
  if (offset === 0) return "hero-slide-active";
  if (offset === -1) return "hero-slide-left";
  if (offset === 1) return "hero-slide-right";
  return offset < 0 ? "hero-slide-hidden-left" : "hero-slide-hidden-right";
}

interface HeroShowcaseProps {
  active: number;
  items?: ShowcaseItem[];
  categories: CategoryTreeNode[];
  onSelect: (index: number) => void;
}

/** One product in the spotlight, with its neighbours waiting on each side. */
export function HeroShowcase({
  active,
  items = SHOWCASE_ITEMS,
  categories,
  onSelect,
}: HeroShowcaseProps) {
  return (
    <div className="hero-stage relative mx-auto h-[210px] w-full max-w-[600px] sm:h-[330px] lg:h-[370px]">
      {/* The ring draws itself once, then stays lit */}
      <svg
        aria-hidden="true"
        viewBox="0 0 320 320"
        className="pointer-events-none absolute left-1/2 top-[46%] h-[86%] -translate-x-1/2 -translate-y-1/2 overflow-visible"
      >
        <circle cx="160" cy="160" r="150" className="hero-ring-glow" />
        <circle
          cx="160"
          cy="160"
          r="150"
          pathLength={100}
          className="hero-ring"
        />
        <circle cx="160" cy="160" r="126" className="hero-ring-inner" />
      </svg>

      <div
        aria-hidden="true"
        className="hero-podium pointer-events-none absolute bottom-[3%] left-1/2 h-[13%] w-[62%] -translate-x-1/2 rounded-[100%]"
      />

      {items.map((item, index) => {
        const offset = offsetFrom(active, index, items.length);
        const centred = offset === 0;
        // Always the same element, so the product glides instead of jumping.
        // The neighbours are a shortcut for mouse users; the dots below do the
        // same job for keyboards and screen readers.
        return (
          <Link
            key={`${item.src}-${index}`}
            href={showcaseHref(item, categories)}
            tabIndex={centred ? undefined : -1}
            aria-hidden={!centred}
            draggable={false}
            onClick={(event) => {
              if (centred) return;
              event.preventDefault();
              onSelect(index);
            }}
            className={`hero-slide ${slideClass(offset)}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.src}
              alt={item.label}
              width={640}
              height={640}
              draggable={false}
              fetchPriority={index === 0 ? "high" : "auto"}
              className={`h-full w-full object-contain ${
                centred ? "hero-float" : ""
              }`}
            />
          </Link>
        );
      })}
    </div>
  );
}
