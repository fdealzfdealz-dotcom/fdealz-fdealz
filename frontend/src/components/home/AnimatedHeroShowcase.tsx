"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

interface PartSpec {
  id: string;
  label: string;
  href: string;
  assembledClass: string;
  explodedClass: string;
  delayMs: number;
}

const PARTS: PartSpec[] = [
  {
    id: "meter",
    label: "Digital Clamp Meter",
    href: "/products?search=meter",
    assembledClass: "translate-x-0 translate-y-0 rotate-0 scale-100 opacity-100",
    explodedClass: "-translate-x-10 -translate-y-8 -rotate-12 scale-90 opacity-60",
    delayMs: 80,
  },
  {
    id: "enclosure",
    label: "IP66 Control Enclosure",
    href: "/products?search=enclosure",
    assembledClass: "translate-x-0 translate-y-0 rotate-0 scale-100 opacity-100",
    explodedClass: "translate-x-0 -translate-y-10 rotate-3 scale-90 opacity-60",
    delayMs: 180,
  },
  {
    id: "cable",
    label: "OFC Shielded Cable",
    href: "/products?search=cable",
    assembledClass: "translate-x-0 translate-y-0 rotate-0 scale-100 opacity-100",
    explodedClass: "translate-x-10 -translate-y-8 rotate-12 scale-90 opacity-60",
    delayMs: 280,
  },
  {
    id: "spd",
    label: "Surge Protector (SPD)",
    href: "/products?search=surge",
    assembledClass: "translate-x-0 translate-y-0 rotate-0 scale-100 opacity-100",
    explodedClass: "-translate-x-12 translate-y-6 -rotate-6 scale-90 opacity-60",
    delayMs: 380,
  },
  {
    id: "plug",
    label: "CEE Industrial Plug",
    href: "/products?search=plug",
    assembledClass: "translate-x-0 translate-y-0 rotate-0 scale-100 opacity-100",
    explodedClass: "-translate-x-2 translate-y-10 rotate-12 scale-90 opacity-60",
    delayMs: 480,
  },
  {
    id: "dimmer",
    label: "Smart Dimmer Switch",
    href: "/products?search=switch",
    assembledClass: "translate-x-0 translate-y-0 rotate-0 scale-100 opacity-100",
    explodedClass: "translate-x-10 translate-y-8 -rotate-6 scale-90 opacity-60",
    delayMs: 580,
  },
];

