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

const WAVE_FIELD_INVALID =
  "border-rose-300 bg-rose-500/10 focus:border-rose-200 focus:ring-rose-300/40";

const NAME_MAX = 120;
const EMAIL_MAX = 190;
const ORDER_MAX = 40;
const MESSAGE_MIN = 10;
const MESSAGE_MAX = 5000;

type Field = "name" | "email" | "phone" | "orderNumber" | "message";
type Values = Record<Field, string>;

const EMPTY: Values = { name: "", email: "", phone: "", orderNumber: "", message: "" };

/**
 * Indian mobile number as +91XXXXXXXXXX, or null if invalid. Accepts spaces,
 * dashes and brackets, and an optional +91, 91 or 0 prefix.
 */
export function normalizeIndianMobile(raw: string): string | null {
  let digits = raw.replace(/[\s\-().]/g, "");
  if (!/^\+?\d+$/.test(digits)) return null;
  digits = digits.replace(/^\+/, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return /^[6-9]\d{9}$/.test(digits) ? `+91${digits}` : null;
}

/** Error message for one field, or "" when it is valid. */
function validateField(field: Field, value: string): string {
  const v = value.trim();
  switch (field) {
    case "name":
      if (!v) return "Please enter your name.";
      if (v.length < 2) return "Name must be at least 2 characters.";
      if (v.length > NAME_MAX) return `Name must be under ${NAME_MAX} characters.`;
      // Any script is fine (English, Telugu, Hindi...); no digits or symbols.
      if (/[0-9<>{}[\]\\/@#$%^&*_=+|~`!?;:"(),]/.test(v) || /^[\s.'-]/.test(v))
        return "Use letters only (spaces, dots, apostrophes and hyphens are fine).";
      return "";
    case "email":
      if (!v) return "Please enter your email address.";
      if (v.length > EMAIL_MAX) return "Email address is too long.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v))
        return "Enter a valid email, like name@example.com.";
      return "";
    case "phone":
      if (!v) return "Please enter your mobile number.";
      if (!normalizeIndianMobile(v))
        return "Enter a valid 10-digit Indian mobile number (starts with 6, 7, 8 or 9).";
      return "";
    case "orderNumber":
      if (!v) return "";
      if (v.length > ORDER_MAX) return `Order number must be under ${ORDER_MAX} characters.`;
      if (!/^[A-Za-z0-9-]+$/.test(v))
        return "Order number can only have letters, numbers and hyphens (e.g. ORD-001).";
      return "";
    case "message":
      if (!v) return "Please type your message.";
      if (v.length < MESSAGE_MIN)
        return `Please add a little more detail (at least ${MESSAGE_MIN} characters).`;
      if (v.length > MESSAGE_MAX) return `Message must be under ${MESSAGE_MAX} characters.`;
      return "";
  }
}

const FIELDS: Field[] = ["name", "email", "phone", "orderNumber", "message"];
const FIELD_IDS: Record<Field, string> = {
  name: "cf-name",
  email: "cf-email",
  phone: "cf-phone",
  orderNumber: "cf-order",
  message: "cf-message",
};

function FieldError({ id, message }: { id: string; message: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-rose-200">
      <span
        aria-hidden="true"
        className="mt-px flex h-3.5 w-3.5 flex-shrink-0 items-center justify-center rounded-full bg-rose-400 text-[9px] font-bold text-white"
      >
        !
      </span>
      {message}
    </p>
  );
}

/** Contact form on a layered wave background; first thing on the Contact page. */
export function ContactFormCard() {
  const [values, setValues] = useState<Values>(EMPTY);
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [subject, setSubject] = useState("General Inquiry");
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { name, email, phone, orderNumber, message } = values;

  /** Errors are shown once a field has been left, or after a submit attempt. */
  const errorFor = (field: Field) =>
    touched[field] ? validateField(field, values[field]) : "";

  const set = (field: Field) => (value: string) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    setSubmitted(false);
  };
  const blur = (field: Field) => () =>
    setTouched((prev) => ({ ...prev, [field]: true }));

  /** Props shared by every validated input. */
  const fieldProps = (field: Field) => {
    const err = errorFor(field);
    return {
      id: FIELD_IDS[field],
      value: values[field],
      onBlur: blur(field),
      "aria-invalid": err ? true : undefined,
      "aria-describedby": err ? `${FIELD_IDS[field]}-error` : undefined,
      className: `${WAVE_FIELD} ${err ? WAVE_FIELD_INVALID : ""}`,
    };
  };

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitted(false);

    setTouched({ name: true, email: true, phone: true, orderNumber: true, message: true });
    const firstInvalid = FIELDS.find((f) => validateField(f, values[f]));
    if (firstInvalid) {
      document.getElementById(FIELD_IDS[firstInvalid])?.focus();
      return;
    }

    setSending(true);
    try {
      await apiRequest("/contact", {
        method: "POST",
        body: JSON.stringify({
          name: name.trim().replace(/\s+/g, " "),
          email: email.trim().toLowerCase(),
          phone: normalizeIndianMobile(phone),
          subject,
          message: message.trim(),
          ...(orderNumber.trim() && { orderNumber: orderNumber.trim().toUpperCase() }),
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
    setValues(EMPTY);
    setTouched({});
    setSubject("General Inquiry");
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
          opacity="0.28"
        />
        <path
          className="contact-wave contact-wave-slow"
          d="M0 360 C 220 300 360 230 560 330 S 900 470 1200 300 V 700 H 0 Z"
          fill="url(#cf-amber)"
          opacity="0.32"
        />
        <path
          className="contact-wave"
          d="M0 470 C 200 420 400 560 640 470 S 1000 380 1200 460 V 700 H 0 Z"
          fill="url(#cf-deep)"
          opacity="0.55"
        />
      </svg>
      {/* Darken behind the text so it stays readable over the bright wave */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-[#06333f]/20 via-[#06333f]/35 to-[#042a33]/45"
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

      <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label htmlFor="cf-name" className={WAVE_LABEL}>
              Name *
            </label>
            <input
              {...fieldProps("name")}
              type="text"
              required
              autoComplete="name"
              maxLength={NAME_MAX}
              placeholder="First name & last name"
              onChange={(e) => set("name")(e.target.value)}
            />
            <FieldError id="cf-name-error" message={errorFor("name")} />
          </div>
          <div>
            <label htmlFor="cf-email" className={WAVE_LABEL}>
              Email *
            </label>
            <input
              {...fieldProps("email")}
              type="email"
              required
              autoComplete="email"
              inputMode="email"
              maxLength={EMAIL_MAX}
              placeholder="you@example.com"
              onChange={(e) => set("email")(e.target.value.replace(/\s/g, ""))}
            />
            <FieldError id="cf-email-error" message={errorFor("email")} />
          </div>
          <div className="sm:col-span-2 lg:col-span-1">
            <label htmlFor="cf-phone" className={WAVE_LABEL}>
              Mobile number *
            </label>
            <input
              {...fieldProps("phone")}
              type="tel"
              required
              autoComplete="tel"
              inputMode="tel"
              maxLength={17}
              placeholder="+91 98765 43210"
              onChange={(e) => set("phone")(e.target.value.replace(/[^\d+\s\-()]/g, ""))}
            />
            <FieldError id="cf-phone-error" message={errorFor("phone")} />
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
            {...fieldProps("orderNumber")}
            type="text"
            maxLength={ORDER_MAX}
            placeholder="e.g. ORD-001"
            onChange={(e) => set("orderNumber")(e.target.value)}
            className={`${fieldProps("orderNumber").className} font-mono uppercase placeholder:normal-case`}
          />
          <FieldError id="cf-order-error" message={errorFor("orderNumber")} />
        </div>

        <div>
          <label htmlFor="cf-message" className={WAVE_LABEL}>
            Your message *
          </label>
          <textarea
            {...fieldProps("message")}
            rows={5}
            required
            maxLength={MESSAGE_MAX}
            placeholder="Please type here: product details, quantity or your order query..."
            onChange={(e) => set("message")(e.target.value)}
          />
          <div className="flex items-start justify-between gap-3">
            <FieldError id="cf-message-error" message={errorFor("message")} />
            <span
              aria-live="polite"
              className={`ml-auto mt-1.5 flex-shrink-0 text-xs ${
                message.trim().length >= MESSAGE_MIN ? "text-white/60" : "text-white/80"
              }`}
            >
              {message.trim().length < MESSAGE_MIN
                ? `${MESSAGE_MIN - message.trim().length} more characters needed`
                : `${message.length} / ${MESSAGE_MAX}`}
            </span>
          </div>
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
