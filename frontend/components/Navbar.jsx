"use client";
import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTheme } from 'next-themes';
import { Bell, Moon, Sun, Sparkles, Menu, UserCircle2, Clock, AlertTriangle } from 'lucide-react';
import { useToasts } from './ToastProvider.jsx';

export default function Navbar({ onToggleSidebar }) {
  const { theme, setTheme } = useTheme();
  const pathname = usePathname();
  const { toasts } = useToasts();

  const isActive = (href) => pathname === href;

  return (
    <nav className="navbar backdrop-blur-xl border border-white/20 dark:border-slate-700/50 rounded-none">
      {/* Left: Brand + Menu */}
      <div className="flex items-center gap-3">
        <button
          aria-label="Open menu"
          className="md:hidden btn-icon"
          onClick={() => onToggleSidebar && onToggleSidebar()}
        >
          <Menu size={18} />
        </button>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 via-blue-500 to-cyan-400 grid place-items-center shadow-md">
            <Sparkles size={18} className="text-white" />
          </div>
          <div>
            <div className="text-slate-900 dark:text-white font-extrabold tracking-tight">PPE AI Monitor</div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Real-time PPE Compliance</div>
          </div>
        </div>
      </div>

      {/* Center: Nav links */}
      <div className="hidden md:flex items-center gap-6 flex-1 justify-center">
        <NavLink href="/" label="Dashboard" active={isActive('/')} />
        <NavLink href="/cctv" label="CCTV" active={isActive('/cctv')} />
        <NavLink href="/history" label="History" active={isActive('/history')} />
        <NavLink href="/settings" label="Settings" active={isActive('/settings')} />
      </div>

      {/* Right: actions */}
      <div className="flex items-center gap-2">
        <NotificationsButton toasts={toasts} />
        <button
          className="btn-icon"
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          title="Toggle theme"
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <button className="btn btn-secondary px-3 py-2">
          <span className="inline-flex items-center gap-2"><UserCircle2 size={18} /> Admin</span>
        </button>
      </div>
    </nav>
  );
}

function NavLink({ href, label, active }) {
  const base = 'main-menu-link';
  const activeCls = active ? 'text-blue-600 dark:text-blue-400 underline underline-offset-8 decoration-2' : '';
  return (
    <Link href={href} className={`${base} ${activeCls}`}>
      {label}
    </Link>
  );
}

function NotificationsButton({ toasts = [] }) {
  const [open, setOpen] = React.useState(false);
  const unseenCount = Math.min(9, toasts.length);
  return (
    <div className="relative">
      <button
        className="btn-icon relative"
        title="Notifications"
        aria-label="Notifications"
        onClick={() => setOpen((v) => !v)}
      >
        <Bell size={18} />
        {unseenCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[1.1rem] h-4 px-1 bg-red-500 text-white text-[10px] rounded-full grid place-items-center font-bold">
            {unseenCount}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-80 p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 backdrop-blur shadow-xl">
          <div className="text-sm font-semibold text-slate-800 dark:text-slate-200 mb-2">Notifications</div>
          <div className="max-h-72 overflow-auto space-y-2">
            {toasts.length === 0 ? (
              <div className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">No notifications</div>
            ) : (
              toasts.slice(0, 6).map((t) => (
                <div key={t.id} className="flex items-start gap-2 p-2 rounded-lg bg-slate-50/80 dark:bg-slate-800/60">
                  <div className="mt-0.5 text-amber-600"><AlertTriangle size={14} /></div>
                  <div className="flex-1">
                    <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">{t.title || 'Event'}</div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-400">{t.message}</div>
                  </div>
                  <div className="text-[10px] text-slate-400 inline-flex items-center gap-1">
                    <Clock size={12} /> {timeAgo(t.createdAt)}
                  </div>
                </div>
              ))
            )}
          </div>
          <div className="mt-2 text-right">
            <button className="text-xs text-blue-600 dark:text-blue-400" onClick={() => setOpen(false)}>Close</button>
          </div>
        </div>
      )}
    </div>
  );
}

function timeAgo(ts) {
  const s = Math.max(1, Math.floor((Date.now() - ts) / 1000));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  return `${h}h`;
}

