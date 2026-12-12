"use client";

import { useState, type FormEvent } from "react";
import {
  adminFormLabelClass,
  adminInputClass,
  adminPrimaryButtonClass,
  adminSelectClass,
} from "@/components/admin/formStyles";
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
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
      <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
        Send Us a Message
      </p>
      <h2 className="mt-1 text-xl font-bold text-slate-900">
        Get in Touch
      </h2>
      <p className="mt-1 text-xs text-slate-500">
        Fill out the form below and our support team will get back to you within 24 business hours.
      </p>

      {error && (
        <p role="alert" className="alert-error mt-4">
          {error}
        </p>
      )}
      {submitted && (
        <div
          role="status"
          className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-medium text-emerald-800">
          Thank you for reaching out! Your inquiry has been received and our team will respond shortly.
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className={adminFormLabelClass}>Full Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. Rahul Sharma"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={adminInputClass}
            />
          </div>
          <div>
            <label className={adminFormLabelClass}>Email Address *</label>
            <input
              type="email"
              required
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={adminInputClass}
            />
          </div>
          <div>
            <label className={adminFormLabelClass}>Mobile Number *</label>
            <input
              type="tel"
              required
              placeholder="+91 98765 43210"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className={adminInputClass}
            />
          </div>
          <div>
            <label className={adminFormLabelClass}>Inquiry Type</label>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className={adminSelectClass}
            >
              <option value="General Inquiry">General Inquiry</option>
              <option value="Order & Shipping Support">Order &amp; Shipping Support</option>
              <option value="Bulk / B2B Quote">Bulk / B2B Quote</option>
              <option value="GST Invoice Request">GST Invoice Request</option>
              <option value="Returns & Warranty">Returns &amp; Warranty</option>
            </select>
          </div>
        </div>

        <div>
          <label className={adminFormLabelClass}>Order Number (Optional)</label>
          <input
            type="text"
            placeholder="e.g. ORD-001"
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            className={`${adminInputClass} font-mono`}
          />
        </div>

        <div>
          <label className={adminFormLabelClass}>Message *</label>
          <textarea
            rows={4}
            required
            placeholder="Tell us how we can help (product details, quantity, or order query)..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className={adminInputClass}
          />
        </div>

        <button
          type="submit"
          disabled={sending}
          className={adminPrimaryButtonClass}
        >
          {sending ? "Sending..." : "Send Message →"}
        </button>
      </form>
    </div>
  );
}
