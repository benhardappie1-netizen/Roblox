import {
  Coins,
  Search,
  Settings,
  X,
  LogOut,
} from 'lucide-react';
import type { NavTab, PublicRobloxPlayer, UserProfile } from '../types';
import { AvatarView } from './AvatarView';

interface SidebarProps {
  activeTab: NavTab;
  onNavigate: (tab: NavTab) => void;
  expanded: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  profile: UserProfile;
  linkedRobloxPlayer?: PublicRobloxPlayer | null;
  onLogout: () => void;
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

export function Sidebar({
  activeTab,
  onNavigate,
  expanded,
  mobileOpen,
  onCloseMobile,
  profile,
  linkedRobloxPlayer,
  onLogout,
}: SidebarProps) {
  const handleSelect = (tab: NavTab) => {
    onNavigate(tab);
    onCloseMobile();
  };

  const meBackgroundImageUrl =
    profile.bannerBgImageUrl ||
    (!profile.bannerBgColor ? linkedRobloxPlayer?.equippedBackground?.imageUrl : null) ||
    null;
  const meBackgroundColor = !meBackgroundImageUrl ? profile.bannerBgColor : undefined;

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
          alt={linkedRobloxPlayer?.displayName ?? profile.displayName}
          size="xs"
          className="!w-7 !h-7 !rounded-full bg-[#D7DCE6] dark:bg-[#D7DCE6]"
        />
      ),
    },
  ];

  const expandedExtraItems: Array<{
    id: NavTab;
    label: string;
    icon: typeof Coins;
  }> = [
    { id: 'players', label: 'Players Search', icon: Search },
    { id: 'robux', label: 'Robux (Sim)', icon: Coins },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const renderRail = (isMobileDrawer: boolean) => {
    const showExpanded = isMobileDrawer || expanded;

    return (
      <div className="flex flex-col h-full bg-[#E6E8ED] dark:bg-[#0D0E11] border-r border-neutral-300 dark:border-[#1E2026]">
        {isMobileDrawer && (
          <div className="h-14 px-4 flex items-center justify-between border-b border-neutral-200 dark:border-[#26282E]">
            <span className="font-display font-bold text-sm text-neutral-900 dark:text-white">
              Menu
            </span>
            <button
              type="button"
              onClick={onCloseMobile}
              className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-[#2A2D34]"
              aria-label="Close sidebar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <nav className="flex-1 py-3 px-2 space-y-2 overflow-y-auto bg-[#E6E8ED] dark:bg-[#0D0E11]" aria-label="Primary">
          {primaryRailItems.map((item) => {
            const isActive = activeTab === item.id;

            if (showExpanded) {
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-neutral-100 dark:bg-[#2A2D34] text-neutral-900 dark:text-white font-semibold'
                      : 'text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-[#24262B] hover:text-neutral-900 dark:hover:text-white'
                  }`}
                >
                  {item.renderIcon(isActive)}
                  <span>{item.label}</span>
                </button>
              );
            }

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

          {showExpanded && (
            <div className="pt-2 mt-2 border-t border-neutral-200 dark:border-[#26282E] space-y-1">
              {expandedExtraItems.map((extra) => {
                const Icon = extra.icon;
                const isActive = activeTab === extra.id;
                return (
                  <button
                    key={extra.id}
                    type="button"
                    onClick={() => handleSelect(extra.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-neutral-100 dark:bg-[#2A2D34] text-neutral-900 dark:text-white font-semibold'
                        : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-[#24262B] hover:text-neutral-900 dark:hover:text-white'
                    }`}
                  >
                    <Icon className="w-5 h-5 shrink-0" />
                    <span>{extra.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </nav>

        {/* Bottom Roblox-style emblem & Logout */}
        <div className="p-2 bg-[#E6E8ED] dark:bg-[#0D0E11] border-t border-neutral-300 dark:border-[#1E2026] flex flex-col items-center gap-2">
          {showExpanded ? (
            <button
              type="button"
              onClick={onLogout}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:text-red-500 hover:bg-neutral-100 dark:hover:bg-[#24262B] transition-colors"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span>Log Out</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleSelect('home')}
              title="My Roblox Simulator"
              className="w-10 h-10 rounded-xl flex items-center justify-center text-neutral-900 dark:text-white hover:bg-neutral-100 dark:hover:bg-[#2A2D34] transition-colors"
            >
              <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
                <g transform="rotate(14 12 12)">
                  <path
                    fillRule="evenodd"
                    clipRule="evenodd"
                    d="M3 3H21V21H3V3ZM9.5 9.5V14.5H14.5V9.5H9.5Z"
                    fill="currentColor"
                  />
                </g>
              </svg>
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      <aside
        className={`hidden md:block shrink-0 transition-[width] duration-200 ${
          expanded ? 'w-56' : 'w-[72px]'
        }`}
      >
        <div className="sticky top-14 h-[calc(100vh-3.5rem)]">
          {renderRail(false)}
        </div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[85vw] h-full">
            {renderRail(true)}
          </aside>
        </div>
      )}
    </>
  );
}
