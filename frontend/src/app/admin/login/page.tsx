"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useAuth } from "@/hooks";
import { ApiClientError, authService } from "@/services";

export default function AdminLoginPage() {
  const router = useRouter();
  const { setUser } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await authService.adminLogin({ email, password });
      if (res.data?.user) {
        setUser(res.data.user);
      }
      router.push("/admin");
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Admin login failed"
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-100 via-teal-50/40 to-slate-200 p-4 sm:p-6 lg:p-10">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-[0_24px_60px_-15px_rgba(15,23,42,0.18)] lg:grid-cols-12">
        {/* Left: Clean Admin Sign-In Form */}
        <div className="flex flex-col justify-between p-8 sm:p-10 lg:col-span-6 lg:p-12">
          <div>
            <div className="flex items-center justify-between gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/fdealz-logo.png"
                alt="FDealz"
                className="h-9 w-auto object-contain"
              />
              <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-teal-800">
                <span className="h-1.5 w-1.5 rounded-full bg-teal-600" />
                Admin Console
              </span>
            </div>

            <h1 className="mt-8 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Welcome back
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              Sign in to manage FDealz products, categories, orders, and inventory.
            </p>

            {error && (
              <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-7 space-y-5">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700">
                  Admin Email
                </label>
                <input
                  type="email"
                  required
                  placeholder="fdealzfdealz@gmail.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50/70 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-teal-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700">
                  Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    placeholder="Enter admin password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50/70 px-4 py-2.5 pr-12 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-teal-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-100"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    title={showPassword ? "Hide password" : "Show password"}
                    className="absolute inset-y-0 right-0 flex items-center px-3.5 text-slate-400 transition hover:text-teal-700"
                  >
                    {showPassword ? (
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="h-4 w-4"
                        aria-hidden="true"
                      >
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                        <line x1="1" y1="1" x2="23" y2="23" />
                      </svg>
                    ) : (
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="h-4 w-4"
                        aria-hidden="true"
                      >
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-gradient-to-r from-teal-700 to-teal-900 px-5 py-3 text-sm font-semibold text-white shadow-md transition hover:from-teal-800 hover:to-slate-900 disabled:opacity-50"
              >
                {submitting ? "Signing in..." : "Sign In to Admin Console →"}
              </button>
            </form>
          </div>

          <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-5 text-xs text-slate-500">
            <Link
              href="/"
              className="font-semibold text-teal-700 transition hover:text-teal-900"
            >
              ← Back to Storefront
            </Link>
            <span>Protected Role-Based Access</span>
          </div>
        </div>

        {/* Right: Premium FDealz Electrical Showcase Image Panel */}
        <div className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-slate-900 via-teal-950 to-slate-900 p-10 text-white lg:col-span-6 lg:flex">
          {/* Subtle realistic wire texture & radial teal glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-20"
            style={{ backgroundImage: "url('/images/announcement-wire-bg.jpg')" }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-teal-500/25 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 left-10 h-64 w-64 rounded-full bg-teal-400/20 blur-3xl"
          />

          <div className="relative z-10">
            <span className="inline-block rounded-full border border-teal-400/30 bg-teal-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-teal-300">
              Factory Deals Operations
            </span>
            <h2 className="mt-4 text-2xl font-bold leading-snug tracking-tight text-white">
              Precision Electrical &amp; Audio Commerce Control
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              Real-time catalog management, variant pricing, inventory tracking, and GST-ready order fulfillment.
            </p>
          </div>

          {/* Center Product Showcase Composition */}
          <div className="relative z-10 my-6 flex h-56 items-center justify-center">
            <div
              aria-hidden="true"
              className="absolute h-44 w-44 rounded-full bg-teal-400/20 blur-2xl"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/hero/cables-coils.png"
              alt="Electrical Cables"
              className="absolute left-6 top-3 h-36 w-36 object-contain drop-shadow-[0_14px_22px_rgba(0,0,0,0.45)]"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/hero/mcb-breakers.png"
              alt="MCB Switchgear"
              className="absolute right-8 top-2 h-32 w-32 object-contain drop-shadow-[0_14px_22px_rgba(0,0,0,0.45)]"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/hero/multimeter.png"
              alt="Digital Multimeter"
              className="relative z-10 h-40 w-40 object-contain drop-shadow-[0_18px_28px_rgba(0,0,0,0.55)]"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/hero/audio-connectors.png"
              alt="24K Gold Banana Plugs"
              className="absolute bottom-0 right-10 z-20 h-24 w-24 object-contain drop-shadow-[0_14px_20px_rgba(0,0,0,0.5)]"
            />
          </div>

          {/* Bottom Feature Pills */}
          <div className="relative z-10 grid grid-cols-3 gap-3 border-t border-white/10 pt-5 text-xs">
            <div className="rounded-xl bg-white/5 px-3 py-2.5 backdrop-blur-sm">
              <p className="font-bold text-teal-300">Catalog</p>
              <p className="mt-0.5 text-[11px] text-slate-300">Variants &amp; Specs</p>
            </div>
            <div className="rounded-xl bg-white/5 px-3 py-2.5 backdrop-blur-sm">
              <p className="font-bold text-teal-300">Payments</p>
              <p className="mt-0.5 text-[11px] text-slate-300">Razorpay &amp; GST</p>
            </div>
            <div className="rounded-xl bg-white/5 px-3 py-2.5 backdrop-blur-sm">
              <p className="font-bold text-teal-300">Shipping</p>
              <p className="mt-0.5 text-[11px] text-slate-300">Shiprocket Sync</p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
