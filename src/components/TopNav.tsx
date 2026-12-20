import { useState, useRef, useEffect } from 'react';
import {
  Search,
  Bell,
  CheckCheck,
  Trash2,
} from 'lucide-react';
import type { NavTab, NotificationItem, PublicRobloxPlayer, UserProfile } from '../types';
import { AvatarView } from './AvatarView';
import { DisplayNameBadgeIcon } from './DisplayNameBadgeIcon';
import { RobuxIcon } from './RobuxIcon';

interface TopNavProps {
  activeTab: NavTab;
  onNavigate: (tab: NavTab) => void;
  onToggleSidebar: () => void;
  profile: UserProfile;
  linkedRobloxPlayer?: PublicRobloxPlayer | null;
  robuxBalance: number;
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
  onClearNotifications: () => void;
  searchQuery: string;
  onSearchSubmit: (query: string) => void;
  onOpenSearchOverlay?: () => void;
}

export function TopNav({
  activeTab,
  onNavigate,
  onToggleSidebar,
  profile,
  linkedRobloxPlayer,
  robuxBalance,
  notifications,
  onMarkAllRead,
  onClearNotifications,
  searchQuery,
  onSearchSubmit,
  onOpenSearchOverlay,
}: TopNavProps) {
  const [notifOpen, setNotifOpen] = useState(false);
  const [localQuery, setLocalQuery] = useState(searchQuery);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setLocalQuery(searchQuery);
  }, [searchQuery]);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    }
    if (notifOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [notifOpen]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchSubmit(localQuery);
  };

  return (
    <header className="sticky top-0 z-30 h-14 bg-[#E6E8ED] dark:bg-[#0D0E11] border-b border-neutral-300 dark:border-[#1E2026] px-3 sm:px-4 flex items-center justify-between gap-4">
      {/* Left: Roblox 3-line Menu + Blue Dot, Brand */}
      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="relative w-11 h-9 rounded-lg inline-flex items-center justify-center text-neutral-800 dark:text-white hover:bg-neutral-100 dark:hover:bg-[#24262B] transition-colors"
          aria-label="Toggle navigation sidebar"
        >
          <svg viewBox="0 0 24 24" fill="none" className="w-6 h-6" aria-hidden="true">
            <line x1="4" y1="7" x2="15.5" y2="7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <line x1="4" y1="12" x2="20" y2="12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <line x1="4" y1="17" x2="20" y2="17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <circle cx="18.5" cy="6.5" r="3" fill="#335FFF" />
          </svg>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="flex items-center text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-white rounded-lg py-1 px-1"
          aria-label="My Roblox Simulator Home"
        >
          <span className="hidden" aria-hidden="true">
            <span />
          </span>
          <span className="inline-flex items-center font-display font-black text-[22px] leading-none tracking-[0.02em] text-[#191919] dark:text-white select-none">
            <span className="inline-flex items-center h-[18px] leading-[18px] font-black [-webkit-text-stroke:1px_currentColor] [paint-order:stroke_fill]">
              R
            </span>
            <svg
              viewBox="0 0 24 24"
              className="w-[20px] h-[20px] mx-[1px] shrink-0"
              aria-hidden="true"
            >
              <g transform="rotate(14 12 12)">
                <path
                  fillRule="evenodd"
                  clipRule="evenodd"
                  d="M3.1 3.1H20.9V20.9H3.1V3.1ZM10 10V14H14V10H10Z"
                  fill="currentColor"
                />
              </g>
            </svg>
            <span className="inline-flex items-center h-[18px] leading-[18px] font-black tracking-[0.03em] [-webkit-text-stroke:1px_currentColor] [paint-order:stroke_fill]">
              BLOX
            </span>
          </span>
        </button>
      </div>

      {/* Center: Roblox Pill Search Bar */}
      <div className="hidden md:flex flex-1 justify-center px-4">
        <form onSubmit={handleFormSubmit} className="relative w-full max-w-md">
          <Search className="w-4 h-4 text-neutral-500 dark:text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={localQuery}
            onFocus={(e) => {
              if (onOpenSearchOverlay) {
                e.currentTarget.blur();
                onOpenSearchOverlay();
              }
            }}
            onClick={(e) => {
              if (onOpenSearchOverlay) {
                e.currentTarget.blur();
                onOpenSearchOverlay();
              }
            }}
            onChange={(e) => {
              setLocalQuery(e.target.value);
              onSearchSubmit(e.target.value);
            }}
            placeholder="Search"
            aria-label="Search experiences"
            className="w-full h-9 pl-10 pr-4 text-sm rounded-full bg-neutral-100 dark:bg-[#24262B] text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-500 dark:placeholder:text-neutral-400 border border-transparent focus:border-neutral-300 dark:focus:border-[#3A3D45] focus:outline-none transition-colors cursor-text"
          />
        </form>
      </div>

      {/* Right: Profile, Simulated Robux, Notifications, Divider, Settings/Panel */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <button
          type="button"
          onClick={() => onNavigate('profile')}
          className={`flex items-center gap-2.5 pl-0.5 pr-1.5 py-0.5 rounded-full transition-colors shrink-0 ${
            activeTab === 'profile'
              ? 'bg-neutral-100 dark:bg-[#2A2D34]'
              : 'hover:bg-neutral-100 dark:hover:bg-[#24262B]'
          }`}
          aria-label="Open profile"
        >
          <AvatarView
            style={profile.avatarStyle}
            bgColor={profile.avatarBgColor}
            imageUrl={linkedRobloxPlayer?.avatarHeadshotUrl}
            alt={linkedRobloxPlayer?.displayName ?? profile.displayName}
            size="xs"
            className="!w-8 !h-8 !rounded-full bg-neutral-200 dark:bg-[#2B2D33]"
          />
          <span className="hidden sm:inline-flex items-center gap-1.5 text-sm font-semibold tracking-[-0.01em] text-neutral-900 dark:text-white shrink-0">
            <span className="max-w-[140px] truncate">
              {linkedRobloxPlayer?.displayName ?? profile.displayName}
            </span>
            <DisplayNameBadgeIcon
              badge={profile.displayNameBadge ?? 'plus'}
              className="w-[16px] h-[16px] shrink-0"
            />
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('robux')}
          title={`Simulated Robux Wallet: ${robuxBalance.toLocaleString()} R$ (Simulated)`}
          aria-label={`Open Simulated Robux Wallet (${robuxBalance.toLocaleString()} Simulated Robux)`}
          className={`w-9 h-9 rounded-lg inline-flex items-center justify-center shrink-0 transition-colors ${
            activeTab === 'robux'
              ? 'bg-neutral-200 dark:bg-[#2A2D34] text-neutral-900 dark:text-white'
              : 'text-neutral-800 dark:text-white hover:bg-neutral-100 dark:hover:bg-[#24262B]'
          }`}
        >
          <RobuxIcon className="w-[22px] h-[22px]" />
          <span className="sr-only">{robuxBalance.toLocaleString()}</span>
        </button>

        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            aria-label="Open notifications"
            className="relative w-9 h-9 rounded-lg inline-flex items-center justify-center text-neutral-800 dark:text-white hover:bg-neutral-100 dark:hover:bg-[#24262B] transition-colors"
          >
            <Bell className="w-[21px] h-[21px]" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[20px] h-[18px] px-1.5 rounded-full bg-[#335FFF] text-white text-[11px] font-bold leading-none flex items-center justify-center tabular-nums">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl bg-white dark:bg-[#1F2127] border border-neutral-200 dark:border-[#2E313A] shadow-2xl z-40 overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-200 dark:border-[#2E313A]">
                <span className="font-display font-semibold text-sm text-neutral-900 dark:text-white">
                  Notifications
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onMarkAllRead}
                    className="inline-flex items-center gap-1 text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white px-2 py-1 rounded-md hover:bg-neutral-100 dark:hover:bg-[#2A2D34]"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    Mark read
                  </button>
                  <button
                    type="button"
                    onClick={onClearNotifications}
                    className="inline-flex items-center gap-1 text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:text-red-500 px-2 py-1 rounded-md hover:bg-neutral-100 dark:hover:bg-[#2A2D34]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Clear
                  </button>
                </div>
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-neutral-100 dark:divide-[#2A2D34]">
                {notifications.length === 0 ? (
                  <div className="py-10 px-4 text-center text-sm text-neutral-500 dark:text-neutral-400">
                    No notifications right now.
                  </div>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`px-4 py-3 ${
                        n.read ? 'bg-transparent' : 'bg-neutral-50 dark:bg-white/[0.04]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                          {n.title}
                        </p>
                        <span className="text-[11px] text-neutral-500 dark:text-neutral-400 tabular-nums shrink-0">
                          {new Date(n.timestamp).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1 leading-relaxed">
                        {n.message}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <span
          className="h-5 w-px bg-neutral-300 dark:bg-[#32353E] mx-0.5 shrink-0"
          aria-hidden="true"
        />

        <button
          type="button"
          onClick={() => onNavigate('settings')}
          title="Settings"
          aria-label="Open Settings"
          className={`w-9 h-9 rounded-lg inline-flex items-center justify-center transition-colors ${
            activeTab === 'settings'
              ? 'bg-neutral-200 dark:bg-[#2A2D34] text-neutral-900 dark:text-white'
              : 'text-neutral-800 dark:text-white hover:bg-neutral-100 dark:hover:bg-[#24262B]'
          }`}
        >
          <svg viewBox="0 0 24 24" fill="none" className="w-[22px] h-[22px]" aria-hidden="true">
            <rect
              x="3.5"
              y="5"
              width="17"
              height="14"
              rx="2.75"
              stroke="currentColor"
              strokeWidth="1.9"
            />
            <line
              x1="15.5"
              y1="5.5"
              x2="15.5"
              y2="18.5"
              stroke="currentColor"
              strokeWidth="1.8"
            />
            <path
              d="M10.5 9.5L8 12L10.5 14.5"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>
    </header>
  );
}
