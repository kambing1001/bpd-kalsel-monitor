import { useCallback, useEffect, useRef, useState } from "react";
import { fetchKumaGrid } from "../services/kumaGrid";

export function useKumaGrid(intervalMs = 20000) {
  const [items, setItems] = useState([]);
  const [stale, setStale] = useState(false);
  const [updatedAt, setUpdatedAt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const controllerRef = useRef(null);

  const load = useCallback(async ({ silent = false } = {}) => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;

    if (!silent) setLoading(true);

    try {
      const result = await fetchKumaGrid({ signal: controller.signal });
      setItems(result.items);
      setStale(result.stale);
      setUpdatedAt(result.updatedAt);
      setError(null);
    } catch (err) {
      if (err.name === "AbortError") return;
      setError(err.message || "Gagal terhubung ke proxy Kuma");
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load({ silent: false });
    const timer = setInterval(() => load({ silent: true }), intervalMs);

    return () => {
      clearInterval(timer);
      controllerRef.current?.abort();
    };
  }, [load, intervalMs]);

  return {
    items,
    stale,
    updatedAt,
    loading,
    error,
    refresh: () => load({ silent: false }),
  };
}
