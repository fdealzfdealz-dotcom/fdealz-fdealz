"use client";

import Link from "next/link";
import { useEffect, useState, type MouseEvent } from "react";

interface ElectricalItem3D {
  id: string;
  label: string;
  src: string;
  href: string;
  positionClass: string;
  assembledTransform: string;
  explodedTransform: string;
  delayMs: number;
}

const ITEMS_3D: ElectricalItem3D[] = [
  {
    id: "cables",
    label: "Electric Cables & Copper Coils",
    src: "/images/hero/cables-coils.webp",
    href: "/products?search=cable",
    positionClass: "left-[22%] top-[10%] z-10 w-[56%] sm:w-[54%]",
    assembledTransform: "translate3d(0px, 0px, 10px) rotateX(0deg) rotateY(0deg) rotateZ(0deg) scale(1)",
    explodedTransform: "translate3d(40px, -130px, -200px) rotateX(24deg) rotateY(-22deg) rotateZ(14deg) scale(0.62)",
    delayMs: 60,
  },
  {
    id: "mcb",
    label: "MCBs & Circuit Breakers",
    src: "/images/hero/mcb-breakers.webp",
    href: "/products?search=mcb",
    positionClass: "left-[12%] top-[16%] z-20 w-[34%] sm:w-[32%]",
    assembledTransform: "translate3d(0px, 0px, 35px) rotateX(0deg) rotateY(0deg) rotateZ(-5deg) scale(1)",
    explodedTransform: "translate3d(-150px, -100px, -120px) rotateX(-20deg) rotateY(32deg) rotateZ(-22deg) scale(0.6)",
    delayMs: 160,
  },
  {
    id: "lighting",
    label: "LED Bulbs & Tube Lights",
    src: "/images/hero/led-lighting.webp",
    href: "/products?search=led",
    positionClass: "right-[13%] top-[8%] z-20 w-[37%] sm:w-[35%]",
    assembledTransform: "translate3d(0px, 0px, 40px) rotateX(0deg) rotateY(0deg) rotateZ(4deg) scale(1)",
    explodedTransform: "translate3d(150px, -110px, -130px) rotateX(18deg) rotateY(-34deg) rotateZ(20deg) scale(0.6)",
    delayMs: 260,
  },
  {
    id: "tools",
    label: "Pliers, Testers & Screwdrivers",
    src: "/images/hero/electrical-tools.webp",
    href: "/products?search=tools",
    positionClass: "bottom-[8%] left-[14%] z-30 w-[36%] sm:w-[34%]",
    assembledTransform: "translate3d(0px, 0px, 60px) rotateX(0deg) rotateY(0deg) rotateZ(-3deg) scale(1)",
    explodedTransform: "translate3d(-155px, 115px, 120px) rotateX(-24deg) rotateY(28deg) rotateZ(-24deg) scale(0.62)",
    delayMs: 360,
  },
  {
    id: "extension",
    label: "Surge Extension Boards",
    src: "/images/hero/extension-board.webp",
    href: "/products?search=extension",
    positionClass: "bottom-[4%] left-[29%] z-30 w-[42%] sm:w-[40%]",
    assembledTransform: "translate3d(0px, 0px, 75px) rotateX(0deg) rotateY(0deg) rotateZ(0deg) scale(1)",
    explodedTransform: "translate3d(0px, 145px, 180px) rotateX(30deg) rotateY(0deg) rotateZ(8deg) scale(0.62)",
    delayMs: 460,
  },
  {
    id: "sockets",
    label: "Switches, Sockets & Plugs",
    src: "/images/hero/switches-sockets.webp",
    href: "/products?search=socket",
    positionClass: "bottom-[8%] right-[13%] z-40 w-[35%] sm:w-[33%]",
    assembledTransform: "translate3d(0px, 0px, 85px) rotateX(0deg) rotateY(0deg) rotateZ(2deg) scale(1)",
    explodedTransform: "translate3d(155px, 115px, 120px) rotateX(-20deg) rotateY(-30deg) rotateZ(22deg) scale(0.62)",
    delayMs: 560,
  },
  {
    id: "multimeter",
    label: "Digital Clamp Meters & Testers",
    src: "/images/hero/multimeter.webp",
    href: "/products?search=multimeter",
    positionClass: "left-[37%] top-[4%] z-30 w-[25%] sm:w-[23%]",
    assembledTransform: "translate3d(0px, 0px, 70px) rotateX(0deg) rotateY(0deg) rotateZ(-4deg) scale(1)",
    explodedTransform: "translate3d(10px, -145px, 130px) rotateX(26deg) rotateY(14deg) rotateZ(-18deg) scale(0.6)",
    delayMs: 640,
  },
  {
    id: "audio-connectors",
    label: "24K Gold Banana Audio Connectors",
    src: "/images/hero/audio-connectors.webp",
    href: "/products?search=banana",
    positionClass: "bottom-[4%] left-[4%] z-40 w-[25%] sm:w-[23%]",
    assembledTransform: "translate3d(0px, 0px, 95px) rotateX(0deg) rotateY(0deg) rotateZ(-6deg) scale(1)",
    explodedTransform: "translate3d(-175px, 70px, 160px) rotateX(-22deg) rotateY(28deg) rotateZ(-26deg) scale(0.62)",
    delayMs: 720,
  },
];

