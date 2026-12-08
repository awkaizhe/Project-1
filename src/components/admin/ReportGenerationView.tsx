import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Users, Store, Sparkles, BarChart3, TrendingUp, PieChart as PieIcon } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useApp } from '../../context/AppContext';
import { api } from '../../lib/api';

type ReportType = 'user_activity' | 'marketplace_activity' | 'ai_service_usage';
type Range = '7d' | '30d' | 'custom';
type Metric = { key: string; label: string; short: string; value: number; display?: string; color: string };
type SeriesPoint = Record<string, number | string>;
type LineDef = { key: string; label: string; color: string };
type ApiReport = { start?: string; end?: string; metrics: Record<string, number | string>[]; series?: SeriesPoint[] };

const rangeLabels: Record<Range, string> = { '7d': 'Last 7 Days', '30d': 'Last 30 Days', custom: 'Custom Date Range' };
const ORANGE = '#f97316', BLUE = '#3b82f6', STONE = '#78716c', LIGHT = '#a8a29e', GREEN = '#10b981';

// Which metrics each report shows (in card order) and which are drawn in the bar chart.
const metricDefs: Record<ReportType, { key: string; label: string; short: string; color: string; money?: boolean; inBar?: boolean }[]> = {
  user_activity: [
    { key: 'registeredUsers', label: 'Registered users', short: 'Users', color: ORANGE, inBar: true },
    { key: 'posts', label: 'Outfit posts', short: 'Posts', color: BLUE, inBar: true },
    { key: 'likes', label: 'Likes received', short: 'Likes', color: STONE, inBar: true },
    { key: 'comments', label: 'Comments posted', short: 'Comments', color: LIGHT, inBar: true },
  ],
  marketplace_activity: [
    { key: 'products', label: 'New listings', short: 'Listings', color: BLUE, inBar: true },
    { key: 'orders', label: 'Orders processed', short: 'Orders', color: ORANGE, inBar: true },
    { key: 'itemsSold', label: 'Items sold', short: 'Items sold', color: STONE, inBar: true },
    { key: 'transactionValue', label: 'Transaction value', short: 'Value', color: LIGHT, money: true },
  ],
  ai_service_usage: [
    { key: 'visualSearch', label: 'Visual search requests', short: 'Visual search', color: BLUE, inBar: true },
    { key: 'recommendations', label: 'Outfit recommendations', short: 'Recommend.', color: ORANGE, inBar: true },
    { key: 'conversations', label: 'Assistant conversations', short: 'Assistant', color: GREEN, inBar: true },
  ],
};
const lineDefs: Record<ReportType, LineDef[]> = {
  user_activity: [{ key: 'likes', label: 'Likes', color: BLUE }, { key: 'posts', label: 'Posts', color: ORANGE }],
  marketplace_activity: [{ key: 'listings', label: 'Listings', color: BLUE }, { key: 'orders', label: 'Orders', color: ORANGE }],
  ai_service_usage: [],
};
const meta: Record<ReportType, { title: string; icon: typeof Users; description: string; fig1: string; fig1Note: string; fig2: string; fig2Note: string }> = {
  user_activity: { title: 'User Activity Report', icon: Users, description: 'Shows user engagement in the selected date range.', fig1: 'Metric comparison', fig1Note: 'Compares key metrics side-by-side for the selected period.', fig2: 'Daily activity trend', fig2Note: 'Tracks how posts and likes change over the reporting period.' },
  marketplace_activity: { title: 'Marketplace Activity Report', icon: Store, description: 'Shows listing and order activity in the selected date range.', fig1: 'Marketplace metric comparison', fig1Note: 'Compares listings, orders and items sold for the selected period. Transaction value is shown in its card.', fig2: 'Daily marketplace activity (Listings vs Orders)', fig2Note: 'Tracks new listings against orders processed each day.' },
  ai_service_usage: { title: 'AI Service Usage Report', icon: Sparkles, description: 'Shows how users adopt the AI features in the selected date range.', fig1: 'AI service metric comparison', fig1Note: 'Compares key AI service metrics side-by-side.', fig2: 'AI service usage distribution', fig2Note: 'Share of visual search, recommendation and assistant usage in the period.' },
};

