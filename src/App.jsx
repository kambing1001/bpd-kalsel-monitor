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
  SlidersHorizontal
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

const getSiteStatus = (site) => {
  if (site.status === 'down' || site.uptime < 99.8) return 'warning';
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

const MiniSparkline = ({ data, isWarning, siteId }) => {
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

  const strokeColor = isWarning ? '#f59e0b' : '#10b981';
  const fillStart = isWarning ? 'rgba(245, 158, 11, 0.28)' : 'rgba(16, 185, 129, 0.28)';
  const gradId = `spark-grad-${siteId}`;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-11 overflow-visible" preserveAspectRatio="none">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={fillStart} />
          <stop offset="100%" stopColor="rgba(16, 185, 129, 0.02)" />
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
  return <NetworkMonitor />;
}
