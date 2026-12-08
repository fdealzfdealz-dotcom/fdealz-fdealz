import { env } from "../../config/env";
import { AppError } from "../../utils/AppError";

interface CachedToken {
  token: string;
  expiresAt: number;
}

let tokenCache: CachedToken | null = null;
const TOKEN_TTL_MS = 9 * 24 * 60 * 60 * 1000; // 9 days (Shiprocket tokens expire in 10 days)

export function clearShiprocketTokenCache(): void {
  tokenCache = null;
}

async function authenticateShiprocket(): Promise<string> {
  if (!env.shiprocketEmail || !env.shiprocketPassword) {
    throw new AppError(
      "Shiprocket credentials are not configured. Set SHIPROCKET_EMAIL and SHIPROCKET_PASSWORD.",
      503,
      [{ message: "Shiprocket unconfigured", code: "SHIPROCKET_UNCONFIGURED" }]
    );
  }

  const response = await fetch(`${env.shiprocketApiUrl}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: env.shiprocketEmail,
      password: env.shiprocketPassword,
    }),
  });

  const data = (await response.json().catch(() => null)) as {
    token?: string;
    message?: string;
  } | null;

  if (!response.ok || !data?.token) {
    throw new AppError(
      data?.message ?? "Shiprocket authentication failed.",
      response.status === 401 || response.status === 403 ? 502 : response.status,
      [{ message: "Shiprocket auth error", code: "SHIPROCKET_AUTH_ERROR" }]
    );
  }

  tokenCache = {
    token: data.token,
    expiresAt: Date.now() + TOKEN_TTL_MS,
  };

  return data.token;
}

async function getValidToken(): Promise<string> {
  if (tokenCache && Date.now() < tokenCache.expiresAt) {
    return tokenCache.token;
  }
  return authenticateShiprocket();
}

async function shiprocketRequest<T>(
  path: string,
  options: RequestInit = {},
  retryOnAuth = true
): Promise<T> {
  const token = await getValidToken();
  const response = await fetch(`${env.shiprocketApiUrl}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  if (response.status === 401 && retryOnAuth) {
    clearShiprocketTokenCache();
    return shiprocketRequest<T>(path, options, false);
  }

  const data = (await response.json().catch(() => null)) as
    | (T & { message?: string })
    | null;

  if (!response.ok || !data) {
    throw new AppError(
      data?.message ?? `Shiprocket API error (${response.status}).`,
      502,
      [{ message: data?.message ?? "Provider error", code: "SHIPROCKET_API_ERROR" }]
    );
  }

  return data;
}

export const shiprocketClient = {
  checkServiceability(params: {
    pickupPostcode: string;
    deliveryPostcode: string;
    weightKg: number;
    cod: boolean;
  }) {
    const qs = new URLSearchParams({
      pickup_postcode: params.pickupPostcode,
      delivery_postcode: params.deliveryPostcode,
      weight: String(params.weightKg),
      cod: params.cod ? "1" : "0",
    });
    return shiprocketRequest<{
      status: number;
      data?: {
        available_courier_companies?: Array<{
          courier_company_id: number;
          courier_name: string;
          rate: number;
          etd: string;
          estimated_delivery_days: string;
        }>;
      };
    }>(`/courier/serviceability/?${qs.toString()}`, { method: "GET" });
  },

  createAdhocOrder(payload: Record<string, unknown>) {
    return shiprocketRequest<{
      order_id: number;
      shipment_id: number;
      status: string;
    }>("/orders/create/adhoc", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  assignAwb(shipmentId: number, courierId?: number) {
    return shiprocketRequest<{
      awb_assign_status: number;
      response?: {
        data?: {
          awb_code?: string;
          courier_company_id?: number;
          courier_name?: string;
        };
      };
    }>("/courier/assign/awb", {
      method: "POST",
      body: JSON.stringify({
        shipment_id: shipmentId,
        ...(courierId !== undefined && { courier_id: courierId }),
      }),
    });
  },

  generateLabel(shipmentIds: number[]) {
    return shiprocketRequest<{
      label_created: number;
      label_url?: string;
    }>("/courier/generate/label", {
      method: "POST",
      body: JSON.stringify({ shipment_id: shipmentIds }),
    });
  },

  requestPickup(shipmentIds: number[]) {
    return shiprocketRequest<{
      pickup_status: number;
      response?: {
        pickup_scheduled_date?: string;
        pickup_token_number?: string;
      };
    }>("/courier/generate/pickup", {
      method: "POST",
      body: JSON.stringify({ shipment_id: shipmentIds }),
    });
  },

  trackByAwb(awbCode: string) {
    return shiprocketRequest<{
      tracking_data?: {
        track_status?: number;
        shipment_status?: number;
        track_url?: string;
        shipment_track?: Array<{
          current_status?: string;
          courier_name?: string;
          edd?: string;
        }>;
        shipment_track_activities?: Array<{
          date: string;
          status: string;
          activity: string;
          location: string;
        }>;
      };
    }>(`/courier/track/awb/${encodeURIComponent(awbCode)}`, { method: "GET" });
  },

  cancelOrder(shiprocketOrderIds: number[]) {
    return shiprocketRequest<{
      status: number;
      message?: string;
    }>("/orders/cancel", {
      method: "POST",
      body: JSON.stringify({ ids: shiprocketOrderIds }),
    });
  },
};
