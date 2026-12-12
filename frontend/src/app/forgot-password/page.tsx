"use client";

import { useState, type FormEvent } from "react";
import { AuthCard } from "@/components/ui/AuthCard";
import { ApiClientError, authService } from "@/services";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setSubmitting(true);
    try {
      const res = await authService.forgotPassword(email);
      setMessage(res.message);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Request failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthCard
      title="Forgot Password"
      description="Enter your email to receive a password reset link."
    >
      {error && (
        <div role="alert" className="alert-error mt-4">
          {error}
        </div>
      )}
      {message && (
        <div role="status" className="alert-success mt-4">
          {message}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label htmlFor="email" className="field-label">
            Email
          </label>
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="field"
          />
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="btn-primary w-full"
        >
          {submitting ? "Sending..." : "Send Reset Link"}
        </button>
      </form>
    </AuthCard>
  );
}
