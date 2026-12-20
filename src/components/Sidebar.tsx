import { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  Backpack,
  Bookmark,
  ChevronDown,
  GraduationCap,
  History,
  Mail,
  Settings,
  Shield,
  Users,
  UsersRound,
} from 'lucide-react';
import type { NavTab, PublicRobloxPlayer, UserProfile } from '../types';
import { AvatarView } from './AvatarView';
import { RobuxIcon } from './RobuxIcon';

interface SidebarProps {
  activeTab: NavTab;
  onNavigate: (tab: NavTab) => void;
  onOpenPlusTab: () => void;
  drawerOpen: boolean;
  onCloseDrawer: () => void;
  profile: UserProfile;
  linkedRobloxPlayer?: PublicRobloxPlayer | null;
  robuxBalance: number;
  friendsCount: number;
  unreadCount: number;
  onLogout: () => void;
  onShowInfo: (title: string, description: string) => void;
}

function RobloxHomeIcon({ active }: { active: boolean }) {
  if (active) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className="w-6 h-6 shrink-0" aria-hidden="true">
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M12 3.2L3.5 9.8V19.2C3.5 19.92 4.08 20.5 4.8 20.5H19.2C19.92 20.5 20.5 19.92 20.5 19.2V9.8L12 3.2ZM9.8 14.5H14.2V18.3H9.8V14.5Z"
          fill="currentColor"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" className="w-6 h-6 shrink-0" aria-hidden="true">
      <path
        d="M4.2 10.2L12 4L19.8 10.2V19.1C19.8 19.6 19.4 20 18.9 20H5.1C4.6 20 4.2 19.6 4.2 19.1V10.2Z"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <rect x="10" y="14.2" width="4" height="5.3" rx="0.6" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

function RobloxMomentsIcon({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="w-6 h-6 shrink-0" aria-hidden="true">
      <g transform="rotate(11 12 12)">
        <rect
          x="4.5"
          y="4.5"
          width="15"
          height="15"
          rx="2.6"
          stroke="currentColor"
          strokeWidth={active ? '2.1' : '1.85'}
        />
        <path
          d="M10.2 8.7L15.4 12L10.2 15.3V8.7Z"
          fill="currentColor"
        />
      </g>
    </svg>
  );
}

function RobloxChatIcon({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="w-6 h-6 shrink-0" aria-hidden="true">
      <path
        d="M4.5 5.5C4.5 4.67 5.17 4 6 4H18C18.83 4 19.5 4.67 19.5 5.5V15C19.5 15.83 18.83 16.5 18 16.5H14.4L12 19.3L9.6 16.5H6C5.17 16.5 4.5 15.83 4.5 15V5.5Z"
        stroke="currentColor"
        strokeWidth={active ? '2.1' : '1.85'}
        strokeLinejoin="round"
      />
      <line x1="8.7" y1="8.7" x2="15.3" y2="8.7" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
      <line x1="10.2" y1="12" x2="13.8" y2="12" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  );
}

function RobloxPlusHexIcon({ className = 'w-[22px] h-[22px]' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={`${className} shrink-0`} aria-hidden="true">
      <path
        d="M12 2.8L20 7.4V16.6L12 21.2L4 16.6V7.4L12 2.8Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M9.6 16V9.2C9.6 8.65 10.05 8.2 10.6 8.2H13.3C14.85 8.2 15.9 9.15 15.9 10.6C15.9 12.05 14.85 13 13.3 13H9.6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function RobloxSquareIcon({ className = 'w-[21px] h-[21px]' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} shrink-0`} aria-hidden="true">
      <g transform="rotate(14 12 12)">
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M3 3H21V21H3V3ZM9.5 9.5V14.5H14.5V9.5H9.5Z"
          fill="currentColor"
        />
      </g>
    </svg>
  );
}

export function Sidebar({
  activeTab,
  onNavigate,
  onOpenPlusTab,
  drawerOpen,
  onCloseDrawer,
  profile,
  linkedRobloxPlayer,
  robuxBalance,
  friendsCount,
  unreadCount,
  onLogout,
  onShowInfo,
}: SidebarProps) {
  const [accountExpanded, setAccountExpanded] = useState(false);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseDrawer();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen, onCloseDrawer]);

  const handleSelect = (tab: NavTab) => {
    onNavigate(tab);
    onCloseDrawer();
  };

  const meBackgroundImageUrl =
    profile.bannerBgImageUrl ||
    (!profile.bannerBgColor ? linkedRobloxPlayer?.equippedBackground?.imageUrl : null) ||
    null;
  const meBackgroundColor = !meBackgroundImageUrl ? profile.bannerBgColor : undefined;

  const displayName = linkedRobloxPlayer?.displayName ?? profile.displayName;
  const handleName = linkedRobloxPlayer?.name ?? profile.username;
  const resolvedFriendsBadge = (() => {
    const count = linkedRobloxPlayer?.friendsCount ?? friendsCount;
    if (count <= 0) return null;
    return count > 99 ? '99+' : String(count);
  })();
  const resolvedMessagesBadge = unreadCount > 0 ? (unreadCount > 99 ? '99+' : String(unreadCount)) : null;

  const primaryRailItems: Array<{
    id: NavTab;
    label: string;
    renderIcon: (active: boolean) => React.ReactNode;
  }> = [
    {
      id: 'home',
      label: 'Home',
      renderIcon: (active) => <RobloxHomeIcon active={active} />,
    },
    {
      id: 'games',
      label: 'Moments',
      renderIcon: (active) => <RobloxMomentsIcon active={active} />,
    },
    {
      id: 'friends',
      label: 'Chat',
      renderIcon: (active) => <RobloxChatIcon active={active} />,
    },
    {
      id: 'profile',
      label: 'Me',
      renderIcon: () => (
        <AvatarView
          style={profile.avatarStyle}
          bgColor={profile.avatarBgColor}
          imageUrl={linkedRobloxPlayer?.avatarHeadshotUrl}
          backgroundImageUrl={meBackgroundImageUrl}
          backgroundColor={meBackgroundColor}
          alt={displayName}
          size="xs"
          className="!w-7 !h-7 !rounded-full bg-[#D7DCE6] dark:bg-[#D7DCE6]"
        />
      ),
    },
  ];

  const drawerMainItems: Array<{
    id: string;
    label: string;
    icon: React.ReactNode;
    badge?: string | null;
    onClick: () => void;
  }> = [
    {
      id: 'favorites',
      label: 'Favorites',
      icon: <Bookmark className="w-[21px] h-[21px] stroke-[1.9] shrink-0" />,
      onClick: () => handleSelect('profile'),
    },
    {
      id: 'continue',
      label: 'Continue Playing',
      icon: <History className="w-[21px] h-[21px] stroke-[1.9] shrink-0" />,
      onClick: () => handleSelect('home'),
    },
    {
      id: 'friends',
      label: 'Friends',
      icon: <Users className="w-[21px] h-[21px] stroke-[1.9] shrink-0" />,
      badge: resolvedFriendsBadge,
      onClick: () => handleSelect('friends'),
    },
    {
      id: 'communities',
      label: 'Communities',
      icon: <UsersRound className="w-[21px] h-[21px] stroke-[1.9] shrink-0" />,
      onClick: () => handleSelect('players'),
    },
    {
      id: 'inventory',
      label: 'Inventory',
      icon: <Backpack className="w-[21px] h-[21px] stroke-[1.9] shrink-0" />,
      onClick: () => handleSelect('profile'),
    },
    {
      id: 'trades',
      label: 'Trades',
      icon: <ArrowLeftRight className="w-[21px] h-[21px] stroke-[1.9] shrink-0" />,
      onClick: () => handleSelect('robux'),
    },
    {
      id: 'messages',
      label: 'Messages',
      icon: <Mail className="w-[21px] h-[21px] stroke-[1.9] shrink-0" />,
      badge: resolvedMessagesBadge,
      onClick: () => handleSelect('friends'),
    },
    {
      id: 'plus',
      label: 'Roblox Plus',
      icon: <RobloxPlusHexIcon className="w-[21px] h-[21px]" />,
      onClick: () => {
        onOpenPlusTab();
        onCloseDrawer();
      },
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: <Settings className="w-[21px] h-[21px] stroke-[1.9] shrink-0" />,
      onClick: () => handleSelect('settings'),
    },
    {
      id: 'help',
      label: 'Help & Safety',
      icon: <Shield className="w-[21px] h-[21px] stroke-[1.9] shrink-0" />,
      onClick: () => handleSelect('settings'),
    },
  ];

  const drawerSecondaryItems: Array<{
    id: string;
    label: string;
    icon: React.ReactNode;
    onClick: () => void;
  }> = [
    {
      id: 'learn',
      label: 'Learn',
      icon: <GraduationCap className="w-[21px] h-[21px] stroke-[1.9] shrink-0" />,
      onClick: () => handleSelect('games'),
    },
    {
      id: 'create',
      label: 'Create',
      icon: <RobloxSquareIcon className="w-[20px] h-[20px]" />,
      onClick: () => handleSelect('games'),
    },
  ];

  return (
    <>
      {/* Slim Desktop Left Rail */}
      <aside className="hidden md:block shrink-0 w-[72px]">
        <div
          data-app-chrome="true"
          className="sticky top-14 h-[calc(100vh-3.5rem)] flex flex-col bg-[#E6E8ED] dark:bg-[#0D0E11] border-r border-neutral-300 dark:border-[#1E2026]"
        >
          <nav className="flex-1 py-3 px-2 space-y-2 overflow-y-auto" aria-label="Primary">
            {primaryRailItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`w-full flex flex-col items-center justify-center gap-1.5 py-2 px-1 rounded-xl transition-colors ${
                    isActive
                      ? 'text-neutral-950 dark:text-white'
                      : 'text-neutral-500 dark:text-[#C4C7CE] hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100/70 dark:hover:bg-[#24262B]/60'
                  }`}
                >
                  {item.renderIcon(isActive)}
                  <span className="text-[11px] font-medium leading-none">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="p-2 border-t border-neutral-300 dark:border-[#1E2026] flex flex-col items-center">
            <button
              type="button"
              onClick={() => handleSelect('home')}
              title="My Roblox Simulator"
              className="w-10 h-10 rounded-xl flex items-center justify-center text-neutral-900 dark:text-white hover:bg-neutral-100 dark:hover:bg-[#2A2D34] transition-colors"
            >
              <RobloxSquareIcon className="w-5 h-5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Slide-out Navigation Drawer (matches the connected screenshots on both mobile & desktop) */}
      {drawerOpen && (
        <div className="fixed inset-x-0 top-14 bottom-0 z-50 flex">
          <div
            className="fixed inset-x-0 top-14 bottom-0 bg-black/60 backdrop-blur-[1px]"
            onClick={onCloseDrawer}
            aria-hidden="true"
          />

          <aside
            data-app-drawer="true"
            aria-label="Navigation menu"
            className="relative z-10 w-[300px] sm:w-[320px] max-w-[84vw] h-full bg-white dark:bg-[#121316] border-r border-neutral-200 dark:border-[#23252C] text-neutral-900 dark:text-white flex flex-col shadow-2xl overflow-y-auto"
          >
            <div className="px-4 pt-5 pb-7 flex flex-col flex-1">
              {/* Profile Header Row */}
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => handleSelect('profile')}
                  className="flex items-center gap-3.5 min-w-0 flex-1 text-left rounded-xl py-1 -mx-1 px-1 hover:bg-neutral-100 dark:hover:bg-white/[0.04] transition-colors"
                >
                  <AvatarView
                    style={profile.avatarStyle}
                    bgColor={profile.avatarBgColor}
                    imageUrl={linkedRobloxPlayer?.avatarHeadshotUrl}
                    backgroundImageUrl={meBackgroundImageUrl}
                    backgroundColor={meBackgroundColor}
                    alt={displayName}
                    size="sm"
                    className="!w-14 !h-14 !rounded-full bg-[#24262C] shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-[16px] font-bold leading-snug text-neutral-900 dark:text-white truncate">
                      {displayName}
                    </p>
                    <p className="text-[13px] text-neutral-500 dark:text-[#A4A8B3] truncate">
                      @{handleName}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setAccountExpanded((prev) => !prev)}
                  aria-label="Toggle account options"
                  className="w-9 h-9 rounded-full inline-flex items-center justify-center text-neutral-600 dark:text-[#D5D8DF] hover:bg-neutral-100 dark:hover:bg-white/[0.06] shrink-0 transition-colors"
                >
                  <ChevronDown
                    className={`w-5 h-5 transition-transform duration-150 ${
                      accountExpanded ? 'rotate-180' : ''
                    }`}
                  />
                </button>
              </div>

              {accountExpanded && (
                <div className="mt-2.5 px-3 py-2 rounded-xl bg-neutral-100 dark:bg-[#1C1E24] flex items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => handleSelect('profile')}
                    className="font-semibold text-neutral-800 dark:text-white hover:underline"
                  >
                    View Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelect('players')}
                    className="font-semibold text-blue-600 dark:text-[#6685FF] hover:underline"
                  >
                    Change Linked Account
                  </button>
                </div>
              )}

              {/* Robux Balance Card */}
              <div className="mt-4 rounded-2xl border border-neutral-200 dark:border-[#2C2F38] bg-neutral-50 dark:bg-[#17181C] px-3.5 py-2.5 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => handleSelect('robux')}
                  className="inline-flex items-center gap-2.5 min-w-0"
                >
                  <RobuxIcon className="w-[22px] h-[22px] text-neutral-900 dark:text-white shrink-0" />
                  <span className="text-[16px] font-bold tabular-nums text-neutral-900 dark:text-white truncate">
                    {robuxBalance.toLocaleString()}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelect('robux')}
                  className="h-9 px-3.5 rounded-xl bg-neutral-200 dark:bg-[#272A32] hover:bg-neutral-300 dark:hover:bg-[#323640] text-[13px] font-semibold text-neutral-900 dark:text-white whitespace-nowrap shrink-0 transition-colors"
                >
                  Buy Robux
                </button>
              </div>

              {/* Primary Drawer Links */}
              <nav className="mt-4 space-y-0.5" aria-label="Account menu">
                {drawerMainItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={item.onClick}
                    className="w-full h-11 px-2 rounded-xl flex items-center justify-between gap-3 text-[15px] font-bold text-neutral-900 dark:text-white hover:bg-neutral-100 dark:hover:bg-white/[0.06] transition-colors"
                  >
                    <span className="inline-flex items-center gap-3.5 min-w-0">
                      <span className="text-neutral-800 dark:text-white inline-flex items-center justify-center w-6">
                        {item.icon}
                      </span>
                      <span className="truncate">{item.label}</span>
                    </span>

                    {item.badge && (
                      <span className="min-w-[24px] h-[20px] px-2 rounded-full bg-[#335FFF] text-white text-[11px] font-bold leading-none inline-flex items-center justify-center tabular-nums shrink-0">
                        {item.badge}
                      </span>
                    )}
                  </button>
                ))}
              </nav>

              {/* Divider */}
              <div className="my-3.5 border-t border-neutral-200 dark:border-[#24262D]" />

              {/* Secondary Drawer Links (Learn & Create) */}
              <nav className="space-y-0.5" aria-label="Creator links">
                {drawerSecondaryItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={item.onClick}
                    className="w-full h-11 px-2 rounded-xl flex items-center gap-3.5 text-[15px] font-bold text-neutral-900 dark:text-white hover:bg-neutral-100 dark:hover:bg-white/[0.06] transition-colors"
                  >
                    <span className="text-neutral-800 dark:text-white inline-flex items-center justify-center w-6">
                      {item.icon}
                    </span>
                    <span className="truncate">{item.label}</span>
                  </button>
                ))}
              </nav>

              {/* Bottom Stacked Account Buttons (connected second screenshot) */}
              <div className="mt-5 space-y-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onCloseDrawer();
                    onLogout();
                  }}
                  className="w-full h-12 rounded-xl bg-neutral-200 dark:bg-[#272930] hover:bg-neutral-300 dark:hover:bg-[#32353E] text-[15px] font-semibold text-neutral-900 dark:text-white transition-colors"
                >
                  Switch accounts
                </button>
                <button
                  type="button"
                  onClick={() => handleSelect('players')}
                  className="w-full h-12 rounded-xl bg-neutral-200 dark:bg-[#272930] hover:bg-neutral-300 dark:hover:bg-[#32353E] text-[15px] font-semibold text-neutral-900 dark:text-white transition-colors"
                >
                  Quick sign-in
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onCloseDrawer();
                    onLogout();
                  }}
                  className="w-full h-12 rounded-xl bg-neutral-200 dark:bg-[#272930] hover:bg-neutral-300 dark:hover:bg-[#32353E] text-[15px] font-semibold text-neutral-900 dark:text-white transition-colors"
                >
                  Sign out
                </button>
              </div>

              {/* Terms & Privacy Footer */}
              <div className="mt-4 pt-1 flex items-center justify-center gap-6 text-[13px] font-medium text-neutral-500 dark:text-[#C4C7D0]">
                <button
                  type="button"
                  onClick={() => {
                    onCloseDrawer();
                    onShowInfo(
                      'Terms',
                      'My Roblox Simulator is a local fan simulator. Robux balances and transfers are simulated only.',
                    );
                  }}
                  className="hover:text-neutral-900 dark:hover:text-white transition-colors"
                >
                  Terms
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onCloseDrawer();
                    onShowInfo(
                      'Privacy',
                      'Your profile preferences, friends, and simulated balance are saved locally in your browser.',
                    );
                  }}
                  className="hover:text-neutral-900 dark:hover:text-white transition-colors"
                >
                  Privacy
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
