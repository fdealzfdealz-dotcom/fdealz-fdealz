import { AppError } from "../../utils/AppError";

export interface ShippingServiceabilityResult {
  serviceable: boolean;
  pinCode: string;
  estimatedDays: number;
  codAvailable: boolean;
  shippingFee: number;
}

const INDIAN_PIN_REGEX = /^[1-9][0-9]{5}$/;
const UNSERVICEABLE_PREFIXES = ["999", "000"];

export function checkIndianPinServiceability(
  pinCode: string,
  subtotal: number,
  freeShipping = false
): ShippingServiceabilityResult {
  if (!INDIAN_PIN_REGEX.test(pinCode)) {
    throw new AppError("Invalid 6-digit Indian PIN code.", 400, [
      { field: "pinCode", message: "Invalid Indian PIN code", code: "INVALID_PIN_CODE" },
    ]);
  }

  if (UNSERVICEABLE_PREFIXES.some((prefix) => pinCode.startsWith(prefix))) {
    throw new AppError(
      `Shipping is not serviceable to PIN code ${pinCode}.`,
      400,
      [
        {
          field: "pinCode",
          message: "PIN code is not serviceable",
          code: "PIN_NOT_SERVICEABLE",
        },
      ]
    );
  }

  const isMetro = /^[1456]/.test(pinCode);
  const estimatedDays = isMetro ? 3 : 5;
  const shippingFee = freeShipping || subtotal >= 999 ? 0 : isMetro ? 59 : 79;

  return {
    serviceable: true,
    pinCode,
    estimatedDays,
    codAvailable: subtotal <= 50000,
    shippingFee,
  };
}
