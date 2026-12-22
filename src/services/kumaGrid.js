export const KUMA_GRID_URL =
  import.meta.env?.VITE_KUMA_GRID_URL ||
  "http://141.11.160.130:30030/api/kuma-grid";

export async function fetchKumaGrid({ signal, url = KUMA_GRID_URL } = {}) {
  const res = await fetch(url, {
    signal,
    cache: "no-store",
    headers: { Accept: "application/json" },
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }

  const data = await res.json();
  const items = Array.isArray(data?.items)
    ? data.items.map((item) => ({
        id: item.id,
        name: item.name ?? String(item.id),
        group: item.group ?? "Default",
        status: item.status === "up" ? "up" : "down",
        latencyMs: typeof item.latencyMs === "number" ? item.latencyMs : 0,
        uptime: typeof item.uptime === "number" ? item.uptime : 0,
        history: Array.isArray(item.history) ? item.history : [],
      }))
    : [];

  return {
    items,
    stale: Boolean(data?.stale),
    updatedAt: new Date(),
  };
}
