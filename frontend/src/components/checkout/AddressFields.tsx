"use client";

import { useEffect, useRef, useState, type HTMLInputTypeAttribute } from "react";
import type { IndianAddressForm } from "@/services/checkoutService";
import { INDIAN_STATES, isPinCode, PIN_CODE_PATTERN } from "@/utils/address";

export type AddressKey = keyof IndianAddressForm;

interface FieldConfig {
  label: string;
  type?: HTMLInputTypeAttribute;
  inputMode?: "numeric" | "tel";
  autoComplete?: string;
  placeholder?: string;
  pattern?: string;
  title?: string;
  minLength?: number;
  maxLength?: number;
  optional?: boolean;
}

const FIELDS: Record<AddressKey, FieldConfig> = {
  fullName: { label: "Full name", autoComplete: "name", minLength: 2, maxLength: 120 },
  mobile: {
    label: "Mobile number",
    type: "tel",
    inputMode: "numeric",
    autoComplete: "tel-national",
    placeholder: "10-digit number",
    pattern: "[6-9][0-9]{9}",
    title: "Enter a 10-digit Indian mobile number, without +91",
    maxLength: 10,
  },
  email: { label: "Email", type: "email", autoComplete: "email" },
  pinCode: {
    label: "PIN code",
    inputMode: "numeric",
    autoComplete: "postal-code",
    placeholder: "6 digits",
    pattern: PIN_CODE_PATTERN,
    title: "Enter a 6-digit PIN code",
    maxLength: 6,
  },
  houseNumber: {
    label: "House / flat number",
    placeholder: "e.g. 12-4, Flat 302",
    autoComplete: "address-line1",
    maxLength: 80,
  },
  street: {
    label: "Street",
    autoComplete: "address-line2",
    minLength: 2,
    maxLength: 160,
  },
  area: {
    label: "Area / locality",
    autoComplete: "address-level3",
    minLength: 2,
    maxLength: 120,
  },
  landmark: {
    label: "Landmark",
    placeholder: "e.g. Near the bus stand",
    maxLength: 120,
    optional: true,
  },
  city: {
    label: "City / town",
    autoComplete: "address-level2",
    minLength: 2,
    maxLength: 100,
  },
  state: { label: "State", autoComplete: "address-level1" },
};

export const CONTACT_KEYS = ["fullName", "mobile", "email"] as const;
export const PLACE_KEYS: AddressKey[] = [
  "pinCode",
  "houseNumber",
  "street",
  "area",
  "landmark",
  "city",
  "state",
];

const DIGIT_KEYS: AddressKey[] = ["mobile", "pinCode"];

function matchIndianState(raw: string | undefined): string {
  if (!raw) return "";
  const normalized = raw.trim().toLowerCase();
  if (normalized === "nct of delhi" || normalized === "new delhi") {
    return "Delhi";
  }
  const exact = INDIAN_STATES.find((s) => s.toLowerCase() === normalized);
  if (exact) return exact;
  const partial = INDIAN_STATES.find(
    (s) =>
      normalized.includes(s.toLowerCase()) ||
      s.toLowerCase().includes(normalized)
  );
  return partial ?? raw.trim();
}

