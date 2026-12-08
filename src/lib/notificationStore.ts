import { useSyncExternalStore } from 'react';
import { api } from './api';

export type AppNotification = { id: string; type: 'like' | 'comment' | 'follow' | 'message' | 'order' | 'moderation'; refId: string | null; text: string; isRead: boolean; createdTs: number; actorName: string; actorAvatar: string };
type State = { items: AppNotification[]; unread: number; unreadMessages: number };

let state: State = { items: [], unread: 0, unreadMessages: 0 };
const listeners = new Set<() => void>();
const seen = new Set<string>();
let firstLoad = true;
const emit = () => listeners.forEach((l) => l());

/** Fetches notifications; returns the ones that arrived since the previous poll (to show as toasts). */
export async function refreshNotifications(): Promise<AppNotification[]> {
  const data = await api<State>('/api/notifications');
  const fresh = firstLoad ? [] : data.items.filter((n) => !n.isRead && !seen.has(n.id));
  data.items.forEach((n) => seen.add(n.id));
  firstLoad = false;
  state = data; emit();
  return fresh;
}
export function resetNotifications() { state = { items: [], unread: 0, unreadMessages: 0 }; seen.clear(); firstLoad = true; emit(); }
export async function markNotificationRead(id?: string) {
  await api('/api/notifications/read', { method: 'POST', body: JSON.stringify(id ? { id } : {}) });
  state = { ...state, items: state.items.map((n) => (!id || n.id === id ? { ...n, isRead: true } : n)) };
  state.unread = state.items.filter((n) => !n.isRead).length;
  state.unreadMessages = state.items.filter((n) => !n.isRead && n.type === 'message').length;
  emit();
}
export function useNotifications(): State {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => state);
}

// Lets "Message seller" buttons and notifications open a specific conversation.
let chatTarget: { orderId: string; sellerId: string } | null = null;
export const setChatTarget = (target: { orderId: string; sellerId: string } | null) => { chatTarget = target; };
export const takeChatTarget = () => { const t = chatTarget; chatTarget = null; return t; };
