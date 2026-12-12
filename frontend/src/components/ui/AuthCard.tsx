import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/brand/Logo";
import { SiteFooter } from "@/components/navigation/SiteFooter";
import { SiteHeader } from "@/components/navigation/SiteHeader";

/** Centred, branded card used by the password recovery pages. */
export function AuthCard({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex flex-1 items-center justify-center bg-gradient-to-br from-slate-50 via-teal-50/60 to-emerald-50/40 px-4 py-14">
        <div className="w-full max-w-md rounded-3xl border border-slate-200/80 bg-white p-7 shadow-[0_24px_60px_-15px_rgba(15,23,42,0.14)] sm:p-8">
          <Logo className="mx-auto h-9" />
          <h1 className="mt-5 text-center text-xl font-extrabold tracking-tight text-slate-900">
            {title}
          </h1>
          <p className="mt-1 text-center text-sm text-slate-600">
            {description}
          </p>
          {children}
          <p className="mt-5 text-center text-xs">
            <Link
              href="/login"
              className="font-semibold text-teal-700 hover:text-teal-900"
            >
              ← Back to Sign In
            </Link>
          </p>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
