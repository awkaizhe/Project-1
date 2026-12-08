import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Server,
  Cpu,
  Database,
  Zap,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Clock,
  Sparkles,
  Shield,
  Layers,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { api } from '../../lib/api';

type Health = {
  status: string; uptimeSeconds: number; apiAvgLatencyMs: number; apiSamples: number; dbLatencyMs: number; dbOk: boolean; memoryMb: number; nodeVersion: string;
  counts: { users: number; activeUsers: number; garments: number; outfits: number; listings: number; orders: number; posts: number; openReports: number };
  stylist: string; vision: { text: string; ok: boolean }; events: { time: string; service: string; message: string }[];
};
const fmtUptime = (sec: number) => { const d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600), m = Math.floor((sec % 3600) / 60); return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m ${sec % 60}s`; };

export const SystemMonitoringView: React.FC = () => {
  const { showToast } = useApp();
  const [health, setHealth] = useState<Health | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastChecked, setLastChecked] = useState('Loading...');

  const load = useCallback(async (manual = false) => {
    setIsRefreshing(true);
    try {
      setHealth(await api<Health>('/api/admin/system-health'));
      setLastChecked(new Date().toLocaleTimeString());
      if (manual) showToast('System health refreshed', 'success');
    } catch (error) { showToast((error as Error).message, 'error'); }
    finally { setIsRefreshing(false); }
  }, [showToast]);
  useEffect(() => { void load(); const t = window.setInterval(() => void load(), 30000); return () => window.clearInterval(t); }, [load]);
  const handleRefresh = () => void load(true);

  const c = health?.counts;
  const services = health ? [
    { name: 'Express API Gateway', status: 'Operational', uptime: fmtUptime(health.uptimeSeconds), latency: `${health.apiAvgLatencyMs} ms`, healthy: true },
    { name: 'MySQL Database', status: health.dbOk ? 'Connected' : 'Down', uptime: 'Live check', latency: `${health.dbLatencyMs} ms`, healthy: health.dbOk },
    { name: health.stylist, status: 'Active', uptime: 'Runs inside the API', latency: '-', healthy: true },
    { name: health.vision.text, status: health.vision.ok ? 'Active' : 'Fallback', uptime: 'Live check', latency: '-', healthy: health.vision.ok },
  ] : [];
  const recentLogs = (health?.events || []).map((e) => ({ timestamp: e.time.slice(0, 19).replace('T', ' '), service: e.service, message: e.message }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold text-stone-900 font-serif">
              System Health & Telemetry
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse"></span>
              <span>{health ? (health.dbOk ? 'All Systems Operational' : 'Degraded: database unreachable') : 'Checking...'}</span>
            </span>
          </div>
          <p className="text-xs text-stone-600 mt-0.5">
            Live measurements from the running server: database, API response time, stylist engine and recent activity.
          </p>
        </div>

        <button
          id="refresh-system-telemetry-btn"
          onClick={handleRefresh}
          disabled={isRefreshing}
          className="flex items-center gap-2 px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold rounded-xl transition-all cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
          <span>Refresh Telemetry</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-stone-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-stone-600">
            <span>API Response Time</span>
            <Sparkles className="w-4 h-4 text-emerald-700" />
          </div>
          <div className="text-2xl font-bold text-stone-900 font-serif">
            {health ? `${health.apiAvgLatencyMs} ms` : '...'}
          </div>
          <div className="text-[11px] text-emerald-700 font-medium">
            Average of last {health?.apiSamples ?? 0} requests
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-stone-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-stone-600">
            <span>Registered Accounts</span>
            <Server className="w-4 h-4 text-stone-700" />
          </div>
          <div className="text-2xl font-bold text-stone-900 font-serif">
            {c?.users ?? '...'} Users
          </div>
          <div className="text-[11px] text-stone-600">
            {c?.activeUsers ?? 0} active accounts
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-stone-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-stone-600">
            <span>Wardrobe Items Stored</span>
            <Database className="w-4 h-4 text-stone-700" />
          </div>
          <div className="text-2xl font-bold text-stone-900 font-serif">
            {c?.garments ?? '...'} Garments
          </div>
          <div className="text-[11px] text-stone-600">
            {c?.outfits ?? 0} saved styled outfits
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-stone-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-stone-600">
            <span>Active Listings</span>
            <Activity className="w-4 h-4 text-stone-700" />
          </div>
          <div className="text-2xl font-bold text-stone-900 font-serif">
            {c?.listings ?? '...'} Items
          </div>
          <div className="text-[11px] text-stone-600">
            {c?.orders ?? 0} orders, {c?.openReports ?? 0} open reports
          </div>
        </div>
      </div>

      {/* Services Status Table */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-stone-100 flex items-center justify-between">
          <h3 className="text-sm font-bold text-stone-900 font-serif">
            Core Service Health Status
          </h3>
          <span className="text-xs text-stone-600">
            Updated: {lastChecked}
          </span>
        </div>

        <div className="divide-y divide-stone-100">
          {services.map((svc) => (
            <div
              key={svc.name}
              className="p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs"
            >
              <div className="flex items-center gap-3">
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-600"></div>
                <div className="font-semibold text-stone-900">{svc.name}</div>
              </div>

              <div className="flex items-center gap-6 text-stone-600">
                <div>
                  <span className="text-stone-400 mr-1.5">Uptime:</span>
                  <span className="font-medium text-stone-800">{svc.uptime}</span>
                </div>
                <div>
                  <span className="text-stone-400 mr-1.5">Avg Latency:</span>
                  <span className="font-medium text-stone-800">{svc.latency}</span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-100 text-emerald-800">
                  {svc.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Live System Logs */}
      <div className="bg-white rounded-2xl p-5 border border-stone-200 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-stone-900 font-serif">
            Recent System Activity
          </h3>
          <span className="text-[11px] text-stone-400 font-mono">DATABASE</span>
        </div>

        <div className="bg-stone-950 rounded-xl p-4 font-mono text-xs text-stone-300 space-y-2 max-h-48 overflow-y-auto">
          {recentLogs.length === 0 && <div className="text-stone-500 text-[11px]">No activity recorded yet.</div>}
          {recentLogs.map((log, idx) => (
            <div key={idx} className="flex items-start gap-2.5 text-[11px] leading-relaxed">
              <span className="text-stone-500 shrink-0">[{log.timestamp}]</span>
              <span className="text-emerald-400 font-semibold shrink-0">[{log.service}]</span>
              <span className="text-stone-200">{log.message}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