export function AnimatedHeroShowcase() {
  const [assembled, setAssembled] = useState(false);
  const [activeLabel, setActiveLabel] = useState<string>("Complete Electrical Ecosystem");
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  useEffect(() => {
    const timer = setTimeout(() => setAssembled(true), 160);
    return () => clearTimeout(timer);
  }, []);

  function replayAssembly() {
    setAssembled(false);
    setTimeout(() => setAssembled(true), 460);
  }

  function handleMouseMove(e: MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-y * 8).toFixed(2)),
      ry: Number((x * 10).toFixed(2)),
    });
  }

  function handleMouseLeave() {
    setTilt({ rx: 0, ry: 0 });
  }

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative w-full select-none"
      style={{ perspective: "1200px" }}
    >
      <div className="relative h-[210px] w-full overflow-visible sm:h-[320px]">
        {/* Top label & 3D replay control */}
        <div className="mb-2 flex items-center justify-between gap-2 sm:absolute sm:left-2 sm:right-2 sm:top-0 sm:z-40 sm:mb-0">
          <span className="rounded-full border border-white/60 bg-white/95 px-3.5 py-1 text-[11px] font-semibold text-slate-800 shadow-lg backdrop-blur">
            {activeLabel}
          </span>
          <button
            type="button"
            onClick={replayAssembly}
            className="rounded-full border border-white/60 bg-white/95 px-3.5 py-1 text-[11px] font-semibold text-slate-800 shadow-lg transition hover:bg-teal-50 hover:text-teal-800"
          >
            ↻ Reassemble 3D
          </button>
        </div>

        {/* Luminous Cyan Halo Ring */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[44%] z-0 h-[230px] w-[230px] -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-[#5efce0] shadow-[0_0_24px_rgba(94,252,224,0.9),0_0_65px_rgba(69,232,199,0.7),inset_0_0_36px_rgba(69,232,199,0.35)] sm:h-[300px] sm:w-[300px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-64 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-teal-400/20 blur-3xl"
        />

        {/* Glowing Marble/Glass Podium Disc */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-1 left-1/2 h-10 w-[86%] max-w-[500px] -translate-x-1/2 rounded-[100%] border border-teal-200/50 bg-gradient-to-b from-slate-100/90 via-slate-300/80 to-slate-700/90 shadow-[0_10px_35px_rgba(251,191,36,0.35),0_4px_20px_rgba(69,232,199,0.35)] sm:h-12"
        />

        {/* 3D Assembly Stage */}
        <div
          className="relative mx-auto h-full max-w-[640px] transition-transform duration-300 ease-out"
          style={{
            transformStyle: "preserve-3d",
            transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          }}
        >
          {ITEMS_3D.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              onMouseEnter={() => setActiveLabel(item.label)}
              style={{
                transitionDelay: `${item.delayMs}ms`,
                transform: assembled ? item.assembledTransform : item.explodedTransform,
                opacity: assembled ? 1 : 0,
              }}
              className={`group absolute ${item.positionClass} transition-all duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] hover:z-40`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.src}
                alt={item.label}
                style={
                  assembled
                    ? {
                        animationDuration: `${4.2 + (ITEMS_3D.indexOf(item) % 3) * 0.7}s`,
                        animationDelay: `${ITEMS_3D.indexOf(item) * 0.35}s`,
                      }
                    : undefined
                }
                className={`aspect-square w-full object-contain drop-shadow-[0_16px_20px_rgba(15,23,42,0.22)] transition-transform duration-300 group-hover:-translate-y-2 group-hover:scale-110 ${
                  assembled ? "animate-float-3d" : ""
                }`}
              />
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
