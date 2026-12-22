import React, { useState, useEffect, useMemo, useCallback } from 'react';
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
  SlidersHorizontal,
  XCircle
} from 'lucide-react';
import {
  AreaChart,
  Area,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid
} from 'recharts';

const DEFAULT_KUMA_GRID_URL =
  'https://variance-carlos-static-leading.trycloudflare.com/api/kuma-grid';
const API_URL = import.meta.env.VITE_KUMA_GRID_URL || DEFAULT_KUMA_GRID_URL;
const POLL_INTERVAL_MS = 20000;
const SLA_WARNING_THRESHOLD = 99.5;

const getSiteStatus = (site) => {
  if (site.status === 'down') return 'down';
  if (site.uptime < SLA_WARNING_THRESHOLD) return 'warning';
  if (site.rtt >= site.threshold) return 'high';
  return 'healthy';
};

const normalizeKumaItems = (payload, prevByKey) => {
  const items = Array.isArray(payload?.items) ? payload.items : [];
  const nowLabel = new Date().toLocaleTimeString('id-ID', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });

  return items.map((item, idx) => {
    const id = String(item.id ?? idx + 1);
    const name = String(item.name ?? `Node ${id}`).trim();
    const prev = prevByKey.get(id) || prevByKey.get(name);
    const rawHistory = Array.isArray(item.history) ? item.history : [];

    const history =
      rawHistory.length > 0
        ? rawHistory.map((val, i) => ({
            time: i === rawHistory.length - 1 ? nowLabel : `-${rawHistory.length - 1 - i}x`,
            rtt: Number(val) || 0,
            drop: item.status === 'down' && i === rawHistory.length - 1
          }))
        : prev?.history?.length
          ? [
              ...prev.history.slice(1),
              {
                time: nowLabel,
                rtt: Number(item.latencyMs) || 0,
                drop: item.status === 'down'
              }
            ]
          : [{ time: nowLabel, rtt: Number(item.latencyMs) || 0, drop: item.status === 'down' }];

    const uptime = Number(item.uptime ?? (item.status === 'down' ? 0 : 100));
    const rtt = Number(item.latencyMs ?? 0);

    return {
      id,
      name,
      group: item.group || 'Layanan',
      ip: prev?.ip || `SID-${id}`,
      sid: prev?.sid || `KUMA-${id}`,
      status: item.status || 'up',
      uptime,
      rtt,
      threshold: prev?.threshold ?? 500,
      packetLoss: item.status === 'down' ? 100 : Math.max(0, Number((100 - uptime).toFixed(2))),
      history,
      isCustom: false
    };
  });
};

