import React, { useState, useEffect, useMemo } from "react";
import {
  Activity,
  Search,
  Plus,
  Pause,
  Play,
  X,
  Server,
  Wifi,
  AlertTriangle,
  CheckCircle2,
  Clock,
  RefreshCw,
  ArrowUpRight,
  SlidersHorizontal
} from "lucide-react";
import {
  AreaChart,
  Area,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid
} from "recharts";
import { useKumaGrid } from "../hooks/useKumaGrid";

const INITIAL_SITES = [
  { id: "1", name: "DCI - ICON", ip: "10.10.1.10", sid: "SID-ICON-001", uptime: 100, rtt: 72, threshold: 500, profile: "spike-low" },
  { id: "2", name: "Kantor Pusat - ICON", ip: "10.10.1.1", sid: "SID-ICON-002", uptime: 100, rtt: 964, threshold: 500, profile: "high" },
  { id: "3", name: "KC A YANI - ICON", ip: "10.10.2.1", sid: "SID-ICON-003", uptime: 100, rtt: 975, threshold: 500, profile: "high" },
  { id: "4", name: "KC AMUNTAI - ICON", ip: "10.10.3.1", sid: "SID-ICON-004", uptime: 100, rtt: 43, threshold: 500, profile: "flat-low" },
  { id: "5", name: "KC BANJARBARU - ICON", ip: "10.10.4.1", sid: "SID-ICON-005", uptime: 100, rtt: 88, threshold: 500, profile: "spike-low" },
  { id: "6", name: "KC BARABAI - ICON", ip: "10.10.5.1", sid: "SID-ICON-006", uptime: 100, rtt: 974, threshold: 500, profile: "high" },
  { id: "7", name: "KC BATULICIN - ICON", ip: "10.10.6.1", sid: "SID-ICON-007", uptime: 100, rtt: 41, threshold: 500, profile: "flat-low" },
  { id: "8", name: "KC JAKARTA - ICON", ip: "10.10.7.1", sid: "SID-ICON-008", uptime: 100, rtt: 944, threshold: 500, profile: "high" },
  { id: "9", name: "KC KANDANGAN - ICON", ip: "10.10.8.1", sid: "SID-ICON-009", uptime: 100, rtt: 40, threshold: 500, profile: "flat-low" },
  { id: "10", name: "KC KOTABARU - ICON", ip: "10.10.9.1", sid: "SID-ICON-010", uptime: 100, rtt: 963, threshold: 500, profile: "high" },
  { id: "11", name: "KC MARABAHAN - ICON", ip: "10.10.10.1", sid: "SID-ICON-011", uptime: 100, rtt: 42, threshold: 500, profile: "flat-low" },
  { id: "12", name: "KC MARTAPURA - ICON", ip: "10.10.11.1", sid: "SID-ICON-012", uptime: 100, rtt: 87, threshold: 500, profile: "spike-low" },
  { id: "13", name: "KC PARINGIN - ICON", ip: "10.10.12.1", sid: "SID-ICON-013", uptime: 100, rtt: 970, threshold: 500, profile: "high" },
  { id: "14", name: "KC PELAIHARI - ICON", ip: "10.10.13.1", sid: "SID-ICON-014", uptime: 100, rtt: 969, threshold: 500, profile: "high" },
  { id: "15", name: "KC RANTAU - ICON", ip: "10.10.14.1", sid: "SID-ICON-015", uptime: 100, rtt: 93, threshold: 500, profile: "spike-low" },
  { id: "16", name: "KC TANJUNG - ICON", ip: "10.10.15.1", sid: "SID-ICON-016", uptime: 100, rtt: 46, threshold: 500, profile: "flat-low" },
  { id: "17", name: "KCP ALABIO - ICON", ip: "10.10.16.1", sid: "SID-ICON-017", uptime: 100, rtt: 962, threshold: 500, profile: "high" },
  { id: "18", name: "KCP ANGSANA - ICON", ip: "10.10.17.1", sid: "SID-ICON-018", uptime: 100, rtt: 42, threshold: 500, profile: "flat-low" },
  { id: "19", name: "KCP ANJIR PASAR - ICON", ip: "10.10.18.1", sid: "SID-ICON-019", uptime: 99.9, rtt: 41, threshold: 500, profile: "flat-low" },
  { id: "20", name: "KCP ASAM ASAM - ICON", ip: "10.10.19.1", sid: "SID-ICON-020", uptime: 100, rtt: 969, threshold: 500, profile: "high" },
  { id: "21", name: "KCP BANTIM - ICON", ip: "10.10.20.1", sid: "SID-ICON-021", uptime: 99.34, rtt: 978, threshold: 500, profile: "high-drop" },
  { id: "22", name: "KCP BATI BATI - ICON", ip: "10.10.21.1", sid: "SID-ICON-022", uptime: 100, rtt: 88, threshold: 500, profile: "spike-low" },
  { id: "23", name: "KCP BINUANG - ICON", ip: "10.10.22.1", sid: "SID-ICON-023", uptime: 100, rtt: 91, threshold: 500, profile: "spike-low" },
  { id: "24", name: "KCP BIRAYANG - ICON", ip: "10.10.23.1", sid: "SID-ICON-024", uptime: 100, rtt: 97, threshold: 500, profile: "spike-low" },
  { id: "25", name: "KCP DISPENDA - ICON", ip: "10.10.24.1", sid: "SID-ICON-025", uptime: 100, rtt: 90, threshold: 500, profile: "spike-low" },
  { id: "26", name: "KCP Gambut - ICON", ip: "10.10.25.1", sid: "SID-ICON-026", uptime: 100, rtt: 38, threshold: 500, profile: "flat-low" },
  { id: "27", name: "KCP GATSU - ICON", ip: "10.10.26.1", sid: "SID-ICON-027", uptime: 100, rtt: 90, threshold: 500, profile: "spike-low" },
  { id: "28", name: "KCP GUBERNUR - ICON", ip: "10.10.27.1", sid: "SID-ICON-028", uptime: 100, rtt: 92, threshold: 500, profile: "spike-low" }
];

