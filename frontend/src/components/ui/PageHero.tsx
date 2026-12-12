import Link from "next/link";
import type { ReactNode } from "react";
import { Container } from "@/components/Container";

export interface Crumb {
  label: string;
  href?: string;
}

interface PageHeroProps {
  title: string;
  eyebrow?: string;
  description?: string | null;
  crumbs?: Crumb[];
  /** Rendered instead of `crumbs` when a page supplies its own breadcrumb nav. */
  breadcrumb?: ReactNode;
  actions?: ReactNode;
}

/** Compact dark-teal page header shared by all inner storefront pages. */
export function PageHero({
  title,
  eyebrow,
  description,
  crumbs,
  breadcrumb,
  actions,
}: PageHeroProps) {
  return (
    <section className="relative overflow-hidden bg-brand-hero text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-16 h-72 w-72 rounded-full bg-cyan-400/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-teal-300/50 to-transparent"
      />
      <Container className="relative max-w-7xl py-7 sm:py-9">
        {breadcrumb}
        {!breadcrumb && crumbs && (
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-2 text-xs text-teal-100/80"
          >
            <Link href="/" className="hover:text-white">
              Home
            </Link>
            {crumbs.map((crumb) => (
              <span key={crumb.label} className="flex items-center gap-2">
                <span aria-hidden="true">/</span>
                {crumb.href ? (
                  <Link href={crumb.href} className="hover:text-white">
                    {crumb.label}
                  </Link>
                ) : (
                  <span aria-current="page" className="text-white">
                    {crumb.label}
                  </span>
                )}
              </span>
            ))}
          </nav>
        )}
        <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            {eyebrow && (
              <p className="text-[11px] font-bold uppercase tracking-widest text-brand-mint">
                {eyebrow}
              </p>
            )}
            <h1 className="mt-1 break-words text-2xl font-extrabold tracking-tight sm:text-3xl">
              {title}
            </h1>
            {description && (
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-200">
                {description}
              </p>
            )}
          </div>
          {actions}
        </div>
      </Container>
    </section>
  );
}