const MiniSparkline = ({ data, status, siteId }) => {
  const width = 200;
  const height = 46;
  const safeData = data.length > 1 ? data : [{ rtt: 0, drop: false }, { rtt: 0, drop: false }];
  const maxVal = Math.max(...safeData.map((d) => d.rtt), 100) * 1.12;

  const points = safeData.map((d, i) => {
    const x = (i / (safeData.length - 1)) * width;
    const y = height - (d.rtt / (maxVal || 1)) * (height - 6) - 2;
    return { x, y, drop: d.drop };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`;

  const strokeColor =
    status === 'down'
      ? '#ef4444'
      : status === 'warning' || status === 'high'
        ? '#f59e0b'
        : '#10b981';
  const fillStart =
    status === 'down'
      ? 'rgba(239, 68, 68, 0.25)'
      : status === 'warning' || status === 'high'
        ? 'rgba(245, 158, 11, 0.28)'
        : 'rgba(16, 185, 129, 0.28)';
  const gradId = `spark-grad-${siteId}`;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-11 overflow-visible" preserveAspectRatio="none">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={fillStart} />
          <stop offset="100%" stopColor="rgba(15, 23, 42, 0.02)" />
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
      <path
        d={linePath}
        fill="none"
        stroke={strokeColor}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export default function App() {
  const [kumaSites, setKumaSites] = useState([]);
  const [customSites, setCustomSites] = useState([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [isLive, setIsLive] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [lastUpdated, setLastUpdated] = useState('-');
  const [selectedSiteId, setSelectedSiteId] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);

  const [newSite, setNewSite] = useState({ name: '', ip: '', sid: '', threshold: 500 });
  const [formError, setFormError] = useState('');

  const fetchGrid = useCallback(async () => {
    try {
      const res = await fetch(API_URL, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();

      setKumaSites((prev) => {
        const prevMap = new Map();
        prev.forEach((s) => {
          prevMap.set(s.id, s);
          prevMap.set(s.name, s);
        });
        return normalizeKumaItems(data, prevMap);
      });
      setFetchError('');
      setLastUpdated(
        new Date().toLocaleTimeString('id-ID', {
          hour12: false,
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
        })
      );
    } catch (err) {
      setFetchError(`Gagal memuat Kuma Proxy: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchGrid();
    if (!isLive) return;
    const timer = setInterval(fetchGrid, POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [fetchGrid, isLive]);

  const sites = useMemo(() => [...customSites, ...kumaSites], [customSites, kumaSites]);

  const stats = useMemo(() => {
    let healthy = 0;
    let high = 0;
    let warning = 0;
    let down = 0;

    sites.forEach((s) => {
      const status = getSiteStatus(s);
      if (status === 'down') down++;
      else if (status === 'warning') warning++;
      else if (status === 'high') high++;
      else healthy++;
    });

    return { total: sites.length, healthy, high, warning, down };
  }, [sites]);

  const filteredSites = useMemo(() => {
    return sites.filter((site) => {
      const q = search.toLowerCase();
      const matchSearch =
        site.name.toLowerCase().includes(q) ||
        site.ip.toLowerCase().includes(q) ||
        site.group.toLowerCase().includes(q);
      const status = getSiteStatus(site);
      const matchFilter = filter === 'all' || status === filter;
      return matchSearch && matchFilter;
    });
  }, [sites, search, filter]);

  const selectedSite = useMemo(
    () => sites.find((s) => s.id === selectedSiteId) || null,
    [sites, selectedSiteId]
  );

  const detailMetrics = useMemo(() => {
    if (!selectedSite || !selectedSite.history.length) return { min: 0, avg: 0, max: 0 };
    const values = selectedSite.history.map((d) => d.rtt);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const avg = Math.round(values.reduce((a, b) => a + b, 0) / values.length);
    return { min, avg, max };
  }, [selectedSite]);

  const handleAddSite = (e) => {
    e.preventDefault();
    if (!newSite.name.trim() || !newSite.ip.trim()) {
      setFormError('Nama site dan Host/IP wajib diisi.');
      return;
    }
    const thresholdNum = Number(newSite.threshold) || 500;
    const nowLabel = new Date().toLocaleTimeString('id-ID', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
    const created = {
      id: `custom-${Date.now()}`,
      name: newSite.name.trim(),
      group: 'Custom Watch',
      ip: newSite.ip.trim(),
      sid: newSite.sid.trim() || `SID-CUSTOM-${Math.floor(100 + Math.random() * 900)}`,
      status: 'up',
      uptime: 100,
      rtt: 24,
      threshold: thresholdNum,
      packetLoss: 0,
      history: [{ time: nowLabel, rtt: 24, drop: false }],
      isCustom: true
    };
    setCustomSites((prev) => [created, ...prev]);
    setNewSite({ name: '', ip: '', sid: '', threshold: 500 });
    setFormError('');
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
                  BPD Kalsel — Network Uptime &amp; Latency Monitor
                </h1>
                <p className="text-xs text-slate-400 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  Terakhir diperbarui: <span className="text-slate-300 font-mono">{lastUpdated}</span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                onClick={fetchGrid}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#172133] border border-[#283548] text-slate-200 hover:border-slate-500 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                Refresh
              </button>

              <button
                onClick={() => setIsLive((prev) => !prev)}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                  isLive
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20'
                    : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${isLive ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'}`} />
                <span>{isLive ? 'Live • 20s' : 'Paused'}</span>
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

          {fetchError && (
            <div className="px-3.5 py-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300 flex items-center justify-between">
              <span>{fetchError}</span>
              <span className="font-mono text-[11px] text-amber-200/80">{API_URL}</span>
            </div>
          )}

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap sm:items-center gap-2 text-xs">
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
                <span className="text-sky-400 flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" /> High Latency
                </span>
                <span className="font-bold text-sky-300">{stats.high}</span>
              </div>
              <div className="px-3 py-1.5 rounded-lg bg-[#172133] border border-[#283548] flex items-center justify-between gap-2.5">
                <span className="text-amber-400 flex items-center gap-1">
                  <Wifi className="w-3.5 h-3.5" /> Warning (&lt;{SLA_WARNING_THRESHOLD}%)
                </span>
                <span className="font-bold text-amber-300">{stats.warning}</span>
              </div>
              <div className="px-3 py-1.5 rounded-lg bg-[#172133] border border-red-500/40 flex items-center justify-between gap-2.5">
                <span className="text-red-400 flex items-center gap-1">
                  <XCircle className="w-3.5 h-3.5" /> Down
                </span>
                <span className="font-bold text-red-300">{stats.down}</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari nama site, grup, atau IP..."
                  className="w-full sm:w-56 pl-9 pr-3 py-1.5 rounded-lg bg-[#172133] border border-[#283548] text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500/60"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'healthy', label: 'Healthy' },
                  { id: 'high', label: 'High Latency' },
                  { id: 'warning', label: 'Warning' },
                  { id: 'down', label: 'Down' }
                ].map((pill) => (
                  <button
                    key={pill.id}
                    onClick={() => setFilter(pill.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap border transition-colors cursor-pointer ${
                      filter === pill.id
                        ? 'bg-slate-100 text-slate-900 border-slate-100'
                        : 'bg-[#172133] text-slate-300 border-[#283548] hover:border-slate-500'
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
            <p className="text-sm text-slate-300 font-medium">
              {isLoading ? 'Memuat data node dari Uptime Kuma...' : 'Tidak ada site yang sesuai dengan filter atau pencarian.'}
            </p>
            {!isLoading && (
              <button
                onClick={() => {
                  setSearch('');
                  setFilter('all');
                }}
                className="mt-3 text-xs text-emerald-400 hover:underline cursor-pointer"
              >
                Reset Filter
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {filteredSites.map((site) => {
              const status = getSiteStatus(site);
              const uptimeFormatted = site.uptime === 100 ? '100%' : `${site.uptime.toFixed(2)}%`;

              return (
                <button
                  key={site.id}
                  onClick={() => setSelectedSiteId(site.id)}
                  className={`group text-left bg-[#172133] hover:bg-[#1e293b] border rounded-xl p-3.5 transition-all duration-150 flex flex-col justify-between gap-2.5 cursor-pointer ${
                    status === 'down'
                      ? 'border-red-500/60 hover:border-red-400'
                      : status === 'warning'
                        ? 'border-amber-500/40 hover:border-amber-400'
                        : 'border-[#283548] hover:border-slate-600'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-tight ${
                          status === 'down'
                            ? 'bg-red-500 text-white'
                            : status === 'warning' || status === 'high'
                              ? 'bg-[#f59e0b] text-slate-950'
                              : 'bg-[#10b981] text-slate-950'
                        }`}
                      >
                        {status === 'down' ? 'DOWN' : uptimeFormatted}
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-slate-600 group-hover:text-slate-300 transition-colors" />
                    </div>
                    <h2 className="text-sm font-bold text-white tracking-tight truncate">{site.name}</h2>
                  </div>

                  <div className="flex items-end gap-2.5 pt-1">
                    <div className="flex-1 min-w-0">
                      <MiniSparkline data={site.history} status={status} siteId={site.id} />
                    </div>
                    <div
                      className={`text-xs font-bold font-mono whitespace-nowrap pb-0.5 ${
                        status === 'down'
                          ? 'text-red-400'
                          : status === 'warning' || status === 'high'
                            ? 'text-amber-400'
                            : 'text-sky-400'
                      }`}
                    >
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
            {(() => {
              const modalStatus = getSiteStatus(selectedSite);
              return (
                <>
                  <div className="flex items-start justify-between p-5 border-b border-[#283548] bg-[#172133]">
                    <div>
                      <div className="flex items-center gap-2.5 mb-1.5">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                            modalStatus === 'down'
                              ? 'bg-red-500 text-white'
                              : modalStatus === 'warning' || modalStatus === 'high'
                                ? 'bg-[#f59e0b] text-slate-950'
                                : 'bg-[#10b981] text-slate-950'
                          }`}
                        >
                          {modalStatus === 'down'
                            ? 'DOWN'
                            : `${selectedSite.uptime === 100 ? '100%' : `${selectedSite.uptime.toFixed(2)}%`} Uptime`}
                        </span>
                        <span className="text-xs font-mono text-slate-400">{selectedSite.sid}</span>
                      </div>
                      <h3 className="text-lg font-bold text-white">{selectedSite.name}</h3>
                      <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5 font-mono">
                        <Server className="w-3.5 h-3.5 text-slate-500" />
                        Host / ID: <span className="text-slate-200">{selectedSite.ip}</span>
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
                        <p
                          className={`text-lg font-bold font-mono ${
                            modalStatus === 'down'
                              ? 'text-red-400'
                              : modalStatus === 'high' || modalStatus === 'warning'
                                ? 'text-amber-400'
                                : 'text-sky-400'
                          }`}
                        >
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
                        <p className="text-[11px] text-slate-400 mb-1">Loss Est.</p>
                        <p className="text-lg font-bold font-mono text-slate-100">
                          {selectedSite.packetLoss.toFixed(2)}%
                        </p>
                      </div>
                      <div className="p-3 rounded-xl bg-[#172133] border border-[#283548]">
                        <p className="text-[11px] text-slate-400 mb-1">Threshold</p>
                        <p className="text-lg font-bold font-mono text-emerald-400">
                          {selectedSite.threshold} ms
                        </p>
                      </div>
                    </div>

                    <div className="bg-[#172133] border border-[#283548] rounded-xl p-4">
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                          <RefreshCw
                            className={`w-3.5 h-3.5 text-emerald-400 ${isLive ? 'animate-spin' : ''}`}
                            style={{ animationDuration: '6s' }}
                          />
                          Riwayat Latensi (Uptime Kuma)
                        </span>
                        <span className="text-[11px] text-slate-400">Polling: 20 detik</span>
                      </div>
                      <div className="h-56 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={selectedSite.history} margin={{ top: 5, right: 10, left: -18, bottom: 0 }}>
                            <defs>
                              <linearGradient id="modalRttGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop
                                  offset="5%"
                                  stopColor={modalStatus === 'down' ? '#ef4444' : modalStatus === 'warning' || modalStatus === 'high' ? '#f59e0b' : '#10b981'}
                                  stopOpacity={0.35}
                                />
                                <stop
                                  offset="95%"
                                  stopColor={modalStatus === 'down' ? '#ef4444' : modalStatus === 'warning' || modalStatus === 'high' ? '#f59e0b' : '#10b981'}
                                  stopOpacity={0.0}
                                />
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#283548" vertical={false} />
                            <XAxis
                              dataKey="time"
                              tick={{ fill: '#64748b', fontSize: 10 }}
                              axisLine={{ stroke: '#283548' }}
                              tickLine={false}
                              minTickGap={25}
                            />
                            <YAxis
                              tick={{ fill: '#64748b', fontSize: 10 }}
                              axisLine={false}
                              tickLine={false}
                              unit="ms"
                            />
                            <Tooltip
                              contentStyle={{
                                backgroundColor: '#0f172a',
                                borderColor: '#334155',
                                borderRadius: '8px',
                                fontSize: '12px',
                                color: '#f8fafc'
                              }}
                              formatter={(val) => [`${val} ms`, 'RTT']}
                            />
                            <Area
                              type="monotone"
                              dataKey="rtt"
                              stroke={modalStatus === 'down' ? '#ef4444' : modalStatus === 'warning' || modalStatus === 'high' ? '#f59e0b' : '#10b981'}
                              strokeWidth={2}
                              fill="url(#modalRttGrad)"
                              isAnimationActive={false}
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>
                </>
              );
            })()}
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
                Tambah Site Watchlist Lokal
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
