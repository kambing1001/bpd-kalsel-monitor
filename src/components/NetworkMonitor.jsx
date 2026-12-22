import { useMemo, useState } from "react";
import { useKumaGrid } from "../hooks/useKumaGrid";

export default function NetworkMonitor() {
  const { items, stale, updatedAt, loading, error, refresh } = useKumaGrid(20000);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // all | up | down

  const stats = useMemo(() => {
    const up = items.filter((m) => m.status === "up").length;
    const down = items.length - up;
    const avgLatency =
      items.length > 0
        ? Math.round(items.reduce((acc, m) => acc + (m.latencyMs || 0), 0) / items.length)
        : 0;
    return { total: items.length, up, down, avgLatency };
  }, [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((node) => {
      const matchStatus = statusFilter === "all" || node.status === statusFilter;
      const matchQuery =
        !q ||
        node.name.toLowerCase().includes(q) ||
        node.group.toLowerCase().includes(q);
      return matchStatus && matchQuery;
    });
  }, [items, query, statusFilter]);

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#0b1120",
        color: "#e2e8f0",
        padding: "1.5rem",
        fontFamily: "system-ui, -apple-system, sans-serif",
      }}
    >
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: "1rem",
          flexWrap: "wrap",
          alignItems: "center",
          marginBottom: "1.25rem",
          borderBottom: "1px solid #1e293b",
          paddingBottom: "1rem",
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: "1.35rem" }}>BPD Kalsel Network Monitor</h1>
          <div style={{ display: "flex", gap: "0.75rem", marginTop: "0.35rem", fontSize: "0.85rem", color: "#94a3b8" }}>
            <span>Total: <strong style={{ color: "#f8fafc" }}>{stats.total}</strong></span>
            <span>UP: <strong style={{ color: "#4ade80" }}>{stats.up}</strong></span>
            <span>DOWN: <strong style={{ color: "#f87171" }}>{stats.down}</strong></span>
            <span>Avg: <strong style={{ color: "#38bdf8" }}>{stats.avgLatency} ms</strong></span>
            {stale && (
              <span style={{ background: "#f59e0b", color: "#0f172a", padding: "1px 8px", borderRadius: "999px", fontWeight: 600 }}>
                STALE / CACHE
              </span>
            )}
          </div>
        </div>

        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center" }}>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari cabang / grup..."
            style={{
              background: "#111827",
              color: "#f8fafc",
              border: "1px solid #334155",
              borderRadius: "8px",
              padding: "0.45rem 0.75rem",
            }}
          />
          {["all", "up", "down"].map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setStatusFilter(mode)}
              style={{
                background: statusFilter === mode ? "#2563eb" : "#1e293b",
                color: "#f8fafc",
                border: "1px solid #334155",
                borderRadius: "8px",
                padding: "0.45rem 0.7rem",
                cursor: "pointer",
                textTransform: "uppercase",
                fontSize: "0.75rem",
              }}
            >
              {mode}
            </button>
          ))}
          <button
            type="button"
            onClick={refresh}
            style={{
              background: "#0f766e",
              color: "#f0fdfa",
              border: "none",
              borderRadius: "8px",
              padding: "0.45rem 0.8rem",
              cursor: "pointer",
              fontWeight: 600,
            }}
          >
            Refresh
          </button>
        </div>
      </header>

      {updatedAt && (
        <p style={{ margin: "0 0 1rem", fontSize: "0.8rem", color: "#64748b" }}>
          Terakhir diperbarui: {updatedAt.toLocaleTimeString("id-ID")} (polling 20s)
        </p>
      )}

      {loading && items.length === 0 && <p>Memuat data monitor...</p>}
      {error && <p style={{ color: "#f87171" }}>Error: {error}</p>}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))",
          gap: "0.75rem",
        }}
      >
        {filtered.map((node) => {
          const isUp = node.status === "up";
          return (
            <article
              key={node.id}
              style={{
                background: "#111827",
                border: `1px solid ${isUp ? "#14532d" : "#7f1d1d"}`,
                borderLeft: `4px solid ${isUp ? "#22c55e" : "#ef4444"}`,
                borderRadius: "10px",
                padding: "0.8rem",
                display: "flex",
                flexDirection: "column",
                gap: "0.35rem",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem" }}>
                <strong style={{ fontSize: "0.92rem", lineHeight: 1.25 }}>{node.name}</strong>
                <span
                  style={{
                    fontSize: "0.7rem",
                    fontWeight: 700,
                    padding: "2px 6px",
                    borderRadius: "999px",
                    background: isUp ? "rgba(34,197,94,0.15)" : "rgba(239,68,68,0.15)",
                    color: isUp ? "#4ade80" : "#f87171",
                    height: "fit-content",
                  }}
                >
                  {node.status.toUpperCase()}
                </span>
              </div>

              <small style={{ color: "#94a3b8" }}>{node.group}</small>

              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.82rem", marginTop: "0.2rem" }}>
                <span>Latency: <strong>{node.latencyMs} ms</strong></span>
                <span>Uptime: <strong>{node.uptime}%</strong></span>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
