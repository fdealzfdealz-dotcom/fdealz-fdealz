"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiClientError, apiRequest } from "@/services";
import type { ApiResponse } from "@/types";

/**
 * Rows behind a simple admin endpoint. Every change is followed by a reload, so
 * the list always shows what is stored in the database.
 */
export function useAdminCollection<T extends { id: string }>(path: string) {
  const [items, setItems] = useState<T[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** Returns false, with `error` set, when the action fails. */
  const run = useCallback(
    async (action?: () => Promise<unknown>): Promise<boolean> => {
      setBusy(true);
      setError(null);
      try {
        await action?.();
        const res = await apiRequest<ApiResponse<T[]>>(path);
        setItems(res.data ?? []);
        return true;
      } catch (err) {
        setError(err instanceof ApiClientError ? err.message : "Request failed");
        return false;
      } finally {
        setBusy(false);
      }
    },
    [path]
  );

  useEffect(() => {
    void run();
  }, [run]);

  const save = (id: string | null, body: Record<string, unknown>) =>
    run(() =>
      apiRequest(id ? `${path}/${id}` : path, {
        method: id ? "PATCH" : "POST",
        body: JSON.stringify(body),
      })
    );

  const remove = (id: string) =>
    run(() => apiRequest(`${path}/${id}`, { method: "DELETE" }));

  return { items, busy, error, run, save, remove };
}
