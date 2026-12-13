import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'wouter';
import { Bell, CheckCheck, Circle } from 'lucide-react';
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
  type NotificationRecord,
} from '@/lib/platform-api';

function formatRelative(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 1000));
  if (diffSec < 60) return 'just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}

export function NotificationsBell({ enabled = true }: { enabled?: boolean }) {
  const [open, setOpen] = useState(false);
  const [, setLocation] = useLocation();
  const containerRef = useRef<HTMLDivElement>(null);

  const query = useNotifications(enabled);
  const markRead = useMarkNotificationRead();
  const markAll = useMarkAllNotificationsRead();

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!enabled) return null;

  const unread = query.data?.unreadCount ?? 0;
  const items = query.data?.notifications ?? [];

  const handleSelect = (item: NotificationRecord) => {
    if (!item.read) {
      markRead.mutate(item.id);
    }
    setOpen(false);
    setLocation(item.link || '/requests');
  };

  return (
    <div className="notif-wrap" ref={containerRef}>
      <button
        type="button"
        className="icon-button notif-bell-btn"
        aria-label={`Notifications${unread > 0 ? `, ${unread} unread` : ''}`}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <Bell size={18} />
        {unread > 0 && <span className="notif-badge">{unread > 9 ? '9+' : unread}</span>}
      </button>

      {open && (
        <div className="notif-dropdown" role="menu" aria-label="Notifications">
          <div className="notif-dropdown-head">
            <b>Notifications</b>
            {unread > 0 && (
              <button
                type="button"
                className="text-link notif-mark-all"
                onClick={() => markAll.mutate()}
                disabled={markAll.isPending}
              >
                <CheckCheck size={14} /> Mark all read
              </button>
            )}
          </div>

          {items.length === 0 ? (
            <div className="notif-empty">No notifications yet.</div>
          ) : (
            <div className="notif-list">
              {items.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  className={`notif-item ${item.read ? 'notif-read' : 'notif-unread'}`}
                  onClick={() => handleSelect(item)}
                >
                  <div className="notif-item-top">
                    {!item.read && <Circle size={8} fill="#00D9F5" stroke="#00D9F5" />}
                    <span className="notif-item-title">{item.title}</span>
                    <small>{formatRelative(item.createdAt)}</small>
                  </div>
                  <p className="notif-item-body">{item.body}</p>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
