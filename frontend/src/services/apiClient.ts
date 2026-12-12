import type { ApiResponse } from "@/types";
import { env } from "@/utils";

function getCookieValue(name: string): string | undefined {
  if (typeof document === "undefined") {
    return undefined;
  }
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.split("=")[1]) : undefined;
}

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly errors: Array<{ field?: string; message: string; code?: string }>;

  constructor(
    message: string,
    status: number,
    errors: Array<{ field?: string; message: string; code?: string }> = []
  ) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

let inFlightRefresh: Promise<boolean> | null = null;

async function tryRefreshSession(): Promise<boolean> {
  // Refreshing needs the CSRF cookie issued at sign-in, so guests can skip it
  if (!getCookieValue("csrf_token")) {
    return false;
  }

  if (inFlightRefresh) {
    return inFlightRefresh;
  }

  inFlightRefresh = (async () => {
    try {
      const csrfToken = getCookieValue("csrf_token");
      const res = await fetch(`${env.apiBaseUrl}/auth/refresh`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          ...(csrfToken ? { "X-CSRF-Token": csrfToken } : {}),
        },
      });
      return res.ok;
    } catch {
      return false;
    } finally {
      inFlightRefresh = null;
    }
  })();

  return inFlightRefresh;
}

/**
 * Fetch wrapper configured with backend API base URL, HttpOnly cookies, and CSRF header.
 * Automatically refreshes expired access tokens once on 401 before failing.
 */
export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  hasRetried = false
): Promise<T> {
  const url = `${env.apiBaseUrl}${path}`;
  const method = (options.method ?? "GET").toUpperCase();
  const csrfToken =
    method !== "GET" && method !== "HEAD"
      ? getCookieValue("csrf_token")
      : undefined;

  const response = await fetch(url, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(csrfToken ? { "X-CSRF-Token": csrfToken } : {}),
      ...options.headers,
    },
  });

  if (
    response.status === 401 &&
    !hasRetried &&
    !path.startsWith("/auth/login") &&
    !path.startsWith("/auth/admin/login") &&
    !path.startsWith("/auth/register") &&
    !path.startsWith("/auth/refresh")
  ) {
    const refreshed = await tryRefreshSession();
    if (refreshed) {
      return apiRequest<T>(path, options, true);
    }
  }

  const payload = (await response.json().catch(() => null)) as ApiResponse<unknown> | null;

  if (!response.ok) {
    // Name the rejected fields, so a failed save says what to fix
    const details =
      response.status === 400
        ? (payload?.errors ?? [])
            .map((e) => `${e.field?.split(".").pop() ?? ""} ${e.message}`.trim())
            .join("; ")
        : "";
    const message =
      payload?.message ?? `API request failed with status ${response.status}`;
    throw new ApiClientError(
      details && message === "Validation failed"
        ? `${message}: ${details}`
        : message,
      response.status,
      payload?.errors ?? []
    );
  }

  return payload as T;
}
