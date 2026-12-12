import type { HTMLInputTypeAttribute } from "react";
import type { IndianAddressForm } from "@/services/checkoutService";
import { INDIAN_STATES, PIN_CODE_PATTERN } from "@/utils/address";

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
  return (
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
  );
}