export function AnimatedHeroShowcase() {
  const [assembled, setAssembled] = useState(false);
  const [activeLabel, setActiveLabel] = useState<string>("Industrial & Audio Gear");

  useEffect(() => {
    const timer = setTimeout(() => setAssembled(true), 120);
    return () => clearTimeout(timer);
  }, []);

  function replayAssembly() {
    setAssembled(false);
    setTimeout(() => setAssembled(true), 420);
  }

  const getPart = (id: string) => PARTS.find((p) => p.id === id)!;

  return (
    <div className="relative w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {/* Studio angled background matching clean industrial catalog aesthetic */}
      <div className="relative h-[300px] w-full overflow-hidden bg-gradient-to-br from-white via-slate-50 to-slate-100 sm:h-[340px]">
        <div
          aria-hidden="true"
          className="absolute inset-y-0 left-[12%] right-[18%] -skew-x-12 bg-slate-100/80"
        />
        <div
          aria-hidden="true"
          className="absolute inset-y-0 right-0 w-[26%] -skew-x-12 bg-blue-50/70"
        />

        {/* Top status & replay pill */}
        <div className="absolute left-4 right-4 top-3 z-20 flex items-center justify-between">
          <span className="rounded-full border border-slate-200 bg-white/90 px-3 py-1 text-[11px] font-medium text-slate-700 backdrop-blur">
            {activeLabel}
          </span>
          <button
            type="button"
            onClick={replayAssembly}
            className="rounded-full border border-blue-200 bg-white/95 px-3 py-1 text-[11px] font-semibold text-blue-700 shadow-sm transition hover:bg-blue-50"
          >
            ↻ Reassemble Parts
          </button>
        </div>

        {/* Composition stage */}
        <div className="relative mx-auto h-full max-w-[540px]">
          {/* 1. Digital Clamp Meter (back-left) */}
          <Link
            href={getPart("meter").href}
            onMouseEnter={() => setActiveLabel(getPart("meter").label)}
            style={{ transitionDelay: `${getPart("meter").delayMs}ms` }}
            className={`absolute left-[14%] top-[16%] z-10 w-[108px] transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1.5 sm:w-[120px] ${
              assembled ? getPart("meter").assembledClass : getPart("meter").explodedClass
            }`}
          >
            <svg viewBox="0 0 120 160" className="w-full drop-shadow-md" aria-label="Digital Clamp Meter">
              <path d="M40 42 C32 14, 52 8, 58 26 L58 46" fill="none" stroke="#1e293b" strokeWidth="9" strokeLinecap="round" />
              <path d="M80 42 C88 14, 68 8, 62 26 L62 46" fill="none" stroke="#1e293b" strokeWidth="9" strokeLinecap="round" />
              <rect x="28" y="44" width="64" height="106" rx="12" fill="#f59e0b" stroke="#b45309" strokeWidth="2" />
              <rect x="35" y="52" width="50" height="30" rx="4" fill="#0f172a" />
              <text x="60" y="71" textAnchor="middle" fill="#38bdf8" fontSize="11" fontWeight="bold" fontFamily="monospace">
                230.4V
              </text>
              <circle cx="60" cy="108" r="16" fill="#1e293b" />
              <line x1="60" y1="108" x2="70" y2="98" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
              <circle cx="46" cy="136" r="4" fill="#dc2626" />
              <circle cx="74" cy="136" r="4" fill="#0f172a" />
            </svg>
          </Link>

          {/* 2. IP66 Weatherproof Control Enclosure (center-back) */}
          <Link
            href={getPart("enclosure").href}
            onMouseEnter={() => setActiveLabel(getPart("enclosure").label)}
            style={{ transitionDelay: `${getPart("enclosure").delayMs}ms` }}
            className={`absolute left-[36%] top-[18%] z-10 w-[132px] transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1.5 sm:w-[148px] ${
              assembled ? getPart("enclosure").assembledClass : getPart("enclosure").explodedClass
            }`}
          >
            <svg viewBox="0 0 150 165" className="w-full drop-shadow-lg" aria-label="IP66 Control Enclosure">
              <rect x="34" y="8" width="22" height="14" rx="3" fill="#94a3b8" />
              <rect x="94" y="8" width="22" height="14" rx="3" fill="#94a3b8" />
              <rect x="14" y="20" width="122" height="132" rx="12" fill="#cbd5e1" stroke="#64748b" strokeWidth="2" />
              <rect x="24" y="30" width="102" height="112" rx="8" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1.5" />
              <circle cx="34" cy="40" r="4" fill="#1d4ed8" />
              <circle cx="116" cy="40" r="4" fill="#1d4ed8" />
              <circle cx="34" cy="132" r="4" fill="#1d4ed8" />
              <circle cx="116" cy="132" r="4" fill="#1d4ed8" />
              <rect x="48" y="66" width="54" height="36" rx="4" fill="#f8fafc" stroke="#cbd5e1" />
              <circle cx="75" cy="84" r="9" fill="#0f172a" />
              <circle cx="75" cy="84" r="4" fill="#22c55e" />
            </svg>
          </Link>

          {/* 3. OFC Shielded Copper & Audio Cable + XLR (back-right) */}
          <Link
            href={getPart("cable").href}
            onMouseEnter={() => setActiveLabel(getPart("cable").label)}
            style={{ transitionDelay: `${getPart("cable").delayMs}ms` }}
            className={`absolute right-[10%] top-[14%] z-10 w-[124px] transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1.5 sm:w-[138px] ${
              assembled ? getPart("cable").assembledClass : getPart("cable").explodedClass
            }`}
          >
            <svg viewBox="0 0 140 145" className="w-full drop-shadow-md" aria-label="OFC Shielded Cable">
              <ellipse cx="72" cy="96" rx="48" ry="30" fill="none" stroke="#0f172a" strokeWidth="12" />
              <ellipse cx="72" cy="96" rx="34" ry="20" fill="none" stroke="#0284c7" strokeWidth="6" />
              <path d="M36 74 L74 26 L90 36 L52 84 Z" fill="#1e293b" />
              <path d="M74 26 L88 12 L102 22 L90 36 Z" fill="#d97706" />
              <path d="M88 12 L96 4 L106 12 L102 22 Z" fill="#f59e0b" />
              <rect x="24" y="66" width="26" height="44" rx="5" fill="#475569" stroke="#1e293b" strokeWidth="2" />
              <circle cx="37" cy="80" r="3" fill="#e2e8f0" />
              <circle cx="37" cy="96" r="3" fill="#e2e8f0" />
            </svg>
          </Link>

          {/* 4. DIN-Rail Surge Protector Module (front-left) */}
          <Link
            href={getPart("spd").href}
            onMouseEnter={() => setActiveLabel(getPart("spd").label)}
            style={{ transitionDelay: `${getPart("spd").delayMs}ms` }}
            className={`absolute bottom-[10%] left-[8%] z-20 w-[112px] transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1.5 sm:w-[126px] ${
              assembled ? getPart("spd").assembledClass : getPart("spd").explodedClass
            }`}
          >
            <svg viewBox="0 0 130 140" className="w-full drop-shadow-xl" aria-label="Surge Protector Module">
              <rect x="14" y="16" width="46" height="114" rx="6" fill="#f8fafc" stroke="#64748b" strokeWidth="2" />
              <rect x="64" y="16" width="46" height="114" rx="6" fill="#f8fafc" stroke="#64748b" strokeWidth="2" />
              <rect x="22" y="28" width="30" height="14" rx="2" fill="#10b981" />
              <rect x="72" y="28" width="30" height="14" rx="2" fill="#10b981" />
              <rect x="20" y="54" width="34" height="36" rx="4" fill="#e2e8f0" stroke="#94a3b8" />
              <rect x="70" y="54" width="34" height="36" rx="4" fill="#e2e8f0" stroke="#94a3b8" />
              <circle cx="37" cy="112" r="6" fill="#334155" />
              <circle cx="87" cy="112" r="6" fill="#334155" />
            </svg>
          </Link>

          {/* 5. Heavy-Duty Industrial CEE Plug (front-center) */}
          <Link
            href={getPart("plug").href}
            onMouseEnter={() => setActiveLabel(getPart("plug").label)}
            style={{ transitionDelay: `${getPart("plug").delayMs}ms` }}
            className={`absolute bottom-[8%] left-[38%] z-30 w-[110px] transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1.5 sm:w-[120px] ${
              assembled ? getPart("plug").assembledClass : getPart("plug").explodedClass
            }`}
          >
            <svg viewBox="0 0 130 96" className="w-full drop-shadow-xl" aria-label="CEE Industrial Plug">
              <rect x="8" y="30" width="22" height="8" rx="3" fill="#94a3b8" />
              <rect x="8" y="52" width="22" height="8" rx="3" fill="#94a3b8" />
              <rect x="26" y="20" width="48" height="50" rx="10" fill="#2563eb" stroke="#1e40af" strokeWidth="2" />
              <rect x="72" y="28" width="44" height="34" rx="8" fill="#f1f5f9" stroke="#64748b" strokeWidth="2" />
              <circle cx="50" cy="45" r="9" fill="#1e3a8a" />
            </svg>
          </Link>

          {/* 6. Smart Dimmer & Modular Switch Plate (front-right) */}
          <Link
            href={getPart("dimmer").href}
            onMouseEnter={() => setActiveLabel(getPart("dimmer").label)}
            style={{ transitionDelay: `${getPart("dimmer").delayMs}ms` }}
            className={`absolute bottom-[10%] right-[10%] z-20 w-[104px] transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1.5 sm:w-[114px] ${
              assembled ? getPart("dimmer").assembledClass : getPart("dimmer").explodedClass
            }`}
          >
            <svg viewBox="0 0 115 115" className="w-full drop-shadow-xl" aria-label="Smart Dimmer Switch">
              <rect x="10" y="10" width="95" height="95" rx="14" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2.5" />
              <rect x="22" y="22" width="71" height="71" rx="8" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="1.5" />
              <circle cx="57" cy="57" r="21" fill="#0f172a" />
              <circle cx="57" cy="57" r="15" fill="none" stroke="#38bdf8" strokeWidth="2.5" strokeDasharray="65 20" />
              <circle cx="57" cy="57" r="5" fill="#38bdf8" />
            </svg>
          </Link>
        </div>
      </div>

      {/* Deep navy-blue bottom accent bar */}
      <div className="h-3 w-full bg-blue-900" />
    </div>
  );
}
