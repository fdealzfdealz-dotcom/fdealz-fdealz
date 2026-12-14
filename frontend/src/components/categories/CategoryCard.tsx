import Link from "next/link";

/** First match wins, so specific terms come before general ones. */
const FALLBACK_IMAGES: Array<[string[], string]> = [
  [["switchgear", "mcb", "breaker", "rccb"], "/images/hero/mcb-breakers.webp"],
  [
    ["connector", "banana", "audio", "speaker", "jack", "plug"],
    "/images/hero/audio-connectors.webp",
  ],
  [["cable", "wire", "wiring"], "/images/hero/cables-coils.webp"],
  [["light", "led", "bulb", "lamp"], "/images/hero/led-lighting.webp"],
  [["socket", "switch"], "/images/hero/switches-sockets.webp"],
  [["extension", "power"], "/images/hero/extension-board.webp"],
  [["tester", "meter", "multimeter"], "/images/hero/multimeter.webp"],
  [["tool"], "/images/hero/electrical-tools.webp"],
];

/** Uses the image uploaded in the admin panel, else a matching stock visual. */
export function getCategoryImage(cat: {
  slug: string;
  name: string;
  image?: string | null;
  children?: Array<{ slug: string; name: string }>;
}): string {
  if (cat.image) {
    return cat.image;
  }
  // The category's own name first, then its subcategories
  for (const { slug, name } of [cat, ...(cat.children ?? [])]) {
    const key = `${slug} ${name}`.toLowerCase();
    const match = FALLBACK_IMAGES.find(([words]) =>
      words.some((word) => key.includes(word))
    );
    if (match) return match[1];
  }
  return "/images/hero/mcb-breakers.webp";
}

function countLabel(count: number | undefined): string {
  if (!count) return "Browse range";
  return `${count} ${count === 1 ? "Product" : "Products"}`;
}

interface CategoryCardProps {
  href: string;
  name: string;
  image: string;
  productCount?: number;
  /** Filled teal, for the lead card of a row. */
  highlighted?: boolean;
  className?: string;
}

export function CategoryCard({
  href,
  name,
  image,
  productCount,
  highlighted = false,
  className = "",
}: CategoryCardProps) {
  return (
    <Link
      href={href}
      data-reveal
      className={`card-glow group flex flex-col rounded-2xl border p-4 hover:-translate-y-1.5 sm:p-5 ${
        highlighted
          ? "border-teal-700 bg-teal-700 text-white shadow-lg shadow-teal-900/20 hover:bg-teal-800"
          : "border-slate-200 bg-white text-slate-900 hover:border-teal-600"
      } ${className}`}
    >
      <span
        className={`card-shine relative flex h-16 w-16 items-center justify-center overflow-hidden rounded-xl p-1.5 ${
          highlighted ? "bg-white" : "bg-teal-50"
        }`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={image}
          alt=""
          className="h-full w-full object-contain mix-blend-multiply transition-transform duration-300 group-hover:scale-110"
        />
      </span>
      <span className="mt-4 block">
        <span
          className={`line-clamp-2 text-[15px] font-bold leading-snug tracking-tight ${
            highlighted ? "" : "group-hover:text-teal-800"
          }`}
        >
          {name}
        </span>
        <span
          className={`mt-1 block text-xs ${
            highlighted ? "text-teal-50/90" : "text-slate-500"
          }`}
        >
          {countLabel(productCount)}
        </span>
      </span>
    </Link>
  );
}
