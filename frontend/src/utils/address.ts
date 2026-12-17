import type { IndianAddressForm } from "@/services/checkoutService";
import type { CustomerAddress } from "@/services/customerService";

export const INDIAN_STATES = [
  "Andaman and Nicobar Islands",
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chandigarh",
  "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu and Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Ladakh",
  "Lakshadweep",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Puducherry",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
];

export const EMPTY_ADDRESS: IndianAddressForm = {
  fullName: "",
  mobile: "",
  email: "",
  houseNumber: "",
  street: "",
  area: "",
  landmark: "",
  city: "",
  state: "",
  pinCode: "",
};

export const PIN_CODE_PATTERN = "[1-9][0-9]{5}";

export function isPinCode(value: string): boolean {
  return new RegExp(`^${PIN_CODE_PATTERN}$`).test(value);
}

/** "+91 98765 43210" -> "9876543210"; blank when it is not an Indian mobile number. */
export function toIndianMobile(phone: string | null | undefined): string {
  const digits = (phone ?? "")
    .replace(/\D/g, "")
    .replace(/^(?:91|0)(?=\d{10}$)/, "");
  return /^[6-9]\d{9}$/.test(digits) ? digits : "";
}

/** A saved address keeps "house, street" and "area, landmark" as its two lines. */
export function toSavedAddress(form: IndianAddressForm, isDefault: boolean) {
  return {
    fullName: form.fullName.trim(),
    phone: form.mobile.trim(),
    addressLine1: `${form.houseNumber.trim()}, ${form.street.trim()}`,
    addressLine2: [form.area, form.landmark]
      .map((part) => part?.trim())
      .filter(Boolean)
      .join(", "),
    city: form.city.trim(),
    state: form.state.trim(),
    postalCode: form.pinCode.trim(),
    country: "IN",
    isDefault,
  };
}

function splitAtFirstComma(line: string | null): [string, string] {
  const [first, ...rest] = (line ?? "").split(",");
  return [first.trim(), rest.join(",").trim()];
}

export function fromSavedAddress(
  saved: CustomerAddress,
  email: string
): IndianAddressForm {
  const [rawHouse, rawStreet] = splitAtFirstComma(saved.addressLine1);
  const [rawArea, landmark] = splitAtFirstComma(saved.addressLine2);
  return {
    fullName: saved.fullName,
    mobile: toIndianMobile(saved.phone),
    email,
    houseNumber: rawHouse,
    street: rawStreet || rawHouse,
    area: rawArea || saved.city,
    landmark,
    city: saved.city,
    state: saved.state,
    pinCode: saved.postalCode,
  };
}

/** Whether an order can be delivered to it as it is. */
export function isCompleteAddress(form: IndianAddressForm): boolean {
  return (
    form.fullName.length >= 2 &&
    Boolean(form.mobile && form.email && form.houseNumber) &&
    [form.city, form.state].every((part) => part.length >= 2) &&
    isPinCode(form.pinCode)
  );
}

/** The address as one line, without the person's details. */
export function addressLine(form: Partial<IndianAddressForm>): string {
  const place = [
    form.houseNumber,
    form.street,
    form.area,
    form.landmark,
    form.city,
    form.state,
  ]
    .filter(Boolean)
    .join(", ");
  return form.pinCode ? `${place} - ${form.pinCode}` : place;
}
