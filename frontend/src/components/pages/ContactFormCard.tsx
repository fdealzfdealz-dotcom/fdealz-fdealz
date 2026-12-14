"use client";

import { useState, type FormEvent } from "react";
import { ApiClientError, apiRequest } from "@/services";

const SUBJECTS = [
  "General Inquiry",
  "Order & Shipping Support",
  "Bulk / B2B Quote",
  "GST Invoice Request",
  "Returns & Warranty",
];

/** Translucent input style for the dark wave background. */
const WAVE_FIELD =
  "w-full rounded-xl border border-white/35 bg-white/10 px-3.5 py-2.5 text-sm text-white placeholder:text-white/60 backdrop-blur-sm transition focus:border-white focus:bg-white/15 focus:outline-none focus:ring-2 focus:ring-white/30";
const WAVE_LABEL = "mb-1.5 block text-sm font-semibold text-white";

/** Contact form on a layered wave background; first thing on the Contact page. */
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
    <div className="relative isolate overflow-hidden rounded-3xl bg-[#06333f] p-6 text-white shadow-2xl shadow-teal-950/30 sm:p-10">
      {/* Layered waves behind the form */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 700"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 -z-10 h-full w-full"
      >
        <defs>
          <linearGradient id="cf-base" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#06333f" />
            <stop offset="0.55" stopColor="#0a4b56" />
            <stop offset="1" stopColor="#0f766e" />
          </linearGradient>
          <linearGradient id="cf-amber" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#f59e0b" stopOpacity="0.95" />
            <stop offset="1" stopColor="#fb923c" stopOpacity="0.85" />
          </linearGradient>
          <linearGradient id="cf-teal" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#14b8a6" stopOpacity="0.85" />
            <stop offset="1" stopColor="#3ee8c4" stopOpacity="0.6" />
          </linearGradient>
          <linearGradient id="cf-deep" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0b5f63" />
            <stop offset="1" stopColor="#042a33" />
          </linearGradient>
        </defs>
        <rect width="1200" height="700" fill="url(#cf-base)" />
        <path
          className="contact-wave"
          d="M0 260 C 180 170 330 330 520 250 S 860 90 1200 210 V 700 H 0 Z"
          fill="url(#cf-teal)"
          opacity="0.55"
        />
        <path
          className="contact-wave contact-wave-slow"
          d="M0 360 C 220 300 360 230 560 330 S 900 470 1200 300 V 700 H 0 Z"
          fill="url(#cf-amber)"
        />
        <path
          className="contact-wave"
          d="M0 470 C 200 420 400 560 640 470 S 1000 380 1200 460 V 700 H 0 Z"
          fill="url(#cf-deep)"
          opacity="0.92"
        />
      </svg>
      {/* Darken behind the text so it stays readable over the bright wave */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-[#06333f]/10 via-[#06333f]/25 to-[#042a33]/40"
      />

      <div className="max-w-2xl">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#3ee8c4]">
          We&apos;re here to help
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
          Contact Us
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-white/85 sm:text-base">
          Questions about a product, an order, a GST invoice or a bulk quote?
          Send us a message and our team will reply within 24 business hours.
        </p>
      </div>

      {error && (
        <p
          role="alert"
          className="mt-5 rounded-xl border border-red-300/60 bg-red-500/20 px-4 py-3 text-sm font-medium text-white [overflow-wrap:anywhere]"
        >
          {error}
        </p>
      )}
      {submitted && (
        <div
          role="status"
          className="mt-5 flex items-start gap-3 rounded-2xl border border-emerald-300/60 bg-emerald-500/20 p-4 text-sm text-white backdrop-blur-sm"
        >
          <span
            aria-hidden="true"
            className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white"
          >
            ✓
          </span>
          <span>
            <span className="block font-semibold">Message sent</span>
            Thank you for reaching out. Our team will respond shortly.
          </span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-7 space-y-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label htmlFor="cf-name" className={WAVE_LABEL}>
              Name *
            </label>
            <input
              id="cf-name"
              type="text"
              required
              autoComplete="name"
              placeholder="First name & last name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={WAVE_FIELD}
            />
          </div>
          <div>
            <label htmlFor="cf-email" className={WAVE_LABEL}>
              Email *
            </label>
            <input
              id="cf-email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={WAVE_FIELD}
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-1">
            <label htmlFor="cf-phone" className={WAVE_LABEL}>
              Mobile number *
            </label>
            <input
              id="cf-phone"
              type="tel"
              required
              autoComplete="tel"
              placeholder="+91 98765 43210"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className={WAVE_FIELD}
            />
          </div>
        </div>

        <fieldset>
          <legend className={WAVE_LABEL}>What is your message about?</legend>
          <div className="flex flex-wrap gap-2">
            {SUBJECTS.map((s) => {
              const active = subject === s;
              return (
                <label
                  key={s}
                  className={`flex cursor-pointer items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition sm:text-sm ${
                    active
                      ? "border-white bg-white text-[#06333f]"
                      : "border-white/40 bg-white/10 text-white hover:bg-white/20"
                  }`}
                >
                  <input
                    type="radio"
                    name="cf-subject"
                    value={s}
                    checked={active}
                    onChange={() => setSubject(s)}
                    className="sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className={`flex h-4 w-4 items-center justify-center rounded border text-[10px] ${
                      active
                        ? "border-[#06333f] bg-[#06333f] text-white"
                        : "border-white/70"
                    }`}
                  >
                    {active ? "✓" : ""}
                  </span>
                  {s}
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="sm:max-w-sm">
          <label htmlFor="cf-order" className={WAVE_LABEL}>
            Order number <span className="font-normal text-white/70">(optional)</span>
          </label>
          <input
            id="cf-order"
            type="text"
            placeholder="e.g. ORD-001"
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            className={`${WAVE_FIELD} font-mono`}
          />
        </div>

        <div>
          <label htmlFor="cf-message" className={WAVE_LABEL}>
            Your message *
          </label>
          <textarea
            id="cf-message"
            rows={5}
            required
            placeholder="Please type here: product details, quantity or your order query..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className={WAVE_FIELD}
          />
        </div>

        <button
          type="submit"
          disabled={sending}
          className="w-full rounded-xl bg-white py-3 text-base font-bold text-[#06333f] shadow-lg shadow-black/20 transition hover:-translate-y-0.5 hover:bg-teal-50 disabled:cursor-not-allowed disabled:opacity-70 sm:ml-auto sm:block sm:w-auto sm:px-14"
        >
          {sending ? "Sending..." : "Send Message →"}
        </button>
      </form>
    </div>
  );
}
