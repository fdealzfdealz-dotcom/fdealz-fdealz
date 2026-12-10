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
    <main className="grid min-h-screen w-full bg-white lg:grid-cols-12">
      {/* Left: Full-Height Clean Admin Sign-In Column */}
      <div className="flex flex-col justify-between px-6 py-8 sm:px-12 lg:col-span-5 lg:px-14 lg:py-10">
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

        <div className="mx-auto my-auto w-full max-w-md py-10">
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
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

        <div className="flex items-center justify-between border-t border-slate-100 pt-5 text-xs text-slate-500">
          <Link
            href="/"
            className="font-semibold text-teal-700 transition hover:text-teal-900"
          >
            ← Back to Storefront
          </Link>
          <span>Protected Role-Based Access</span>
        </div>
      </div>

      {/* Right: Full-Bleed Architectural Smart-Grid & Control Visual (Zero Repeated Images) */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950 p-12 text-white lg:col-span-7 lg:flex">
        {/* Subtle technical dot grid & radial teal glows */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, rgba(45, 212, 191, 0.45) 1px, transparent 0)",
            backgroundSize: "28px 28px",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-teal-500/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-12 h-80 w-80 rounded-full bg-emerald-500/15 blur-3xl"
        />

        <div className="relative z-10 max-w-xl">
          <span className="inline-block rounded-full border border-teal-400/30 bg-teal-500/10 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-teal-300">
            Factory Deals Operations
          </span>
          <h2 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-white">
            Precision Electrical &amp; Audio Commerce Control
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
            Centralized command center for catalog variants, category hierarchy, live inventory, Razorpay settlements, and Shiprocket fulfillment.
          </p>
        </div>

        {/* Dedicated Bespoke Smart Circuit & Control Board Artwork */}
        <div className="relative z-10 my-6 flex items-center justify-center">
          <div className="w-full max-w-xl rounded-2xl border border-teal-400/20 bg-slate-900/75 p-6 shadow-2xl backdrop-blur-md">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-teal-400" />
                <span className="text-xs font-semibold tracking-wide text-slate-200">
                  FDEALZ CONTROL BUS · LIVE
                </span>
              </div>
              <span className="rounded-full bg-teal-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-teal-300">
                v2.0 Storefront
              </span>
            </div>

            {/* Clean Architectural Circuit SVG Diagram */}
            <svg
              viewBox="0 0 540 200"
              className="my-5 h-auto w-full"
              fill="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="admin-bus" x1="0" y1="0" x2="540" y2="0" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#0f766e" />
                  <stop offset="50%" stopColor="#2dd4bf" />
                  <stop offset="100%" stopColor="#0f766e" />
                </linearGradient>
              </defs>

              {/* Main circuit buses */}
              <path d="M24 100 H170 L205 55 H335 L370 100 H516" stroke="#1e293b" strokeWidth="6" strokeLinecap="round" />
              <path d="M24 100 H170 L205 55 H335 L370 100 H516" stroke="url(#admin-bus)" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M85 100 L125 150 H415 L455 100" stroke="#134e4a" strokeWidth="2" strokeDasharray="6 6" />

              {/* Central Power Core */}
              <rect x="220" y="70" width="100" height="60" rx="14" fill="#0f172a" stroke="#14b8a6" strokeWidth="2" />
              <rect x="234" y="84" width="72" height="32" rx="8" fill="#115e59" fillOpacity="0.45" />
              <path d="M274 89 L262 102 H271 L268 112 L280 99 H271 Z" fill="#2dd4bf" />

              {/* Terminal Nodes */}
              <circle cx="85" cy="100" r="8" fill="#0f172a" stroke="#2dd4bf" strokeWidth="2.5" />
              <circle cx="205" cy="55" r="7" fill="#0f172a" stroke="#f59e0b" strokeWidth="2.5" />
              <circle cx="335" cy="55" r="7" fill="#0f172a" stroke="#f59e0b" strokeWidth="2.5" />
              <circle cx="455" cy="100" r="8" fill="#0f172a" stroke="#2dd4bf" strokeWidth="2.5" />
              <circle cx="170" cy="150" r="6" fill="#14b8a6" />
              <circle cx="370" cy="150" r="6" fill="#14b8a6" />
            </svg>

            <div className="grid grid-cols-3 gap-3 text-xs">
              <div className="rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5">
                <p className="font-bold text-teal-300">Catalog</p>
                <p className="mt-0.5 text-[11px] text-slate-300">Variants &amp; Specs</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5">
                <p className="font-bold text-teal-300">Payments</p>
                <p className="mt-0.5 text-[11px] text-slate-300">Razorpay &amp; GST</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5">
                <p className="font-bold text-teal-300">Shipping</p>
                <p className="mt-0.5 text-[11px] text-slate-300">Shiprocket Sync</p>
              </div>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-400">
          FDealz Enterprise Storefront · GST-Ready Electrical &amp; Audio Hardware
        </p>
      </div>
    </main>
  );
}
