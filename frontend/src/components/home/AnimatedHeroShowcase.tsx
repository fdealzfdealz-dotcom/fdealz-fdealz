"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

interface HeroItemSpec {
  id: string;
  label: string;
  src: string;
  href: string;
  positionClass: string;
  assembledClass: string;
  explodedClass: string;
  delayMs: number;
}

const HERO_ITEMS: HeroItemSpec[] = [
  {
    id: "switchboard",
    label: "MCB Panels & Copper Wires",
    src: "/images/hero/switchboard-wires.png",
    href: "/products?search=switch",
    positionClass: "left-[29%] top-[10%] z-10 w-[33%] sm:w-[30%]",
    assembledClass: "translate-x-0 translate-y-0 rotate-0 scale-100 opacity-100",
    explodedClass: "translate-x-0 -translate-y-14 rotate-3 scale-75 opacity-0",
    delayMs: 100,
  },
  {
    id: "drill",
    label: "Power Drills & Toolboxes",
    src: "/images/hero/drill-toolbox.png",
    href: "/products?search=drill",
    positionClass: "left-[3%] top-[20%] z-20 w-[31%] sm:w-[29%]",
    assembledClass: "translate-x-0 translate-y-0 rotate-0 scale-100 opacity-100",
    explodedClass: "-translate-x-16 -translate-y-10 -rotate-12 scale-75 opacity-0",
    delayMs: 220,
  },
  {
    id: "pipes",
    label: "PVC Conduits & Brass Valves",
    src: "/images/hero/pipes-valves.png",
    href: "/products?search=pipe",
    positionClass: "right-[16%] top-[18%] z-20 w-[32%] sm:w-[29%]",
    assembledClass: "translate-x-0 translate-y-0 rotate-0 scale-100 opacity-100",
    explodedClass: "translate-x-16 -translate-y-10 rotate-12 scale-75 opacity-0",
    delayMs: 340,
  },
  {
    id: "helmet",
    label: "Safety Gear & Hand Tools",
    src: "/images/hero/helmet-tools.png",
    href: "/products?search=tools",
    positionClass: "bottom-[2%] left-[12%] z-30 w-[33%] sm:w-[30%]",
    assembledClass: "translate-x-0 translate-y-0 rotate-0 scale-100 opacity-100",
    explodedClass: "-translate-x-16 translate-y-12 -rotate-12 scale-75 opacity-0",
    delayMs: 460,
  },
  {
    id: "faucet",
    label: "Faucets & Fastener Kits",
    src: "/images/hero/faucet-hardware.png",
    href: "/products?search=hardware",
    positionClass: "bottom-[2%] right-[3%] z-30 w-[33%] sm:w-[30%]",
    assembledClass: "translate-x-0 translate-y-0 rotate-0 scale-100 opacity-100",
    explodedClass: "translate-x-16 translate-y-12 rotate-12 scale-75 opacity-0",
    delayMs: 580,
  },
];

export function AnimatedHeroShowcase() {
  const [assembled, setAssembled] = useState(false);
  const [activeLabel, setActiveLabel] = useState<string>("Industrial & Hardware Catalog");

  useEffect(() => {
    const timer = setTimeout(() => setAssembled(true), 140);
    return () => clearTimeout(timer);
  }, []);

  function replayAssembly() {
    setAssembled(false);
    setTimeout(() => setAssembled(true), 450);
  }

  return (
    <div className="relative w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 shadow-md">
      <div className="relative h-[320px] w-full overflow-hidden sm:h-[380px]">
        {/* Photorealistic warehouse & workbench backdrop */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/hero/warehouse-bg.jpg"
          alt="Hardware and electrical supply warehouse"
          className="h-full w-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-slate-950/55 via-transparent to-slate-950/20"
        />

        {/* Top status & reassemble control */}
        <div className="absolute left-4 right-4 top-3 z-40 flex items-center justify-between gap-2">
          <span className="rounded-full bg-slate-950/80 px-3 py-1 text-[11px] font-medium text-white backdrop-blur">
            {activeLabel}
          </span>
          <button
            type="button"
            onClick={replayAssembly}
            className="rounded-full bg-white/95 px-3 py-1 text-[11px] font-semibold text-blue-700 shadow-sm transition hover:bg-blue-50"
          >
            ↻ Reassemble Parts
          </button>
        </div>

        {/* Transparent cutout product parts assembling directly onto the workbench */}
        <div className="absolute inset-0 mx-auto max-w-[640px]">
          {HERO_ITEMS.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              onMouseEnter={() => setActiveLabel(item.label)}
              style={{ transitionDelay: `${item.delayMs}ms` }}
              className={`group absolute ${item.positionClass} transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] hover:z-40 hover:-translate-y-2 hover:scale-105 ${
                assembled ? item.assembledClass : item.explodedClass
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.src}
                alt={item.label}
                className="aspect-square w-full object-contain drop-shadow-[0_14px_16px_rgba(0,0,0,0.45)]"
              />
            </Link>
          ))}
        </div>
      </div>

      {/* Bottom accent bar */}
      <div className="h-2.5 w-full bg-blue-900" />
    </div>
  );
}
