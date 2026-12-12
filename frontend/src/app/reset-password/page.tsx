"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { AuthCard } from "@/components/ui/AuthCard";
import { ApiClientError, authService } from "@/services";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [tokenFromLink, setTokenFromLink] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Reset links carry the token as ?token=..., so shoppers needn't paste it
  useEffect(() => {
    const linkToken = new URLSearchParams(window.location.search).get("token");
    if (linkToken) {
      setToken(linkToken);
      setTokenFromLink(true);
    }
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await authService.resetPassword(token, newPassword);
      router.push("/login");
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Password reset failed"
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthCard
      title="Reset Password"
      description={
        tokenFromLink
          ? "Choose a new password for your account."
          : "Enter your reset token and a new password."
      }
    >
      {error && (
        <div role="alert" className="alert-error mt-4">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div className={tokenFromLink ? "hidden" : undefined}>
          <label htmlFor="reset-token" className="field-label">
            Reset Token
          </label>
          <input
            id="reset-token"
            type="text"
            required
            value={token}
            onChange={(e) => setToken(e.target.value)}
            className="field"
          />
        </div>
        <div>
          <label htmlFor="new-password" className="field-label">
            New Password
          </label>
          <input
            id="new-password"
            type="password"
            required
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="field"
          />
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="btn-primary w-full"
        >
          {submitting ? "Resetting..." : "Reset Password"}
        </button>
      </form>
    </AuthCard>
  );
}
