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

/** Plain page heading (breadcrumb, title, description) shared by inner storefront pages. */
export function PageHero({
  title,
  eyebrow,
  description,
  crumbs,
  breadcrumb,
  actions,
}: PageHeroProps) {
  return (
    <Container className="max-w-7xl pt-5 sm:pt-6">
      {breadcrumb}
      {!breadcrumb && crumbs && (
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-xs text-slate-500"
        >
          <Link href="/" className="hover:text-teal-700">
            Home
          </Link>
          {crumbs.map((crumb) => (
            <span key={crumb.label} className="flex items-center gap-2">
              <span aria-hidden="true">/</span>
              {crumb.href ? (
                <Link href={crumb.href} className="hover:text-teal-700">
                  {crumb.label}
                </Link>
              ) : (
                <span aria-current="page" className="font-medium text-slate-800">
                  {crumb.label}
                </span>
              )}
            </span>
          ))}
        </nav>
      )}
      <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          {eyebrow && (
            <p className="text-[11px] font-bold uppercase tracking-widest text-teal-700">
              {eyebrow}
            </p>
          )}
          <h1 className="mt-0.5 break-words text-2xl font-extrabold tracking-tight text-brand-deep sm:text-3xl">
            {title}
          </h1>
          {description && (
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-600">
              {description}
            </p>
          )}
        </div>
        {actions}
      </div>
    </Container>
  );
}
