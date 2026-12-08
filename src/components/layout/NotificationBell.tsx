import React, { useEffect, useRef, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { TimeAgo } from '../../lib/timeAgo';
import { AppNotification, markNotificationRead, refreshNotifications, resetNotifications, setChatTarget, useNotifications } from '../../lib/notificationStore';
import { Avatar } from '../common/Avatar';

export const NotificationBell: React.FC = () => {
  const { setActiveView, showToast, currentUser } = useApp();
  const { items, unread } = useNotifications();
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  // Poll for new activity (likes, comments, follows, orders, messages) and pop a toast for each new one.
  useEffect(() => {
    let active = true;
    const poll = () => {
      if (document.visibilityState === 'hidden') return;
      refreshNotifications().then((fresh) => { if (active) fresh.slice(0, 3).forEach((n) => showToast(`${n.actorName} ${n.text}`, 'info')); }).catch(() => {});
    };
    poll();
    const timer = window.setInterval(poll, 10000);
    return () => { active = false; window.clearInterval(timer); resetNotifications(); };
  }, [currentUser.id]);

  useEffect(() => {
    const close = (e: MouseEvent) => { if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const openNotification = (n: AppNotification) => {
    void markNotificationRead(n.id).catch(() => {});
    setOpen(false);
    if (n.type === 'message' || n.type === 'order') {
      const [orderId, sellerId] = (n.refId || '').split(':');
      if (orderId && sellerId) setChatTarget({ orderId, sellerId });
      setActiveView('messages');
    } else setActiveView('social-feed');
  };

  return (
    <div className="relative" ref={boxRef}>
      <button id="header-notifications-btn" onClick={() => setOpen((v) => !v)} className="relative p-2 rounded-xl text-stone-600 hover:text-stone-900 hover:bg-stone-100 transition-colors" title="Notifications">
        <Bell className="w-5 h-5" />
        {unread > 0 && <span className="absolute top-1 right-1 min-w-4 h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">{unread > 9 ? '9+' : unread}</span>}
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-80 max-w-[85vw] bg-white border border-stone-200 rounded-2xl shadow-xl z-50 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-stone-100">
            <span className="text-sm font-bold font-serif text-stone-900">Notifications</span>
            {unread > 0 && <button onClick={() => void markNotificationRead().catch(() => {})} className="flex items-center gap-1 text-[11px] font-semibold text-stone-600 hover:text-stone-900"><CheckCheck className="w-3.5 h-3.5" />Mark all as read</button>}
          </div>
          <div className="max-h-96 overflow-y-auto divide-y divide-stone-100">
            {items.length === 0 && <p className="p-6 text-center text-xs text-stone-500">No notifications yet. Likes, comments, followers, orders and messages will appear here.</p>}
            {items.map((n) => (
              <button key={n.id} onClick={() => openNotification(n)} className={`w-full text-left flex gap-3 px-4 py-3 hover:bg-stone-50 ${n.isRead ? '' : 'bg-stone-50/70'}`}>
                <Avatar src={n.actorAvatar} name={n.actorName} className="w-8 h-8 rounded-full" />
                <span className="min-w-0 flex-1">
                  <span className="block text-xs text-stone-800"><b>{n.actorName}</b> {n.text}</span>
                  <TimeAgo ts={n.createdTs} className="text-[10px] text-stone-500" />
                </span>
                {!n.isRead && <span className="w-2 h-2 rounded-full bg-rose-500 mt-1.5 shrink-0" />}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
