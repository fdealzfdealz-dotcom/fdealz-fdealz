import { prisma } from "../../config/prisma";
import { AppError } from "../../utils/AppError";

export interface LocationRate {
  prefixOrState: string;
  fee: number;
  estimatedDays: number;
}

export interface ShippingConfig {
  freeShippingThreshold: number;
  metroShippingFee: number;
  standardShippingFee: number;
  weightChargePerKg: number;
  freeWeightLimitKg: number;
  metroEstimatedDays: number;
  standardEstimatedDays: number;
  codEnabled: boolean;
  codMaxOrderAmount: number;
  codFee: number;
  blockedPinPrefixes: string[];
  serviceablePincodes: string[];
  locationRates: LocationRate[];
}

export const DEFAULT_SHIPPING_CONFIG: ShippingConfig = {
  freeShippingThreshold: 999,
  metroShippingFee: 59,
  standardShippingFee: 79,
  weightChargePerKg: 0,
  freeWeightLimitKg: 1,
  metroEstimatedDays: 3,
  standardEstimatedDays: 5,
  codEnabled: true,
  codMaxOrderAmount: 50000,
  codFee: 0,
  blockedPinPrefixes: ["999", "000"],
  serviceablePincodes: [],
  locationRates: [],
};

let cachedConfig: ShippingConfig = { ...DEFAULT_SHIPPING_CONFIG };

export async function getShippingConfig(): Promise<ShippingConfig> {
  try {
    const row = await prisma.storeSetting.findUnique({
      where: { key: "shipping_config" },
    });
    if (row) {
      const raw = row.value as unknown;
      const parsed =
        typeof raw === "string"
          ? (JSON.parse(raw) as Partial<ShippingConfig>)
          : (raw as Partial<ShippingConfig>);
      if (parsed && typeof parsed === "object") {
        cachedConfig = { ...DEFAULT_SHIPPING_CONFIG, ...parsed };
      }
    }
  } catch {
    // Keep cached/default config
  }
  return cachedConfig;
}

export async function saveShippingConfig(
  input: Partial<ShippingConfig>
): Promise<ShippingConfig> {
  const current = await getShippingConfig();
  const next: ShippingConfig = { ...current, ...input };
  await prisma.storeSetting.upsert({
    where: { key: "shipping_config" },
    create: {
      key: "shipping_config",
      value: JSON.stringify(next),
      group: "shipping",
    },
    update: { value: JSON.stringify(next) },
  });
  cachedConfig = next;
  return next;
}

// Warm cache on module load
void getShippingConfig();

export interface ShippingServiceabilityResult {
  serviceable: boolean;
  pinCode: string;
  estimatedDays: number;
  estimatedDeliveryDate: string;
  codAvailable: boolean;
  shippingFee: number;
}

const INDIAN_PIN_REGEX = /^[1-9][0-9]{5}$/;

export function checkIndianPinServiceability(
  pinCode: string,
  subtotal: number,
  freeShipping = false,
  totalWeightKg = 0
): ShippingServiceabilityResult {
  const cfg = cachedConfig;

  if (!INDIAN_PIN_REGEX.test(pinCode)) {
    throw new AppError("Invalid 6-digit Indian PIN code.", 400, [
      { field: "pinCode", message: "Invalid Indian PIN code", code: "INVALID_PIN_CODE" },
    ]);
  }

  if (
    cfg.blockedPinPrefixes.some(
      (prefix) => prefix && pinCode.startsWith(prefix.trim())
    )
  ) {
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

  if (
    cfg.serviceablePincodes.length > 0 &&
    !cfg.serviceablePincodes.includes(pinCode)
  ) {
    throw new AppError(
      `Shipping is not serviceable to PIN code ${pinCode}.`,
      400,
      [
        {
          field: "pinCode",
          message: "PIN code is outside serviceable list",
          code: "PIN_NOT_SERVICEABLE",
        },
      ]
    );
  }

  const isMetro = /^[1456]/.test(pinCode);
  let estimatedDays = isMetro
    ? cfg.metroEstimatedDays
    : cfg.standardEstimatedDays;
  let baseFee = isMetro ? cfg.metroShippingFee : cfg.standardShippingFee;

  const matchedLocation = cfg.locationRates.find(
    (lr) =>
      lr.prefixOrState &&
      pinCode.startsWith(lr.prefixOrState.trim())
  );
  if (matchedLocation) {
    baseFee = Number(matchedLocation.fee);
    estimatedDays = Number(matchedLocation.estimatedDays) || estimatedDays;
  }

  const extraWeight = Math.max(0, totalWeightKg - cfg.freeWeightLimitKg);
  const weightSurcharge =
    cfg.weightChargePerKg > 0
      ? Math.ceil(extraWeight) * cfg.weightChargePerKg
      : 0;

  const shippingFee =
    freeShipping || subtotal >= cfg.freeShippingThreshold
      ? 0
      : Number((baseFee + weightSurcharge).toFixed(2));

  const eta = new Date();
  eta.setDate(eta.getDate() + estimatedDays);

  return {
    serviceable: true,
    pinCode,
    estimatedDays,
    estimatedDeliveryDate: eta.toISOString(),
    codAvailable: cfg.codEnabled && subtotal <= cfg.codMaxOrderAmount,
    shippingFee,
  };
}
