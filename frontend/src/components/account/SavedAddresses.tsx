"use client";

import { useState, type FormEvent } from "react";
import {
  AddressFields,
  PLACE_KEYS,
  type AddressKey,
} from "@/components/checkout/AddressFields";
import { ApiClientError, customerService } from "@/services";
import type { IndianAddressForm } from "@/services/checkoutService";
import type { CustomerAddress } from "@/services/customerService";
import {
  EMPTY_ADDRESS,
  addressLine,
  fromSavedAddress,
  toSavedAddress,
} from "@/utils/address";

const KEYS: AddressKey[] = ["fullName", "mobile", ...PLACE_KEYS];

/** Lists, adds, edits and deletes the addresses offered at checkout. */
export function SavedAddresses({
  addresses,
  contact,
  onChange,
}: {
  addresses: CustomerAddress[];
  /** Name and mobile a new address starts with. */
  contact: { fullName: string; mobile: string };
  onChange: (addresses: CustomerAddress[]) => void;
}) {
  const [editing, setEditing] = useState<CustomerAddress | "new" | null>(null);
  const [form, setForm] = useState<IndianAddressForm>(EMPTY_ADDRESS);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<unknown>) {
    setError(null);
    setBusy(true);
    try {
      await action();
      const { data } = await customerService.listAddresses();
      onChange(data ?? []);
      setEditing(null);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Couldn't save. Please try again."
      );
    } finally {
      setBusy(false);
    }
  }

  function handleSave(e: FormEvent) {
    e.preventDefault();
    if (editing === "new") {
      const payload = toSavedAddress(form, addresses.length === 0);
      void run(() => customerService.createAddress(payload));
    } else if (editing) {
      const payload = toSavedAddress(form, editing.isDefault);
      void run(() => customerService.updateAddress(editing.id, payload));
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Saved Addresses
          </h2>
          <p className="text-xs text-slate-500">
            Choose one of these with a single click at checkout.
          </p>
        </div>
        {!editing && (
          <button
            type="button"
            onClick={() => {
              setError(null);
              setForm({ ...EMPTY_ADDRESS, ...contact });
              setEditing("new");
            }}
            className="btn-primary"
          >
            + Add Address
          </button>
        )}
      </div>

      {error && (
        <p role="alert" className="alert-error">
          {error}
        </p>
      )}

      {editing ? (
        <form
          onSubmit={handleSave}
          className="space-y-5 rounded-2xl border border-teal-200 p-5"
        >
          <AddressFields
            idPrefix="address"
            keys={KEYS}
            value={form}
            onChange={(key, value) =>
              setForm((prev) => ({ ...prev, [key]: value }))
            }
          />
          <div className="flex gap-3">
            <button type="submit" disabled={busy} className="btn-primary">
              {busy ? "Saving..." : "Save Address"}
            </button>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="btn-secondary"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : addresses.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-300 px-6 py-10 text-center text-sm text-slate-600">
          No saved addresses yet. Add one to check out faster.
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {addresses.map((saved) => (
            <li
              key={saved.id}
              className="flex flex-col rounded-2xl border border-slate-200 p-4 text-sm"
            >
              <p className="flex flex-wrap items-center gap-2 font-semibold text-slate-900">
                {saved.fullName}
                {saved.isDefault && (
                  <span className="rounded-full bg-teal-100 px-2 py-0.5 text-[11px] font-semibold text-teal-900">
                    Default
                  </span>
                )}
              </p>
              <p className="mt-1 flex-1 break-words text-xs leading-relaxed text-slate-600">
                {addressLine(fromSavedAddress(saved, ""))}
                <br />
                {saved.phone}
              </p>
              <div className="mt-3 flex flex-wrap gap-4 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setForm(fromSavedAddress(saved, ""));
                    setEditing(saved);
                  }}
                  className="text-teal-700 hover:underline"
                >
                  Edit
                </button>
                {!saved.isDefault && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void run(() =>
                        customerService.updateAddress(saved.id, {
                          isDefault: true,
                        })
                      )
                    }
                    className="text-teal-700 hover:underline disabled:opacity-50"
                  >
                    Make Default
                  </button>
                )}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    if (window.confirm("Delete this address?")) {
                      void run(() => customerService.deleteAddress(saved.id));
                    }
                  }}
                  className="text-red-600 hover:underline disabled:opacity-50"
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
