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

/** Crisp light-surface input style for the professional contact form. */
const FIELD_CLASS =
  "w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-teal-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-700/15";
const LABEL_CLASS = "mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-700";

const FIELD_INVALID =
  "border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-500/20";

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
    <p id={id} className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-rose-600">
      <span
        aria-hidden="true"
        className="mt-px flex h-3.5 w-3.5 flex-shrink-0 items-center justify-center rounded-full bg-rose-500 text-[9px] font-bold text-white"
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
      className: `${FIELD_CLASS} ${err ? FIELD_INVALID : ""}`,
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
    <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8">
      <div className="border-b border-slate-100 pb-5">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-teal-700">
          Direct Inquiry Form
        </p>
        <h2 className="mt-1 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
          Send Us a Message
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
          Share your product question, order number, or B2B bulk requirement.
          Our team responds within 24 business hours.
        </p>
      </div>

      {error && (
        <p
          role="alert"
          className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700 [overflow-wrap:anywhere]"
        >
          {error}
        </p>
      )}
      {submitted && (
        <div
          role="status"
          className="mt-5 flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900 sm:text-sm"
        >
          <span
            aria-hidden="true"
            className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs text-white"
          >
            ✓
          </span>
          <span>
            <span className="block font-semibold">Message sent</span>
            Thank you for reaching out. Our team will respond shortly.
          </span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label htmlFor="cf-name" className={LABEL_CLASS}>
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
            <label htmlFor="cf-email" className={LABEL_CLASS}>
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
            <label htmlFor="cf-phone" className={LABEL_CLASS}>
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
          <legend className={LABEL_CLASS}>Topic *</legend>
          <div className="flex flex-wrap gap-2">
            {SUBJECTS.map((s) => {
              const active = subject === s;
              return (
                <label
                  key={s}
                  className={`flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "border-teal-700 bg-teal-700 text-white shadow-xs"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:border-teal-300 hover:bg-teal-50/60"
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
                  {s}
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="sm:max-w-xs">
          <label htmlFor="cf-order" className={LABEL_CLASS}>
            Order number <span className="font-normal normal-case text-slate-400">(optional)</span>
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
          <label htmlFor="cf-message" className={LABEL_CLASS}>
            Your message *
          </label>
          <textarea
            {...fieldProps("message")}
            rows={4}
            required
            maxLength={MESSAGE_MAX}
            placeholder="Share product details, quantity, delivery PIN code, or your order query..."
            onChange={(e) => set("message")(e.target.value)}
          />
          <div className="flex items-start justify-between gap-3">
            <FieldError id="cf-message-error" message={errorFor("message")} />
            <span
              aria-live="polite"
              className={`ml-auto mt-1.5 flex-shrink-0 text-xs ${
                message.trim().length >= MESSAGE_MIN ? "text-slate-400" : "text-slate-500"
              }`}
            >
              {message.trim().length < MESSAGE_MIN
                ? `${MESSAGE_MIN - message.trim().length} more characters needed`
                : `${message.length} / ${MESSAGE_MAX}`}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-end border-t border-slate-100 pt-4">
          <button
            type="submit"
            disabled={sending}
            className="w-full rounded-xl bg-gradient-to-r from-[#06333f] to-teal-700 px-8 py-3 text-sm font-bold text-white shadow-md shadow-teal-900/15 transition hover:from-[#04242d] hover:to-teal-800 disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto"
          >
            {sending ? "Sending..." : "Send Message →"}
          </button>
        </div>
      </form>
    </div>
  );
}
