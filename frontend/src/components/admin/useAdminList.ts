"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiClientError, apiRequest } from "@/services";
import type { ApiResponse } from "@/types";

export interface ListPage {
  page: number;
  total: number;
  totalPages: number;
}

const PAGE_SIZE = "20";

/**
 * One page of a paginated admin endpoint. Every change made through `act` is
 * followed by a reload, so the list always shows what is stored in the database.
 */
export function useAdminList<T>(
  path: string,
  filters: Record<string, string> = {}
) {
  const query = new URLSearchParams(
    Object.entries(filters).filter(([, value]) => value)
  ).toString();

  const [items, setItems] = useState<T[]>([]);
  const [pagination, setPagination] = useState<ListPage | null>(null);
  const [position, setPosition] = useState({ query, page: 1 });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const latest = useRef(0);

  // A new search starts at the first page again
  const page = position.query === query ? position.page : 1;

  const load = useCallback(async () => {
    const request = ++latest.current;
    setLoading(true);
    try {
      const params = new URLSearchParams(query);
      params.set("limit", PAGE_SIZE);
      params.set("page", String(page));
      const { data } = await apiRequest<
        ApiResponse<{ items: T[]; pagination: ListPage }>
      >(`${path}?${params.toString()}`);
      if (request !== latest.current) return;
      // Deleting the last row of the last page leaves that page empty
      if (data && data.items.length === 0 && page > 1) {
        setPosition({ query, page: Math.max(1, data.pagination.totalPages) });
        return;
      }
      setItems(data?.items ?? []);
      setPagination(data?.pagination ?? null);
    } catch (err) {
      if (request !== latest.current) return;
      setError(
        err instanceof ApiClientError ? err.message : "The list could not be loaded."
      );
    } finally {
      if (request === latest.current) setLoading(false);
    }
  }, [path, query, page]);

  useEffect(() => {
    void load();
  }, [load]);

  /** Returns false, with `error` set, when the action fails. */
  async function act(
    action: () => Promise<unknown>,
    success: string
  ): Promise<boolean> {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await action();
      await load();
      setNotice(success);
      return true;
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "That did not work. Please try again."
      );
      return false;
    } finally {
      setBusy(false);
    }
  }

  return {
    items,
    pagination,
    loading,
    busy,
    error,
    notice,
    act,
    setPage: (next: number) => setPosition({ query, page: next }),
  };
}
