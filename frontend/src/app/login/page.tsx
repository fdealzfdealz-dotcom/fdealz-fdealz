"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { useAuth } from "@/hooks";
import { ApiClientError, authService, cartService } from "@/services";

/** Where to go after sign-in: the ?redirect= path, if it stays on this site. */
function getPostLoginPath(): string {
  const target = new URLSearchParams(window.location.search).get("redirect");
  if (!target) return "/dashboard";
  try {
    const url = new URL(target, window.location.origin);
    return url.origin === window.location.origin
      ? `${url.pathname}${url.search}`
      : "/dashboard";
  } catch {
    return "/dashboard";
  }
}

export default function LoginPage() {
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
      const res = await authService.login({ email, password });
      if (res.data?.user) {
        setUser(res.data.user);
      }
      await cartService.mergeAfterLogin().catch(() => null);
      router.push(getPostLoginPath());
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Login failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col lg:h-screen lg:overflow-hidden">
      <SiteHeader />
      <main className="relative flex flex-1 w-full flex-col justify-between overflow-x-hidden bg-gradient-to-br from-slate-50 via-teal-50/50 to-emerald-50/40 px-6 py-3 sm:px-10 lg:overflow-hidden lg:px-14 lg:py-4">
        {/* Subtle bottom-left curved brand accent & soft radial glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-96 -rotate-12 rounded-[60px] bg-gradient-to-tr from-teal-700/85 via-teal-600/75 to-teal-400/30"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-1/4 top-0 h-96 w-96 rounded-full bg-teal-200/35 blur-3xl"
        />

        <div className="relative z-10 mx-auto grid w-full max-w-7xl flex-1 items-center gap-6 lg:grid-cols-12 lg:gap-10">
          {/* Left: Headline & Customer Perks Visual */}
          <div className="flex flex-col items-start lg:col-span-6">
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Welcome Back
            </h1>
            <p className="mt-2 max-w-lg text-sm text-slate-600">
              Track your orders, download GST invoices, and shop genuine
              electrical &amp; audio gear faster.
            </p>

            {/* Clean Customer Account Highlights Card */}
            <div className="mt-5 w-full max-w-xl rounded-2xl border border-slate-200/80 bg-white/85 p-4 shadow-[0_20px_50px_-15px_rgba(15,23,42,0.12)] backdrop-blur-sm">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-teal-100 bg-teal-50/60 p-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 text-white">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      className="h-4 w-4"
                    >
                      <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2" />
                      <path d="M15 18H9" />
                      <path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14" />
                      <circle cx="17" cy="18" r="2" />
                      <circle cx="7" cy="18" r="2" />
                    </svg>
                  </div>
                  <p className="mt-3 text-xs font-bold text-slate-900">
                    Live Tracking
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-600">
                    Real-time Shiprocket updates
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      className="h-4 w-4"
                    >
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                      <path d="M14 2v6h6" />
                      <path d="M16 13H8" />
                      <path d="M16 17H8" />
                    </svg>
                  </div>
                  <p className="mt-3 text-xs font-bold text-slate-900">
                    GST Invoices
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-600">
                    Instant tax invoice download
                  </p>
                </div>

                <div className="rounded-2xl border border-teal-100 bg-teal-50/60 p-4">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 text-white">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      className="h-4 w-4"
                    >
                      <path d="M20.42 4.58a5.4 5.4 0 0 0-7.65 0l-.77.78-.77-.78a5.4 5.4 0 0 0-7.65 0C1.46 6.7 1.33 10.28 4 13l8 8 8-8c2.67-2.72 2.54-6.3.42-8.42Z" />
                    </svg>
                  </div>
                  <p className="mt-3 text-xs font-bold text-slate-900">
                    Saved Cart
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-600">
                    Sync wishlist &amp; addresses
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Floating White Customer Sign-In Card */}
          <div className="flex justify-center lg:col-span-6 lg:justify-end">
            <div className="w-full max-w-md rounded-3xl border border-slate-200/80 bg-white p-6 shadow-[0_24px_60px_-15px_rgba(15,23,42,0.14)] sm:p-7">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-600 to-teal-800 text-white shadow-lg shadow-teal-700/25">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-6 w-6"
                  aria-hidden="true"
                >
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              </div>

              <div className="mt-3 text-center">
                <h2 className="text-xl font-extrabold tracking-tight text-slate-900">
                  Customer Sign In
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Sign in to access your FDealz account
                </p>
              </div>

              {error && (
                <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-700">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-4 space-y-3">
                {/* Email Input */}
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
                    className="w-full rounded-xl border border-slate-300 bg-slate-50/70 py-2 pl-10 pr-4 text-xs text-slate-900 placeholder:text-slate-400 transition focus:border-teal-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-100"
                  />
                </div>

                {/* Password Input with Eye Toggle */}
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
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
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
                  className="flex w-full items-center justify-center rounded-xl bg-gradient-to-r from-teal-700 to-teal-800 px-5 py-2.5 text-xs font-semibold text-white shadow-md shadow-teal-800/20 transition hover:from-teal-800 hover:to-slate-900 disabled:opacity-50"
                >
                  {submitting ? "Signing in..." : "Sign In"}
                </button>
              </form>

              <div className="my-3.5 flex items-center gap-3 text-xs text-slate-400">
                <div className="h-px flex-1 bg-slate-200" />
                <span>New to FDealz?</span>
                <div className="h-px flex-1 bg-slate-200" />
              </div>

              <Link
                href="/register"
                className="flex w-full items-center justify-center rounded-xl border border-teal-200 bg-teal-50/70 px-4 py-2 text-xs font-semibold text-teal-800 transition hover:bg-teal-100"
              >
                Create Customer Account →
              </Link>
            </div>
          </div>
        </div>

        <p className="relative z-10 mt-2 text-center text-xs text-slate-500">
          © {new Date().getFullYear()} FDealz. All rights reserved.
        </p>
      </main>
    </div>
  );
}
