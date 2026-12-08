import React, { useEffect, useRef, useState } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { api } from '../../lib/api';
import { TimeAgo } from '../../lib/timeAgo';
import { refreshNotifications, takeChatTarget } from '../../lib/notificationStore';

type Thread = { orderId: string; orderNumber: string; sellerId: string; otherName: string; otherAvatar: string; myRole: 'buyer' | 'seller'; items: string; lastMessage: string; lastTs: number; hasMessages: boolean; unread: number };
type Message = { id: string; senderId: string; senderName: string; body: string; createdTs: number; mine: boolean };
const keyOf = (t: { orderId: string; sellerId: string }) => `${t.orderId}:${t.sellerId}`;

export const MessagesView: React.FC = () => {
  const { showToast } = useApp();
  const [threads, setThreads] = useState<Thread[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [selected, setSelected] = useState<string | null>(() => { const t = takeChatTarget(); return t ? keyOf(t) : null; });
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const thread = threads.find((t) => keyOf(t) === selected) || null;

  const loadThreads = () => api<Thread[]>('/api/chats').then((list) => { setThreads(list); setLoaded(true); }).catch(() => setLoaded(true));
  useEffect(() => { void loadThreads(); const timer = window.setInterval(loadThreads, 8000); return () => window.clearInterval(timer); }, []);
  useEffect(() => { if (!selected && threads.length) setSelected(keyOf(threads[0])); }, [threads, selected]);

  useEffect(() => {
    if (!thread) { setMessages([]); return; }
    let active = true;
    const load = () => api<Message[]>(`/api/chats/${thread.orderId}/${thread.sellerId}/messages`).then((list) => { if (!active) return; setMessages((prev) => (prev.length === list.length && prev[prev.length - 1]?.id === list[list.length - 1]?.id ? prev : list)); }).catch(() => {});
    void load().then(() => refreshNotifications().catch(() => {}));
    const timer = window.setInterval(load, 4000);
    return () => { active = false; window.clearInterval(timer); };
  }, [selected, thread?.orderId]);
  useEffect(() => { bottomRef.current?.scrollIntoView({ block: 'end' }); }, [messages.length, selected]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = draft.trim(); if (!body || !thread || sending) return;
    setSending(true);
    try {
      const saved = await api<Message>(`/api/chats/${thread.orderId}/${thread.sellerId}/messages`, { method: 'POST', body: JSON.stringify({ body }) });
      setMessages((prev) => [...prev, saved]); setDraft(''); void loadThreads();
    } catch (error) { showToast((error as Error).message, 'error'); } finally { setSending(false); }
  };

  return (
    <div className="space-y-6">
      <div><h2 className="text-2xl font-bold text-stone-900 font-serif">Order Messages</h2><p className="text-xs text-stone-600 mt-0.5">Chat with the buyer or seller about your purchases and sales.</p></div>
      {loaded && threads.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-2xl p-10 text-center space-y-2"><MessageSquare className="w-8 h-8 text-stone-300 mx-auto" /><p className="text-sm text-stone-700 font-semibold">No conversations yet</p><p className="text-xs text-stone-500">A chat opens automatically for every order you place or receive.</p></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
          <div className="md:col-span-4 bg-white border border-stone-200 rounded-2xl overflow-hidden divide-y divide-stone-100 max-h-[32rem] overflow-y-auto">
            {threads.map((t) => (
              <button key={keyOf(t)} onClick={() => setSelected(keyOf(t))} className={`w-full text-left px-4 py-3 flex gap-3 hover:bg-stone-50 ${selected === keyOf(t) ? 'bg-stone-100' : ''}`}>
                <span className="w-9 h-9 rounded-full bg-stone-900 text-white text-xs font-bold flex items-center justify-center shrink-0">{t.otherName.charAt(0).toUpperCase()}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2"><b className="text-xs text-stone-900 truncate">{t.otherName}</b><TimeAgo ts={t.lastTs} className="text-[10px] text-stone-500 shrink-0" /></span>
                  <span className="block text-[11px] text-stone-500 truncate">Order {t.orderNumber} • {t.myRole === 'buyer' ? 'Seller' : 'Buyer'}</span>
                  <span className="block text-[11px] text-stone-700 truncate">{t.hasMessages ? t.lastMessage : 'No messages yet - say hello'}</span>
                </span>
                {t.unread > 0 && <span className="self-center min-w-5 h-5 px-1.5 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">{t.unread}</span>}
              </button>
            ))}
          </div>
          <div className="md:col-span-8 bg-white border border-stone-200 rounded-2xl flex flex-col h-[32rem]">
            {thread ? (<>
              <div className="px-5 py-3 border-b border-stone-100"><div className="text-sm font-bold font-serif text-stone-900">{thread.otherName}</div><div className="text-[11px] text-stone-500 truncate">Order {thread.orderNumber} • {thread.items}</div></div>
              <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-stone-50/50">
                {messages.length === 0 && <p className="text-center text-xs text-stone-500 pt-10">Start the conversation about this order, for example ask about delivery or item condition.</p>}
                {messages.map((m) => (
                  <div key={m.id} className={`flex ${m.mine ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-xs ${m.mine ? 'bg-stone-900 text-white rounded-br-md' : 'bg-white border border-stone-200 text-stone-800 rounded-bl-md'}`}>
                      <div className="whitespace-pre-wrap break-words">{m.body}</div>
                      <TimeAgo ts={m.createdTs} className={`block mt-1 text-[10px] ${m.mine ? 'text-stone-300' : 'text-stone-500'}`} />
                    </div>
                  </div>
                ))}
                <div ref={bottomRef} />
              </div>
              <form onSubmit={send} className="p-3 border-t border-stone-100 flex gap-2">
                <input id="order-chat-input" value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={1000} placeholder="Type a message..." className="flex-1 bg-stone-50 border border-stone-200 rounded-xl px-3.5 py-2 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400" />
                <button id="order-chat-send" disabled={!draft.trim() || sending} className="px-4 rounded-xl bg-stone-900 text-white disabled:opacity-40"><Send className="w-4 h-4" /></button>
              </form>
            </>) : <div className="flex-1 flex items-center justify-center text-xs text-stone-500">Select a conversation</div>}
          </div>
        </div>
      )}
    </div>
  );
};
