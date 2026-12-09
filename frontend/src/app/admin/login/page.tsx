"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Container } from "@/components";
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
    <main className="flex min-h-screen items-center justify-center bg-slate-900 p-6">
      <Container className="max-w-md rounded-xl border border-slate-800 bg-white p-8 shadow-lg">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Restricted Portal
        </p>
        <h1 className="mt-1 text-xl font-bold text-slate-900">Admin Sign In</h1>

        {error && (
          <div className="mt-4 rounded-md bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Admin Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Password
            </label>
            <div className="relative mt-1">
              <input
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 pr-14 text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-xs font-medium text-slate-600 hover:text-slate-900"
              >
                {showPassword ? "Hide" : "View"}
              </button>
            </div>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {submitting ? "Signing in..." : "Sign In to Admin"}
          </button>
        </form>
      </Container>
    </main>
  );
}
