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

/**
 * Fetch wrapper configured with backend API base URL, HttpOnly cookies, and CSRF header.
 */
export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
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

  const payload = (await response.json().catch(() => null)) as ApiResponse<unknown> | null;

  if (!response.ok) {
    throw new ApiClientError(
      payload?.message ?? `API request failed with status ${response.status}`,
      response.status,
      payload?.errors ?? []
    );
  }

  return payload as T;
}
