import React, { useEffect, useState } from 'react';

/** "just now", "12 seconds ago", "5 minutes ago", "3 hours ago", "2 days ago", then the calendar date. */
export function formatTimeAgo(tsSeconds: number | undefined, fallback = '', nowMs = Date.now()): string {
  if (!tsSeconds) return fallback;
  const seconds = Math.max(0, Math.floor(nowMs / 1000 - tsSeconds));
  if (seconds < 5) return 'just now';
  if (seconds < 60) return `${seconds} seconds ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} day${days === 1 ? '' : 's'} ago`;
  return new Date(tsSeconds * 1000).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

// One shared timer re-renders every <TimeAgo> so the labels keep counting up while the page stays open.
const listeners = new Set<() => void>();
let timer: number | undefined;
function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!timer) timer = window.setInterval(() => listeners.forEach((l) => l()), 5000);
  return () => { listeners.delete(listener); if (!listeners.size && timer) { window.clearInterval(timer); timer = undefined; } };
}

export const TimeAgo: React.FC<{ ts?: number; fallback?: string; className?: string }> = ({ ts, fallback = '', className }) => {
  const [, setTick] = useState(0);
  useEffect(() => subscribe(() => setTick((n) => n + 1)), []);
  return <span className={className} title={ts ? new Date(ts * 1000).toLocaleString() : undefined}>{formatTimeAgo(ts, fallback)}</span>;
};