const shortDate = (day: string) => { const [y, m, d] = day.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); };
const money = (v: number) => `$${v.toFixed(2)}`;
const escapeHtml = (v: string) => v.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string));

/* Draws the daily-trend line chart as a plain SVG for the PDF, so every line is always printed. */
const lineChartSvg = (points: { label: string; [k: string]: unknown }[], defs: { key: string; label: string; color: string }[]) => {
  const W = 640, H = 250, L = 34, R = 14, T = 12, B = 30;
  const max = Math.max(1, ...points.flatMap((p) => defs.map((d) => Number(p[d.key]) || 0)));
  const step = max <= 5 ? 1 : Math.ceil(max / 5);
  const top = Math.ceil(max / step) * step;
  const x = (i: number) => L + (points.length <= 1 ? (W - L - R) / 2 : (i * (W - L - R)) / (points.length - 1));
  const y = (v: number) => T + (H - T - B) * (1 - v / top);
  const ticks = Array.from({ length: top / step + 1 }, (_, i) => i * step);
  const every = Math.max(1, Math.ceil(points.length / 7));
  const grid = ticks.map((t) => `<line x1="${L}" x2="${W - R}" y1="${y(t)}" y2="${y(t)}" stroke="#e7e5e4" stroke-dasharray="3 3"/><text x="${L - 6}" y="${y(t) + 3}" text-anchor="end" font-size="10" fill="#78716c">${t}</text>`).join('');
  const xs = points.map((p, i) => (i % every === 0 ? `<text x="${x(i)}" y="${H - 10}" text-anchor="middle" font-size="10" fill="#78716c">${escapeHtml(String(p.label))}</text>` : '')).join('');
  const paths = defs.map((d) => {
    const pts = points.map((p, i) => `${x(i).toFixed(1)},${y(Number(p[d.key]) || 0).toFixed(1)}`).join(' ');
    const dots = points.length <= 45 ? points.map((p, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(Number(p[d.key]) || 0).toFixed(1)}" r="3" fill="#fff" stroke="${d.color}" stroke-width="2"/>`).join('') : '';
    return `<polyline points="${pts}" fill="none" stroke="${d.color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>${dots}`;
  }).join('');
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;max-height:300px" font-family="Arial,sans-serif"><line x1="${L}" x2="${W - R}" y1="${H - B}" y2="${H - B}" stroke="#d6d3d1"/>${grid}${xs}${paths}</svg>`;
};

export const ReportGenerationView: React.FC = () => {
  const { users, socialPosts, marketplaceProducts, orders, wardrobeItems, outfits, showToast } = useApp();
  const [type, setType] = useState<ReportType>('user_activity');
  const [range, setRange] = useState<Range>('30d');
  const [data, setData] = useState<ApiReport | null>(null);
  const [failed, setFailed] = useState(false);
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const chartsRef = useRef<HTMLDivElement>(null);
  const days = range === '7d' ? 7 : range === '30d' ? 30 : 120;

  useEffect(() => {
    let active = true;
    setData(null); setFailed(false);
    const query = range === 'custom' && customStart && customEnd ? `start=${customStart}&end=${customEnd}` : `days=${days}`;
    api<ApiReport>(`/api/admin/reports/${type}?${query}`)
      .then((result) => { if (active) setData(result); })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [type, days, range, customStart, customEnd]);

  // Offline fallback (only used if the report API cannot be reached): totals from records already loaded in the app.
  const fallback = useMemo<Record<string, number>>(() => ({
    registeredUsers: users.length, posts: socialPosts.length, likes: socialPosts.reduce((n, p) => n + (p.likesCount ?? p.likes ?? 0), 0), comments: socialPosts.reduce((n, p) => n + p.comments.length, 0),
    products: marketplaceProducts.length, orders: orders.length, itemsSold: orders.reduce((n, o) => n + o.items.reduce((t, i) => t + i.quantity, 0), 0), transactionValue: orders.reduce((n, o) => n + o.totalAmount, 0),
    visualSearch: 0, recommendations: 0, conversations: 0, wardrobeItems: wardrobeItems.length, savedOutfits: outfits.length,
  }), [users, socialPosts, marketplaceProducts, orders, wardrobeItems, outfits]);

  const info = meta[type];
  const Icon = info.icon;
  const source: Record<string, number | string> = data?.metrics?.[0] ?? (failed ? fallback : {});
  const metrics: Metric[] = metricDefs[type].map((def) => { const value = Number(source[def.key] || 0); return { ...def, value, display: def.money ? money(value) : undefined }; });
  const barData = metrics.filter((m) => metricDefs[type].find((d) => d.key === m.key)?.inBar).map((m) => ({ name: m.short, value: m.value, color: m.color }));
  const series = (data?.series ?? []).map((p) => ({ ...p, label: shortDate(String(p.date)) }));
  const pieData = metrics.filter((m) => ['visualSearch', 'recommendations', 'conversations'].includes(m.key) && m.value > 0).map((m) => ({ name: m.short, value: m.value, color: m.color }));
  const lines = lineDefs[type];
  const loading = !data && !failed;
  const activeLabel = range === 'custom' && customStart && customEnd ? `${customStart} to ${customEnd}` : rangeLabels[range];

  const downloadPdf = () => {
    if (loading) return showToast('The report is still loading. Please try again in a moment.', 'error');
    const svgs = Array.from(chartsRef.current?.querySelectorAll('.recharts-wrapper > svg.recharts-surface') ?? []).map((svg) => { const clone = svg.cloneNode(true) as SVGElement; clone.removeAttribute('class'); clone.removeAttribute('style'); clone.removeAttribute('width'); clone.removeAttribute('height'); clone.querySelectorAll('.recharts-line-curve, .recharts-line > path').forEach((path) => { path.setAttribute('fill', 'none'); path.removeAttribute('stroke-dasharray'); path.removeAttribute('stroke-dashoffset'); }); clone.setAttribute('style', 'width:100%;height:auto;max-height:300px'); return clone.outerHTML; });
    const fig2Svg = type === 'ai_service_usage' ? (svgs[1] ?? null) : (series.length ? lineChartSvg(series, lines) : null);
    const legend = (items: { label: string; color: string }[]) => `<div class="legend">${items.map((i) => `<span><i style="background:${i.color}"></i>${escapeHtml(i.label)}</span>`).join('')}</div>`;
    const fig1Legend = ''; // single-series bar chart: bars are labelled on the axis
    const fig2Legend = type === 'ai_service_usage' ? legend(pieData.map((d) => ({ label: `${d.name} (${d.value})`, color: d.color }))) : legend(lines);
    const rows = metrics.map((m) => `<tr><td>${escapeHtml(m.label)}</td><td>${m.display ?? m.value.toLocaleString()}</td></tr>`).join('');
    const cards = metrics.map((m) => `<div class="card"><span>${escapeHtml(m.label)}</span><b>${m.display ?? m.value.toLocaleString()}</b></div>`).join('');
    const empty = '<p class="note">No chart data for this period.</p>';
    const dmy = (iso?: string) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? `${m[3]}-${m[2]}-${m[1]}` : (iso || ''); };
    // The browser proposes the page title as the PDF file name, e.g. UserActivityReport_01-12-2026_to_05-12-2026.
    const fileTitle = `${info.title.replace(/[^A-Za-z0-9]+/g, '')}_${dmy(data?.start ?? customStart) || 'start'}_to_${dmy(data?.end ?? customEnd) || 'end'}`;
    const pdfRange = range === 'custom' && customStart && customEnd ? `${customStart} to ${customEnd}` : rangeLabels[range];
    const html = `<!doctype html><html><head><title>${escapeHtml(fileTitle)}</title><style>*{-webkit-print-color-adjust:exact;print-color-adjust:exact}@page{size:A4;margin:16mm}body{font-family:Arial,sans-serif;color:#1c1917}h1{margin:0;font-size:24px}.sub{color:#57534e;font-size:12px;margin:8px 0 20px}.meta{background:#f5f5f4;padding:12px;border-radius:8px;font-size:12px;margin-bottom:18px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:18px}.card{border:1px solid #e7e5e4;border-radius:8px;padding:12px}.card span{color:#57534e;font-size:11px}.card b{display:block;font-size:20px;margin-top:5px}h2{font-size:15px;margin:18px 0 6px}.fig{break-inside:avoid;margin-bottom:8px}.fig svg{max-width:100%;height:auto;font-family:Arial,sans-serif}.note{color:#78716c;font-size:11px;margin:4px 0}.legend{display:flex;gap:16px;justify-content:center;font-size:11px;margin-top:4px}.legend i{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:5px}table{width:100%;border-collapse:collapse;font-size:12px}th,td{text-align:left;padding:10px;border-bottom:1px solid #e7e5e4}th{background:#f5f5f4}.footer{margin-top:22px;color:#78716c;font-size:10px}</style></head><body><h1>PerStyle AI - ${info.title}</h1><p class="sub">${info.description}</p><div class="meta"><b>Reporting period:</b> ${escapeHtml(pdfRange)}<br><b>Generated:</b> ${new Date().toLocaleString()}</div><div class="grid">${cards}</div><div class="fig"><h2>Figure 1. ${escapeHtml(info.fig1)}</h2>${svgs[0] ?? empty}${fig1Legend}<p class="note">${escapeHtml(info.fig1Note)}</p></div><div class="fig"><h2>Figure 2. ${escapeHtml(info.fig2)}</h2>${fig2Svg ?? empty}${fig2Svg ? fig2Legend : ''}<p class="note">${escapeHtml(info.fig2Note)}</p></div><h2>Table 1. ${escapeHtml(info.title)} Summary</h2><table><thead><tr><th>Metric</th><th>Value</th></tr></thead><tbody>${rows}</tbody></table><p class="footer">PerStyle AI administrative report. Figures are calculated from records within the selected date range.</p><script>window.onload=()=>setTimeout(()=>window.print(),300)</script></body></html>`;
    // A real page address (instead of an empty pop-up) lets Edge and Chrome use the page title as the default PDF file name.
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
    const popup = window.open(url, '_blank', 'width=900,height=900');
    if (!popup) return showToast('Please allow pop-ups to create the PDF report.', 'error');
    setTimeout(() => URL.revokeObjectURL(url), 120000);
    showToast('Print dialog opened - choose “Save as PDF” to download the report.', 'success');
  };

  const axis = { fontSize: 10, fill: '#78716c' };
  const tooltipStyle = { fontSize: 12, borderRadius: 8, border: '1px solid #e7e5e4' };
  const empty = (text: string) => <div className="h-60 flex items-center justify-center text-xs text-stone-500">{text}</div>;

  return <div className="space-y-6">
    <div className="flex flex-col sm:flex-row justify-between gap-4"><div><h2 className="text-2xl font-bold text-stone-900 font-serif">Administrative Reports</h2><p className="text-xs text-stone-600 mt-1">Choose a report and date range. Charts and figures update before PDF download.</p></div><button onClick={downloadPdf} className="flex items-center gap-2 px-5 py-2.5 bg-stone-900 text-white text-xs font-semibold rounded-xl"><Download className="w-4 h-4"/>Download PDF</button></div>
    <div className="bg-white border border-stone-200 rounded-2xl p-4 flex flex-col gap-4"><div className="flex flex-col sm:flex-row gap-3 justify-between"><div className="flex flex-wrap gap-2">{([{id: 'user_activity', label: 'User Activity'}, {id: 'marketplace_activity', label: 'Marketplace Activity'}, {id: 'ai_service_usage', label: 'AI Service Usage'}] as {id: ReportType; label: string}[]).map(item => <button key={item.id} onClick={() => setType(item.id)} className={`px-3 py-2 rounded-xl text-xs font-semibold ${type === item.id ? 'bg-stone-900 text-white' : 'bg-stone-100 text-stone-700'}`}>{item.label}</button>)}</div><select value={range} onChange={e => setRange(e.target.value as Range)} className="border border-stone-200 rounded-xl px-3 py-2 text-xs"><option value="7d">Last 7 days</option><option value="30d">Last 30 days</option><option value="custom">Custom date range</option></select></div>{range === 'custom' && <div className="flex flex-wrap items-center gap-3 border-t border-stone-100 pt-3"><label className="text-xs">Start <input type="date" value={customStart} onChange={e => setCustomStart(e.target.value)} className="ml-1 border border-stone-200 rounded-lg px-2 py-1"/></label><label className="text-xs">End <input type="date" value={customEnd} min={customStart || undefined} onChange={e => setCustomEnd(e.target.value)} className="ml-1 border border-stone-200 rounded-lg px-2 py-1"/></label><span className="text-[11px] text-stone-500">Choose any completed period, for example 14 days from four months ago.</span></div>}</div>
    <div className="bg-white border border-stone-200 rounded-2xl p-6">
      <div className="flex items-center gap-3 mb-2"><div className="p-2.5 rounded-xl bg-stone-100"><Icon className="w-5 h-5"/></div><div><h3 className="font-bold text-stone-900">{info.title}</h3><p className="text-xs text-stone-600">{activeLabel} - {info.description}{failed ? ' (Live database report unavailable - showing totals loaded in the app.)' : ''}</p></div></div>
      <div className={`grid grid-cols-1 sm:grid-cols-2 gap-3 my-6 ${metrics.length > 4 ? 'lg:grid-cols-5' : 'lg:grid-cols-4'}`}>{metrics.map(m => <div key={m.key} className="rounded-xl bg-stone-50 border border-stone-100 p-3"><p className="text-[11px] text-stone-600">{m.label}</p><b className="text-lg text-stone-900">{loading ? '–' : m.display ?? m.value.toLocaleString()}</b></div>)}</div>
      <div ref={chartsRef} className="border-t border-stone-100 pt-5 grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div><h4 className="text-sm font-bold flex gap-2 items-center"><BarChart3 className="w-4 h-4"/>Figure 1. {info.fig1}</h4>
          {loading ? empty('Loading report…') : <div className="h-60 mt-4"><ResponsiveContainer width="100%" height="100%"><BarChart data={barData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" vertical={false}/><XAxis dataKey="name" tick={axis} tickLine={false} axisLine={{ stroke: '#d6d3d1' }}/><YAxis tick={axis} tickLine={false} axisLine={false} allowDecimals={false}/><Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(120,113,108,0.08)' }}/><Bar isAnimationActive={false} dataKey="value" name="Total" radius={[4, 4, 0, 0]} maxBarSize={44}>{barData.map((d) => <Cell key={d.name} fill={d.color}/>)}</Bar></BarChart></ResponsiveContainer></div>}
          <p className="text-[11px] text-stone-500 mt-2">{info.fig1Note}</p></div>
        <div><h4 className="text-sm font-bold flex gap-2 items-center">{type === 'ai_service_usage' ? <PieIcon className="w-4 h-4"/> : <TrendingUp className="w-4 h-4"/>}Figure 2. {info.fig2}</h4>
          {loading ? empty('Loading report…')
            : type === 'ai_service_usage' ? (pieData.length ? <div className="h-60 mt-4"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie isAnimationActive={false} data={pieData} dataKey="value" nameKey="name" innerRadius="55%" outerRadius="80%" paddingAngle={2} stroke="#fff" strokeWidth={2}>{pieData.map((d) => <Cell key={d.name} fill={d.color}/>)}</Pie><Tooltip contentStyle={tooltipStyle}/><Legend iconType="circle" wrapperStyle={{ fontSize: 11 }}/></PieChart></ResponsiveContainer></div> : empty('No AI requests were recorded in this period.'))
            : series.length ? <div className="h-60 mt-4"><ResponsiveContainer width="100%" height="100%"><LineChart data={series} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4"/><XAxis dataKey="label" tick={axis} tickLine={false} axisLine={{ stroke: '#d6d3d1' }} minTickGap={28}/><YAxis tick={axis} tickLine={false} axisLine={false} allowDecimals={false}/><Tooltip contentStyle={tooltipStyle}/><Legend iconType="circle" wrapperStyle={{ fontSize: 11 }}/>{lines.map((l) => <Line key={l.key} type="monotone" isAnimationActive={false} dataKey={l.key} name={l.label} stroke={l.color} strokeWidth={2} dot={series.length > 45 ? false : { r: 3, strokeWidth: 2, fill: '#fff' }} activeDot={{ r: 5 }}/>)}</LineChart></ResponsiveContainer></div> : empty('Daily trend data is unavailable.')}
          <p className="text-[11px] text-stone-500 mt-2">{info.fig2Note}</p></div>
      </div>
    </div>
  </div>;
};