/** Inputs for the given parts of an address, in a two-column grid. */
export function AddressFields({
  keys,
  value,
  onChange,
  idPrefix,
  pinMessage,
}: {
  keys: readonly AddressKey[];
  value: IndianAddressForm;
  onChange: (key: AddressKey, value: string) => void;
  idPrefix: string;
  pinMessage?: { text: string; ok: boolean } | null;
}) {
  const [locating, setLocating] = useState(false);
  const [locationNotice, setLocationNotice] = useState<{
    text: string;
    ok: boolean;
  } | null>(null);
  const lastLookedUpPin = useRef("");

  // Auto-fill city & state when user enters a valid 6-digit Indian PIN code
  useEffect(() => {
    const pin = value.pinCode?.trim() ?? "";
    if (!keys.includes("pinCode") || !isPinCode(pin)) return;
    if (lastLookedUpPin.current === pin) return;
    if (value.city.trim() && value.state.trim()) return;

    lastLookedUpPin.current = pin;
    let active = true;
    fetch(`https://api.postalpincode.in/pincode/${pin}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!active || !Array.isArray(json)) return;
        const postOffice = json[0]?.PostOffice?.[0];
        if (!postOffice) return;
        if (!value.city.trim() && postOffice.District) {
          onChange("city", String(postOffice.District));
        }
        if (!value.state.trim() && postOffice.State) {
          onChange("state", matchIndianState(String(postOffice.State)));
        }
        if (!value.area.trim() && postOffice.Name) {
          onChange("area", String(postOffice.Name));
        }
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, [keys, value.pinCode, value.city, value.state, value.area, onChange]);

  function handleDetectLocation() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setLocationNotice({
        text: "Location detection is not supported in this browser.",
        ok: false,
      });
      return;
    }

    setLocating(true);
    setLocationNotice(null);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&addressdetails=1`,
            { headers: { "Accept-Language": "en" } }
          );
          if (!res.ok) throw new Error("Lookup failed");
          const data = (await res.json()) as {
            address?: Record<string, string | undefined>;
          };
          const addr = data.address ?? {};

          const pin = (addr.postcode ?? "").replace(/\D/g, "").slice(0, 6);
          const house = addr.house_number ?? "";
          const street =
            addr.road ?? addr.residential ?? addr.pedestrian ?? addr.street ?? "";
          const area =
            addr.suburb ??
            addr.neighbourhood ??
            addr.city_district ??
            addr.quarter ??
            "";
          const city =
            addr.city ??
            addr.town ??
            addr.village ??
            addr.state_district ??
            "";
          const state = matchIndianState(addr.state);

          if (pin) onChange("pinCode", pin);
          if (house && !value.houseNumber.trim()) onChange("houseNumber", house);
          if (street) onChange("street", street);
          if (area) onChange("area", area);
          if (city) onChange("city", city);
          if (state) onChange("state", state);

          setLocationNotice({
            text: "Location detected. Please verify your house/flat number.",
            ok: true,
          });
        } catch {
          setLocationNotice({
            text: "Could not fetch address details. Please enter your PIN code.",
            ok: false,
          });
        } finally {
          setLocating(false);
        }
      },
      (err) => {
        setLocating(false);
        setLocationNotice({
          text:
            err.code === err.PERMISSION_DENIED
              ? "Location permission denied. Please allow location access or type your PIN code."
              : "Could not detect location. Please enter your address manually.",
          ok: false,
        });
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }

  return (
    <div className="space-y-3">
      {keys.includes("pinCode") && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-teal-200/80 bg-teal-50/60 px-3.5 py-2.5">
          <div className="text-xs text-slate-700">
            <span className="font-semibold text-teal-900">
              Quick Fill Address
            </span>{" "}
            — detect via GPS or enter your 6-digit PIN code.
          </div>
          <button
            type="button"
            onClick={handleDetectLocation}
            disabled={locating}
            className="inline-flex items-center gap-1.5 rounded-full bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-teal-800 disabled:opacity-60"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={`h-3.5 w-3.5 ${locating ? "animate-spin" : ""}`}
              aria-hidden="true"
            >
              <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
              <circle cx="12" cy="12" r="5" />
            </svg>
            {locating ? "Detecting..." : "Use My Location"}
          </button>
          {locationNotice && (
            <p
              role="status"
              className={`w-full text-xs font-medium ${
                locationNotice.ok ? "text-emerald-700" : "text-rose-600"
              }`}
            >
              {locationNotice.text}
            </p>
          )}
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
      {keys.map((key) => {
        const { label, optional, ...input } = FIELDS[key];
        const id = `${idPrefix}-${key}`;
        const current = value[key] ?? "";
        return (
          <div key={key}>
            <label htmlFor={id} className="field-label">
              {label}
              {optional && (
                <span className="font-normal text-slate-500"> (optional)</span>
              )}
            </label>
            {key === "state" ? (
              <select
                id={id}
                required
                autoComplete={input.autoComplete}
                value={current}
                onChange={(e) => onChange(key, e.target.value)}
                className="field"
              >
                <option value="">Select state</option>
                {current && !INDIAN_STATES.includes(current) && (
                  <option value={current}>{current}</option>
                )}
                {INDIAN_STATES.map((state) => (
                  <option key={state} value={state}>
                    {state}
                  </option>
                ))}
              </select>
            ) : (
              <input
                id={id}
                type="text"
                {...input}
                required={!optional}
                value={current}
                onChange={(e) =>
                  onChange(
                    key,
                    DIGIT_KEYS.includes(key)
                      ? e.target.value.replace(/\D/g, "")
                      : e.target.value
                  )
                }
                className="field"
              />
            )}
            {key === "pinCode" && pinMessage && (
              <p
                role="status"
                className={`mt-1 text-xs font-medium ${
                  pinMessage.ok ? "text-emerald-700" : "text-red-600"
                }`}
              >
                {pinMessage.text}
              </p>
            )}
          </div>
        );
      })}
      </div>
    </div>
  );
}
