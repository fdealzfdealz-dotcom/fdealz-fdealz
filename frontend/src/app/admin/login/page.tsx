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
    <main className="relative flex min-h-screen w-full flex-col justify-between overflow-x-hidden bg-gradient-to-br from-slate-50 via-teal-50/50 to-emerald-50/40 px-6 py-4 sm:px-10 lg:h-screen lg:overflow-hidden lg:px-14 lg:py-5">
      {/* Subtle bottom-left curved brand accent & soft radial glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-96 -rotate-12 rounded-[60px] bg-gradient-to-tr from-teal-700/85 via-teal-600/75 to-teal-400/30"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-1/4 top-0 h-96 w-96 rounded-full bg-teal-200/35 blur-3xl"
      />

      <div className="relative z-10 mx-auto grid w-full max-w-7xl flex-1 items-center gap-6 lg:grid-cols-12 lg:gap-10">
        {/* Left: Brand Logo, Admin Panel Heading & Bespoke Analytics Laptop Visual */}
        <div className="flex flex-col items-start lg:col-span-6">
          <Link href="/" className="inline-flex items-center transition hover:opacity-90">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/fdealz-logo.png"
              alt="FDealz"
              className="h-9 w-auto object-contain"
            />
          </Link>

          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Admin Panel
          </h1>
          <p className="mt-1.5 max-w-lg text-sm text-slate-600">
            Manage products, orders and more with ease.
          </p>

          {/* Clean Bespoke Admin Dashboard Laptop Illustration (Teal + Charcoal) */}
          <div className="relative mt-5 w-full max-w-lg">
            {/* Soft dot grid */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-4 right-12 grid grid-cols-5 gap-1.5 opacity-35"
            >
              {Array.from({ length: 15 }).map((_, i) => (
                <span key={i} className="h-1.5 w-1.5 rounded-full bg-teal-600" />
              ))}
            </div>

            {/* Laptop Screen */}
            <div className="relative overflow-hidden rounded-2xl border-4 border-slate-800 bg-white shadow-[0_24px_50px_-12px_rgba(15,23,42,0.22)]">
              <div className="flex">
                {/* Mini Teal/Slate Sidebar */}
                <div className="flex w-12 flex-col items-center gap-3 bg-gradient-to-b from-teal-700 to-slate-900 py-4 text-white/80">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/20 text-xs font-bold text-white">
                    ⌂
                  </span>
                  <span className="h-2 w-5 rounded bg-white/30" />
                  <span className="h-2 w-5 rounded bg-white/20" />
                  <span className="h-2 w-5 rounded bg-white/20" />
                </div>

                {/* Mini Dashboard Content */}
                <div className="flex-1 bg-slate-50/70 p-4">
                  {/* Growth Bar + Line Chart */}
                  <div className="rounded-xl border border-slate-200/80 bg-white p-3 shadow-xs">
                    <svg viewBox="0 0 300 90" className="h-20 w-full" fill="none" aria-hidden="true">
                      <rect x="20" y="58" width="22" height="24" rx="4" fill="#ccfbf1" />
                      <rect x="58" y="48" width="22" height="34" rx="4" fill="#99f6e4" />
                      <rect x="96" y="54" width="22" height="28" rx="4" fill="#5eead4" />
                      <rect x="134" y="38" width="22" height="44" rx="4" fill="#2dd4bf" />
                      <rect x="172" y="28" width="22" height="54" rx="4" fill="#14b8a6" />
                      <rect x="210" y="20" width="22" height="62" rx="4" fill="#0d9488" />
                      <rect x="248" y="12" width="22" height="70" rx="4" fill="#0f766e" />
                      <path
                        d="M30 52 L68 42 L106 46 L144 30 L182 22 L220 14 L258 8"
                        stroke="#0f172a"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>

                  {/* 3 Mini Metric Tiles */}
                  <div className="mt-3 grid grid-cols-3 gap-2.5 text-center">
                    <div className="rounded-xl border border-slate-200/80 bg-white p-2.5 shadow-xs">
                      <p className="text-sm font-extrabold text-slate-900">1.2k</p>
                      <p className="text-[10px] font-medium text-slate-500">Orders</p>
                    </div>
                    <div className="rounded-xl border border-slate-200/80 bg-white p-2.5 shadow-xs">
                      <p className="text-sm font-extrabold text-teal-700">Live</p>
                      <p className="text-[10px] font-medium text-slate-500">Products</p>
                    </div>
                    <div className="rounded-xl border border-slate-200/80 bg-white p-2.5 shadow-xs">
                      <p className="text-sm font-extrabold text-slate-900">GST</p>
                      <p className="text-[10px] font-medium text-slate-500">Ready</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Laptop Base */}
            <div className="mx-auto h-3 w-[104%] -translate-x-[2%] rounded-b-xl bg-gradient-to-b from-slate-300 to-slate-400 shadow-md" />
          </div>
        </div>

        {/* Right: Floating White Admin Login Card */}
        <div className="flex justify-center lg:col-span-6 lg:justify-end">
          <div className="w-full max-w-md rounded-3xl border border-slate-200/80 bg-white p-6 shadow-[0_24px_60px_-15px_rgba(15,23,42,0.14)] sm:p-7">
            {/* Shield + Lock Badge */}
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-600 to-teal-800 text-white shadow-lg shadow-teal-700/25">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-8 w-8"
                aria-hidden="true"
              >
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <circle cx="12" cy="10" r="2.2" />
                <path d="M8.8 15.5a3.5 3.5 0 0 1 6.4 0" />
              </svg>
            </div>

            <div className="mt-5 text-center">
              <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
                Admin Login
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Sign in to access your admin dashboard
              </p>
            </div>

            {error && (
              <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {/* Email Input with leading mail icon */}
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    className="h-4 w-4"
                    aria-hidden="true"
                  >
                    <rect width="20" height="16" x="2" y="4" rx="2" />
                    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                  </svg>
                </span>
                <input
                  type="email"
                  required
                  placeholder="Email Address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50/70 py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-teal-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-100"
                />
              </div>

              {/* Password Input with leading lock icon & eye toggle */}
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    className="h-4 w-4"
                    aria-hidden="true"
                  >
                    <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                </span>
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50/70 py-2.5 pl-10 pr-11 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-teal-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-100"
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

              <div className="flex items-center justify-between text-xs">
                <label className="flex items-center gap-2 text-slate-600">
                  <input
                    type="checkbox"
                    defaultChecked
                    className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                  />
                  <span>Remember Me</span>
                </label>
                <Link
                  href="/forgot-password"
                  className="font-semibold text-teal-700 hover:text-teal-900"
                >
                  Forgot Password?
                </Link>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-teal-700 to-teal-800 px-5 py-2.5 text-xs font-semibold text-white shadow-md shadow-teal-800/20 transition hover:from-teal-800 hover:to-slate-900 disabled:opacity-50"
              >
                <span>{submitting ? "Signing in..." : "Login"}</span>
              </button>
            </form>

            <div className="my-3.5 flex items-center gap-3 text-xs text-slate-400">
              <div className="h-px flex-1 bg-slate-200" />
              <span>or</span>
              <div className="h-px flex-1 bg-slate-200" />
            </div>

            <Link
              href="/pages/contact"
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-2 text-xs font-semibold text-slate-700 transition hover:border-teal-300 hover:bg-teal-50/60 hover:text-teal-800"
            >
              <span>Need Help? Contact Support</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Bottom Copyright */}
      <p className="relative z-10 mt-3 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} FDealz. All rights reserved.
      </p>
    </main>
  );
}