const generateInitialHistory = (baseRtt, profile, points = 36) => {
  const now = Date.now();
  return Array.from({ length: points }, (_, i) => {
    const t = new Date(now - (points - 1 - i) * 5000);
    const timeLabel = t.toLocaleTimeString("id-ID", {
      hour12: false,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });
    let val = baseRtt;
    let drop = false;

    if (profile === "flat-low") {
      val = Math.max(15, Math.round(baseRtt + (Math.random() - 0.5) * 10));
    } else if (profile === "spike-low") {
      val = i < points * 0.72
        ? Math.round(28 + Math.random() * 14)
        : Math.round(baseRtt * (0.65 + Math.random() * 0.7));
    } else if (profile === "high" || profile === "high-drop") {
      val = i < points * 0.72
        ? Math.round(45 + Math.random() * 25)
        : Math.round(baseRtt * (0.72 + Math.random() * 0.45));
      if (profile === "high-drop" && i === points - 6) drop = true;
    }

    return { time: timeLabel, rtt: val, drop };
  });
};

const getSiteStatus = (site) => {
  if (site.status === "down") return "warning";
  if (site.rtt >= site.threshold) return "high";
  return "healthy";
};

const MiniSparkline = ({ data, isWarning, siteId }) => {
  const width = 200;
  const height = 46;
  const maxVal = Math.max(...data.map((d) => d.rtt), 100) * 1.12;
  const minVal = 0;

  const points = data.map((d, i) => {
    const x = (i / (data.length - 1 || 1)) * width;
    const y = height - ((d.rtt - minVal) / (maxVal - minVal || 1)) * (height - 6) - 2;
    return { x, y, drop: d.drop };
  });

  const linePath = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
  const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`;

  const strokeColor = isWarning ? "#a3e635" : "#10b981";
  const fillStart = isWarning ? "rgba(132, 204, 22, 0.28)" : "rgba(16, 185, 129, 0.28)";
  const fillEnd = "rgba(16, 185, 129, 0.02)";
  const gradId = `spark-grad-${String(siteId).replace(/[^a-zA-Z0-9_-]/g, "")}`;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-11 overflow-visible" preserveAspectRatio="none">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={fillStart} />
          <stop offset="100%" stopColor={fillEnd} />
        </linearGradient>
      </defs>
      {points.map((p, idx) =>
        p.drop ? (
          <line
            key={`drop-${idx}`}
            x1={p.x}
            y1={0}
            x2={p.x}
            y2={height}
            stroke="#ef4444"
            strokeWidth="1.5"
            strokeOpacity="0.85"
          />
        ) : null
      )}
      <path d={areaPath} fill={`url(#${gradId})`} />
      <path d={linePath} fill="none" stroke={strokeColor} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

export default function NetworkMonitor() {
  const { items, stale, updatedAt, error, refresh } = useKumaGrid(20000);

  const [sites, setSites] = useState(() =>
    INITIAL_SITES.map((s) => ({
      ...s,
      status: s.uptime < 99.5 ? "down" : "up",
      history: generateInitialHistory(s.rtt, s.profile),
      packetLoss: s.uptime < 99.5 ? 0.66 : s.uptime < 100 ? 0.1 : 0.0
    }))
  );
  const [customSites, setCustomSites] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [isLive, setIsLive] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(() =>
    new Date().toLocaleTimeString("id-ID", { hour12: false })
  );
  const [selectedSiteId, setSelectedSiteId] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newSite, setNewSite] = useState({ name: "", ip: "", sid: "", threshold: 500 });
  const [formError, setFormError] = useState("");

  // Sinkronkan data live dari proxy Uptime Kuma bila tersedia
  useEffect(() => {
    if (!items || items.length === 0) return;
    const timeLabel = (updatedAt || new Date()).toLocaleTimeString("id-ID", {
      hour12: false,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });

    setSites((prevSites) => {
      const prevMap = new Map(prevSites.map((s) => [String(s.id), s]));
      return items.map((item, idx) => {
        const key = String(item.id ?? idx);
        const existing = prevMap.get(key);
        const rtt = typeof item.latencyMs === "number" ? item.latencyMs : existing?.rtt ?? 0;
        const uptime = typeof item.uptime === "number" ? item.uptime : item.status === "up" ? 100 : 98.5;
        const profile = existing?.profile || (rtt >= 500 ? "high" : "flat-low");
        const baseHistory = existing?.history || generateInitialHistory(rtt, profile);
        const nextHistory = [
          ...baseHistory.slice(1),
          { time: timeLabel, rtt, drop: item.status !== "up" }
        ];

        return {
          id: key,
          name: item.name || existing?.name || key,
          ip: item.group || existing?.ip || "IP-VPN / Kuma",
          sid: existing?.sid || `KUMA-${key}`,
          uptime,
          rtt,
          threshold: existing?.threshold ?? 500,
          status: item.status === "up" ? "up" : "down",
          profile,
          packetLoss: item.status === "up" ? (uptime < 100 ? 0.1 : 0) : 1.0,
          history: nextHistory
        };
      });
    });
    setLastUpdated(timeLabel);
  }, [items, updatedAt]);

  // Simulasi jitter untuk site manual saat Live aktif
  useEffect(() => {
    if (!isLive || customSites.length === 0) return;
    const timer = setInterval(() => {
      const timeLabel = new Date().toLocaleTimeString("id-ID", {
        hour12: false,
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit"
      });
      setCustomSites((prev) =>
        prev.map((s) => {
          const nextRtt = Math.max(12, Math.round(s.rtt + (Math.random() - 0.5) * 14));
          return {
            ...s,
            rtt: nextRtt,
            history: [...s.history.slice(1), { time: timeLabel, rtt: nextRtt, drop: false }]
          };
        })
      );
    }, 5000);
    return () => clearInterval(timer);
  }, [isLive, customSites.length]);

  const allSites = useMemo(() => [...customSites, ...sites], [customSites, sites]);

  const stats = useMemo(() => {
    let healthy = 0;
    let high = 0;
    let warning = 0;
    allSites.forEach((s) => {
      const st = getSiteStatus(s);
      if (st === "healthy") healthy++;
      else if (st === "high") high++;
      else warning++;
    });
    return { total: allSites.length, healthy, high, warning };
  }, [allSites]);

  const filteredSites = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allSites.filter((site) => {
      const matchSearch =
        !q ||
        site.name.toLowerCase().includes(q) ||
        String(site.ip).toLowerCase().includes(q);
      const matchFilter = filter === "all" || getSiteStatus(site) === filter;
      return matchSearch && matchFilter;
    });
  }, [allSites, search, filter]);

  const selectedSite = useMemo(
    () => allSites.find((s) => String(s.id) === String(selectedSiteId)) || null,
    [allSites, selectedSiteId]
  );

  const detailMetrics = useMemo(() => {
    if (!selectedSite || !selectedSite.history?.length) return { min: 0, avg: 0, max: 0 };
    const values = selectedSite.history.map((d) => d.rtt);
    return {
      min: Math.min(...values),
      max: Math.max(...values),
      avg: Math.round(values.reduce((a, b) => a + b, 0) / values.length)
    };
  }, [selectedSite]);

  const handleToggleLive = () => {
    setIsLive((prev) => {
      const next = !prev;
      if (next) refresh();
      return next;
    });
  };

  const handleAddSite = (e) => {
    e.preventDefault();
    if (!newSite.name.trim() || !newSite.ip.trim()) {
      setFormError("Nama site dan Host/IP wajib diisi.");
      return;
    }
    const thresholdNum = Number(newSite.threshold) || 500;
    const baseRtt = Math.round(28 + Math.random() * 45);
    const created = {
      id: `custom-${Date.now()}`,
      name: newSite.name.trim(),
      ip: newSite.ip.trim(),
      sid: newSite.sid.trim() || `SID-CUSTOM-${Math.floor(100 + Math.random() * 900)}`,
      uptime: 100,
      rtt: baseRtt,
      threshold: thresholdNum,
      status: "up",
      profile: "flat-low",
      packetLoss: 0,
      history: generateInitialHistory(baseRtt, "flat-low")
    };
    setCustomSites((prev) => [created, ...prev]);
    setNewSite({ name: "", ip: "", sid: "", threshold: 500 });
    setFormError("");
    setShowAddModal(false);
  };

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-100 font-sans selection:bg-emerald-500/30 selection:text-emerald-200">
      <header className="sticky top-0 z-30 border-b border-[#283548] bg-[#0f172a]/90 backdrop-blur-md">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-4 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                <Activity className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-lg sm:text-xl font-bold tracking-tight text-white">
                  Network Uptime &amp; Latency Monitor
                </h1>
                <p className="text-xs text-slate-400 flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    Terakhir diperbarui: <span className="text-slate-300 font-mono">{lastUpdated}</span>
                  </span>
                  {stale && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-semibold">
                      STALE
                    </span>
                  )}
                  {error && <span className="text-rose-400">Fallback: {error}</span>}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                onClick={handleToggleLive}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                  isLive
                    ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20"
                    : "bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700"
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${isLive ? "bg-emerald-400 animate-pulse" : "bg-slate-500"}`} />
                <span>{isLive ? "Live • 20s" : "Paused"}</span>
                {isLive ? <Pause className="w-3.5 h-3.5 ml-0.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
              </button>

              <button
                onClick={() => setShowAddModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition-colors shadow-sm cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Tambah Site
              </button>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 text-xs">
              <div className="px-3 py-1.5 rounded-lg bg-[#172133] border border-[#283548] flex items-center justify-between gap-2.5">
                <span className="text-slate-400">Total Sites</span>
                <span className="font-bold text-white">{stats.total}</span>
              </div>
              <div className="px-3 py-1.5 rounded-lg bg-[#172133] border border-[#283548] flex items-center justify-between gap-2.5">
                <span className="text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Normal
                </span>
                <span className="font-bold text-emerald-300">{stats.healthy}</span>
              </div>
              <div className="px-3 py-1.5 rounded-lg bg-[#172133] border border-[#283548] flex items-center justify-between gap-2.5">
                <span className="text-amber-400 flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" /> High Latency
                </span>
                <span className="font-bold text-amber-300">{stats.high}</span>
              </div>
              <div className="px-3 py-1.5 rounded-lg bg-[#172133] border border-[#283548] flex items-center justify-between gap-2.5">
                <span className="text-orange-400 flex items-center gap-1">
                  <Wifi className="w-3.5 h-3.5" /> Down/Warning
                </span>
                <span className="font-bold text-orange-300">{stats.warning}</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari nama site atau IP..."
                  className="w-full sm:w-56 pl-9 pr-3 py-1.5 rounded-lg bg-[#172133] border border-[#283548] text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500/60"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto">
                {[
                  { id: "all", label: "All" },
                  { id: "healthy", label: "Healthy" },
                  { id: "high", label: "High Latency" },
                  { id: "warning", label: "Warning" }
                ].map((pill) => (
                  <button
                    key={pill.id}
                    onClick={() => setFilter(pill.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap border transition-colors cursor-pointer ${
                      filter === pill.id
                        ? "bg-slate-100 text-slate-900 border-slate-100"
                        : "bg-[#172133] text-slate-300 border-[#283548] hover:border-slate-500"
                    }`}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-[1600px] mx-auto px-4 sm:px-6 py-5">
        {filteredSites.length === 0 ? (
          <div className="text-center py-20 bg-[#172133] border border-[#283548] rounded-xl">
            <SlidersHorizontal className="w-8 h-8 text-slate-500 mx-auto mb-2" />
            <p className="text-sm text-slate-300 font-medium">Tidak ada site yang sesuai dengan filter atau pencarian.</p>
            <button
              onClick={() => {
                setSearch("");
                setFilter("all");
              }}
              className="mt-3 text-xs text-emerald-400 hover:underline cursor-pointer"
            >
              Reset Filter
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {filteredSites.map((site) => {
              const status = getSiteStatus(site);
              const isAmber = status === "high" || status === "warning";
              const uptimeFormatted = site.uptime === 100 ? "100%" : `${Number(site.uptime).toFixed(2)}%`;

              return (
                <button
                  key={site.id}
                  onClick={() => setSelectedSiteId(site.id)}
                  className="group text-left bg-[#172133] hover:bg-[#1e293b] border border-[#283548] hover:border-slate-600 rounded-xl p-3.5 transition-all duration-150 flex flex-col justify-between gap-2.5 cursor-pointer"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-tight ${
                          isAmber ? "bg-[#f59e0b] text-slate-950" : "bg-[#10b981] text-slate-950"
                        }`}
                      >
                        {uptimeFormatted}
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-slate-600 group-hover:text-slate-300 transition-colors" />
                    </div>
                    <h2 className="text-sm font-bold text-white tracking-tight truncate">{site.name}</h2>
                  </div>

                  <div className="flex items-end gap-2.5 pt-1">
                    <div className="flex-1 min-w-0">
                      <MiniSparkline data={site.history} isWarning={isAmber} siteId={site.id} />
                    </div>
                    <div className={`text-xs font-bold font-mono whitespace-nowrap pb-0.5 ${isAmber ? "text-amber-400" : "text-sky-400"}`}>
                      {site.rtt} ms
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </main>

      {selectedSite && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={() => setSelectedSiteId(null)}
        >
          <div
            className="w-full max-w-2xl bg-[#111827] border border-[#283548] rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between p-5 border-b border-[#283548] bg-[#172133]">
              <div>
                <div className="flex items-center gap-2.5 mb-1.5">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                      getSiteStatus(selectedSite) === "healthy" ? "bg-[#10b981] text-slate-950" : "bg-[#f59e0b] text-slate-950"
                    }`}
                  >
                    {selectedSite.uptime === 100 ? "100%" : `${Number(selectedSite.uptime).toFixed(2)}%`} Uptime
                  </span>
                  <span className="text-xs font-mono text-slate-400">{selectedSite.sid}</span>
                </div>
                <h3 className="text-lg font-bold text-white">{selectedSite.name}</h3>
                <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5 font-mono">
                  <Server className="w-3.5 h-3.5 text-slate-500" />
                  Host / Grup: <span className="text-slate-200">{selectedSite.ip}</span>
                </p>
              </div>
              <button
                onClick={() => setSelectedSiteId(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-xl bg-[#172133] border border-[#283548]">
                  <p className="text-[11px] text-slate-400 mb-1">RTT Saat Ini</p>
                  <p className={`text-lg font-bold font-mono ${selectedSite.rtt >= selectedSite.threshold ? "text-amber-400" : "text-sky-400"}`}>
                    {selectedSite.rtt} ms
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-[#172133] border border-[#283548]">
                  <p className="text-[11px] text-slate-400 mb-1">Min / Avg / Max</p>
                  <p className="text-sm font-bold font-mono text-slate-100 mt-1">
                    {detailMetrics.min} / {detailMetrics.avg} / {detailMetrics.max} ms
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-[#172133] border border-[#283548]">
                  <p className="text-[11px] text-slate-400 mb-1">Packet Loss</p>
                  <p className="text-lg font-bold font-mono text-slate-100">
                    {Number(selectedSite.packetLoss || 0).toFixed(2)}%
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-[#172133] border border-[#283548]">
                  <p className="text-[11px] text-slate-400 mb-1">Threshold</p>
                  <p className="text-lg font-bold font-mono text-emerald-400">{selectedSite.threshold} ms</p>
                </div>
              </div>

              <div className="bg-[#172133] border border-[#283548] rounded-xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                    <RefreshCw className={`w-3.5 h-3.5 text-emerald-400 ${isLive ? "animate-spin" : ""}`} style={{ animationDuration: "6s" }} />
                    Riwayat Latensi
                  </span>
                  <span className="text-[11px] text-slate-400">Polling: 20 detik</span>
                </div>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={selectedSite.history} margin={{ top: 5, right: 10, left: -18, bottom: 0 }}>
                      <defs>
                        <linearGradient id="modalRttGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={selectedSite.rtt >= selectedSite.threshold ? "#a3e635" : "#10b981"} stopOpacity={0.35} />
                          <stop offset="95%" stopColor={selectedSite.rtt >= selectedSite.threshold ? "#a3e635" : "#10b981"} stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#283548" vertical={false} />
                      <XAxis dataKey="time" tick={{ fill: "#64748b", fontSize: 10 }} axisLine={{ stroke: "#283548" }} tickLine={false} minTickGap={25} />
                      <YAxis tick={{ fill: "#64748b", fontSize: 10 }} axisLine={{ stroke: "#283548" }} tickLine={false} unit="ms" />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#0f172a",
                          borderColor: "#334155",
                          borderRadius: "8px",
                          fontSize: "12px",
                          color: "#f8fafc"
                        }}
                        formatter={(val) => [`${val} ms`, "RTT"]}
                      />
                      <Area
                        type="monotone"
                        dataKey="rtt"
                        stroke={selectedSite.rtt >= selectedSite.threshold ? "#a3e635" : "#10b981"}
                        strokeWidth={2}
                        fill="url(#modalRttGrad)"
                        isAnimationActive={false}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={() => setShowAddModal(false)}
        >
          <div
            className="w-full max-w-md bg-[#111827] border border-[#283548] rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-4 border-b border-[#283548] bg-[#172133]">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-emerald-400" />
                Tambah Site Monitoring Baru
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddSite} className="p-5 space-y-4">
              {formError && (
                <div className="p-2.5 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-300">
                  {formError}
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Nama Site</label>
                <input
                  type="text"
                  placeholder="Contoh: KCP SUNGAI DANAU - ICON"
                  value={newSite.name}
                  onChange={(e) => setNewSite({ ...newSite, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#172133] border border-[#283548] text-sm text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Host / IP Address</label>
                <input
                  type="text"
                  placeholder="Contoh: 10.10.28.1"
                  value={newSite.ip}
                  onChange={(e) => setNewSite({ ...newSite, ip: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#172133] border border-[#283548] text-sm font-mono text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Circuit SID (Opsional)</label>
                  <input
                    type="text"
                    placeholder="SID-ICON-099"
                    value={newSite.sid}
                    onChange={(e) => setNewSite({ ...newSite, sid: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#172133] border border-[#283548] text-sm font-mono text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Threshold (ms)</label>
                  <input
                    type="number"
                    min="50"
                    value={newSite.threshold}
                    onChange={(e) => setNewSite({ ...newSite, threshold: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#172133] border border-[#283548] text-sm font-mono text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-800 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                >
                  Simpan Site
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

