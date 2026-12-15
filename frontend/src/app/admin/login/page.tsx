"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Logo } from "@/components/brand/Logo";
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
    <main className="flex min-h-screen w-full flex-col bg-slate-50 lg:h-screen lg:flex-row lg:overflow-hidden">
      {/* Left Side: Full-Bleed Executive Studio Visual + Branding */}
      <div className="relative flex w-full flex-col justify-between overflow-hidden bg-[#041f28] p-6 text-white sm:p-8 lg:w-1/2 lg:p-10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/admin-login-hero.jpg"
          alt="FDealz Admin Studio"
          className="absolute inset-0 h-full w-full object-cover opacity-55"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#031b23]/95 via-[#06333f]/70 to-[#041f28]/80"
        />

        <div className="relative z-10 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center rounded-xl bg-white/95 px-3 py-1.5 shadow-sm transition hover:bg-white"
          >
            <Logo className="h-8" />
          </Link>
          <span className="rounded-full border border-teal-400/30 bg-teal-400/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#45e8c7]">
            Admin Portal
          </span>
        </div>

        <div className="relative z-10 my-8 max-w-lg lg:my-0">
          <p className="text-[11px] font-bold uppercase tracking-widest text-[#45e8c7]">
            FDealz Operations Center
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Manage Products, Orders &amp; Analytics
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-200">
            Control live catalog inventory, multi-variant pricing, Shiprocket dispatches, and GST invoicing from one unified dashboard.
          </p>

          <div className="mt-5 grid grid-cols-3 gap-2.5">
            <div className="rounded-xl border border-white/15 bg-white/10 p-3 backdrop-blur-sm">
              <p className="text-sm font-extrabold text-[#45e8c7]">Live</p>
              <p className="text-[11px] text-slate-200">Catalog &amp; Stock</p>
            </div>
            <div className="rounded-xl border border-white/15 bg-white/10 p-3 backdrop-blur-sm">
              <p className="text-sm font-extrabold text-[#45e8c7]">GST</p>
              <p className="text-[11px] text-slate-200">Invoice Ready</p>
            </div>
            <div className="rounded-xl border border-white/15 bg-white/10 p-3 backdrop-blur-sm">
              <p className="text-sm font-extrabold text-[#45e8c7]">24/7</p>
              <p className="text-[11px] text-slate-200">Order Tracking</p>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-300/80">
          © {new Date().getFullYear()} FDealz. Secure Role-Based Access.
        </p>
      </div>

      {/* Right Side: Full-Width Centered Admin Sign-In */}
      <div className="flex w-full flex-1 items-center justify-center bg-gradient-to-br from-slate-50 via-teal-50/40 to-white px-6 py-8 lg:w-1/2 lg:px-12">
        <div className="w-full max-w-md rounded-3xl border border-slate-200/80 bg-white p-6 shadow-[0_24px_60px_-15px_rgba(15,23,42,0.12)] sm:p-8">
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
    </main>
  );
}
