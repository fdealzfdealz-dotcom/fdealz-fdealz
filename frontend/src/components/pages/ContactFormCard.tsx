"use client";

import { useState, type FormEvent } from "react";
import { ApiClientError, apiRequest } from "@/services";

export function ContactFormCard() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState("General Inquiry");
  const [orderNumber, setOrderNumber] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitted(false);
    setSending(true);
    try {
      await apiRequest("/contact", {
        method: "POST",
        body: JSON.stringify({
          name,
          email,
          phone,
          subject,
          message,
          ...(orderNumber.trim() && { orderNumber }),
        }),
      });
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Your message could not be sent. Please try again."
      );
      return;
    } finally {
      setSending(false);
    }
    setSubmitted(true);
    setName("");
    setEmail("");
    setPhone("");
    setSubject("General Inquiry");
    setOrderNumber("");
    setMessage("");
  }

  return (
    <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-8">
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#06333f] via-teal-500 to-[#3ee8c4]"
      />
      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-teal-700">
        Send us a message
      </p>
      <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-900">
        How can we help?
      </h2>
      <p className="mt-1.5 text-sm text-slate-500">
        Fill in the form and our support team will get back to you within 24
        business hours.
      </p>

      {error && (
        <p role="alert" className="alert-error mt-4">
          {error}
        </p>
      )}
      {submitted && (
        <div
          role="status"
          className="mt-5 flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
        >
          <span
            aria-hidden="true"
            className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white"
          >
            ✓
          </span>
          <span>
            <span className="block font-semibold">Message sent</span>
            Thank you for reaching out. Our team will respond shortly.
          </span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="field-label">Full Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. Rahul Sharma"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="field"
            />
          </div>
          <div>
            <label className="field-label">Email Address *</label>
            <input
              type="email"
              required
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="field"
            />
          </div>
          <div>
            <label className="field-label">Mobile Number *</label>
            <input
              type="tel"
              required
              placeholder="+91 98765 43210"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="field"
            />
          </div>
          <div>
            <label className="field-label">Inquiry Type</label>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="field"
            >
              <option value="General Inquiry">General Inquiry</option>
              <option value="Order & Shipping Support">Order &amp; Shipping Support</option>
              <option value="Bulk / B2B Quote">Bulk / B2B Quote</option>
              <option value="GST Invoice Request">GST Invoice Request</option>
              <option value="Returns & Warranty">Returns &amp; Warranty</option>
            </select>
          </div>
        </div>

        <div className="lg:max-w-sm">
          <label className="field-label">Order Number (Optional)</label>
          <input
            type="text"
            placeholder="e.g. ORD-001"
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            className="field font-mono"
          />
        </div>

        <div>
          <label className="field-label">Message *</label>
          <textarea
            rows={5}
            required
            placeholder="Tell us how we can help (product details, quantity, or order query)..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="field"
          />
        </div>

        <button
          type="submit"
          disabled={sending}
          className="btn-primary w-full py-3 text-base sm:ml-auto sm:flex sm:w-auto sm:px-12"
        >
          {sending ? "Sending..." : "Send Message →"}
        </button>
      </form>
    </div>
  );
}
