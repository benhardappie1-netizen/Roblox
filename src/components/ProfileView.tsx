import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Award,
  BadgeCheck,
  Calendar,
  Check,
  ChevronRight,
  Copy,
  ExternalLink,
  Gamepad2,
  Link2,
  MoreHorizontal,
  Search,
  Shirt,
  Sparkles,
  ThumbsUp,
  User,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import type {
  AvatarStyle,
  DisplayNameBadge,
  Friend,
  LiveRobloxGame,
  ProfileThemeId,
  PublicRobloxPlayer,
  Transaction,
  UserProfile,
} from '../types';
import { AvatarView } from './AvatarView';
import {
  DisplayNameBadgeIcon,
  RobloxPlusSquareIcon,
  RobloxVerifiedSquareIcon,
} from './DisplayNameBadgeIcon';
import { GameThumbnail } from './GameThumbnail';
import { RobuxIcon } from './RobuxIcon';

interface ProfileViewProps {
  profile: UserProfile;
  linkedRobloxPlayer: PublicRobloxPlayer | null;
  linkedLoading: boolean;
  robuxBalance: number;
  friends: Friend[];
  favoriteGameIds: string[];
  allLoadedGames: LiveRobloxGame[];
  highScores: Record<string, number>;
  transactions: Transaction[];
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  onSyncRobloxUsername: (username: string) => Promise<{ ok: boolean; error?: string }>;
  onUnlinkRobloxProfile: () => void;
  onNotifySaved: () => void;
  onOpenWallet: () => void;
  onSelectGame: (game: LiveRobloxGame) => void;
  onOpenFriendsPage: () => void;
  onInspectPlayer?: (robloxId: number) => void;
}

const AVATAR_STYLES: Array<{ id: AvatarStyle; label: string }> = [
  { id: 'classic', label: 'Classic' },
  { id: 'visor', label: 'Visor' },
  { id: 'builder', label: 'Builder' },
  { id: 'knight', label: 'Knight' },
  { id: 'neon', label: 'Neon' },
  { id: 'astronaut', label: 'Astronaut' },
];

const AVATAR_COLORS = [
  '#18181B',
  '#2563EB',
  '#059669',
  '#DC2626',
  '#4F46E5',
  '#D97706',
];

const BANNER_COLORS = [
  { label: 'Slate', hex: '#C6CAD3' },
  { label: 'Night', hex: '#2B2E36' },
  { label: 'Sky', hex: '#B9CDE8' },
  { label: 'Sage', hex: '#BDCEBF' },
  { label: 'Rose', hex: '#D8C2C7' },
  { label: 'Indigo', hex: '#2E3454' },
];

interface ProfileThemePreset {
  id: ProfileThemeId;
  label: string;
  swatchClass: string;
  wrapperClass: string;
  bannerClass: string;
  avatarRingClass: string;
  pillClass: string;
  actionClass: string;
  accentTextClass: string;
}

const PROFILE_THEMES: ProfileThemePreset[] = [
  {
    id: 'default',
    label: 'Default',
    swatchClass: 'bg-gradient-to-br from-neutral-300 to-neutral-500',
    wrapperClass: '',
    bannerClass: 'bg-[#C6CAD3] dark:bg-[#2B2E36]',
    avatarRingClass: 'ring-[#F2F4F5] dark:ring-[#121215]',
    pillClass: 'bg-[#E3E5EA] dark:bg-[#2B2D33] hover:bg-[#D5D8DF] dark:hover:bg-[#363942] text-neutral-900 dark:text-white',
    actionClass: 'bg-[#E3E5EA] dark:bg-[#2B2D33] hover:bg-[#D5D8DF] dark:hover:bg-[#363942] text-neutral-900 dark:text-white',
    accentTextClass: 'text-neutral-800 dark:text-neutral-200',
  },
  {
    id: 'pink',
    label: 'Pink',
    swatchClass: 'bg-gradient-to-br from-pink-300 via-pink-400 to-rose-500',
    wrapperClass: 'rounded-2xl p-4 sm:p-5 bg-[var(--app-surface)] border border-[var(--app-border)]',
    bannerClass: 'bg-gradient-to-r from-pink-200 via-rose-200 to-fuchsia-200 dark:from-pink-900/70 dark:via-rose-900/70 dark:to-fuchsia-900/60',
    avatarRingClass: 'ring-[var(--app-surface)]',
    pillClass: 'bg-pink-100 dark:bg-pink-900/55 hover:bg-pink-200 dark:hover:bg-pink-800/65 text-pink-950 dark:text-pink-100',
    actionClass: 'bg-pink-200/90 dark:bg-pink-800/60 hover:bg-pink-300/90 dark:hover:bg-pink-700/70 text-pink-950 dark:text-pink-50',
    accentTextClass: 'text-pink-700 dark:text-pink-300',
  },
  {
    id: 'green',
    label: 'Green',
    swatchClass: 'bg-gradient-to-br from-emerald-300 via-green-500 to-teal-600',
    wrapperClass: 'rounded-2xl p-4 sm:p-5 bg-[var(--app-surface)] border border-[var(--app-border)]',
    bannerClass: 'bg-gradient-to-r from-emerald-200 via-green-200 to-lime-200 dark:from-emerald-900/75 dark:via-green-900/70 dark:to-teal-900/65',
    avatarRingClass: 'ring-[var(--app-surface)]',
    pillClass: 'bg-emerald-100 dark:bg-emerald-900/55 hover:bg-emerald-200 dark:hover:bg-emerald-800/65 text-emerald-950 dark:text-emerald-100',
    actionClass: 'bg-emerald-200/90 dark:bg-emerald-800/60 hover:bg-emerald-300/90 dark:hover:bg-emerald-700/70 text-emerald-950 dark:text-emerald-50',
    accentTextClass: 'text-emerald-700 dark:text-emerald-300',
  },
  {
    id: 'sky',
    label: 'Sky Blue',
    swatchClass: 'bg-gradient-to-br from-sky-300 via-sky-400 to-blue-500',
    wrapperClass: 'rounded-2xl p-4 sm:p-5 bg-[var(--app-surface)] border border-[var(--app-border)]',
    bannerClass: 'bg-gradient-to-r from-sky-200 via-blue-200 to-cyan-200 dark:from-sky-900/75 dark:via-blue-900/70 dark:to-cyan-900/65',
    avatarRingClass: 'ring-[var(--app-surface)]',
    pillClass: 'bg-sky-100 dark:bg-sky-900/55 hover:bg-sky-200 dark:hover:bg-sky-800/65 text-sky-950 dark:text-sky-100',
    actionClass: 'bg-sky-200/90 dark:bg-sky-800/60 hover:bg-sky-300/90 dark:hover:bg-sky-700/70 text-sky-950 dark:text-sky-50',
    accentTextClass: 'text-sky-700 dark:text-sky-300',
  },
  {
    id: 'purple',
    label: 'Purple',
    swatchClass: 'bg-gradient-to-br from-purple-300 via-violet-500 to-fuchsia-600',
    wrapperClass: 'rounded-2xl p-4 sm:p-5 bg-[var(--app-surface)] border border-[var(--app-border)]',
    bannerClass: 'bg-gradient-to-r from-purple-200 via-violet-200 to-fuchsia-200 dark:from-purple-900/75 dark:via-violet-900/70 dark:to-fuchsia-900/65',
    avatarRingClass: 'ring-[var(--app-surface)]',
    pillClass: 'bg-purple-100 dark:bg-purple-900/55 hover:bg-purple-200 dark:hover:bg-purple-800/65 text-purple-950 dark:text-purple-100',
    actionClass: 'bg-purple-200/90 dark:bg-purple-800/60 hover:bg-purple-300/90 dark:hover:bg-purple-700/70 text-purple-950 dark:text-purple-50',
    accentTextClass: 'text-purple-700 dark:text-purple-300',
  },
  {
    id: 'ocean',
    label: 'Ocean',
    swatchClass: 'bg-gradient-to-br from-cyan-300 via-teal-500 to-blue-700',
    wrapperClass: 'rounded-2xl p-4 sm:p-5 bg-[var(--app-surface)] border border-[var(--app-border)]',
    bannerClass: 'bg-gradient-to-r from-cyan-200 via-teal-200 to-blue-300 dark:from-cyan-900/75 dark:via-teal-900/75 dark:to-blue-900/75',
    avatarRingClass: 'ring-[var(--app-surface)]',
    pillClass: 'bg-cyan-100 dark:bg-cyan-900/55 hover:bg-cyan-200 dark:hover:bg-cyan-800/65 text-cyan-950 dark:text-cyan-100',
    actionClass: 'bg-cyan-200/90 dark:bg-cyan-800/60 hover:bg-cyan-300/90 dark:hover:bg-cyan-700/70 text-cyan-950 dark:text-cyan-50',
    accentTextClass: 'text-cyan-700 dark:text-cyan-300',
  },
  {
    id: 'sunset',
    label: 'Sunset',
    swatchClass: 'bg-gradient-to-br from-amber-300 via-orange-400 to-rose-500',
    wrapperClass: 'rounded-2xl p-4 sm:p-5 bg-[var(--app-surface)] border border-[var(--app-border)]',
    bannerClass: 'bg-gradient-to-r from-amber-200 via-orange-200 to-rose-200 dark:from-amber-900/70 dark:via-orange-900/75 dark:to-rose-900/70',
    avatarRingClass: 'ring-[var(--app-surface)]',
    pillClass: 'bg-orange-100 dark:bg-orange-900/55 hover:bg-orange-200 dark:hover:bg-orange-800/65 text-orange-950 dark:text-orange-100',
    actionClass: 'bg-orange-200/90 dark:bg-orange-800/60 hover:bg-orange-300/90 dark:hover:bg-orange-700/70 text-orange-950 dark:text-orange-50',
    accentTextClass: 'text-orange-700 dark:text-orange-300',
  },
  {
    id: 'gold',
    label: 'Gold',
    swatchClass: 'bg-gradient-to-br from-yellow-200 via-amber-400 to-yellow-600',
    wrapperClass: 'rounded-2xl p-4 sm:p-5 bg-[var(--app-surface)] border border-[var(--app-border)]',
    bannerClass: 'bg-gradient-to-r from-yellow-200 via-amber-200 to-orange-200 dark:from-yellow-900/65 dark:via-amber-900/70 dark:to-orange-900/60',
    avatarRingClass: 'ring-[var(--app-surface)]',
    pillClass: 'bg-amber-100 dark:bg-amber-900/55 hover:bg-amber-200 dark:hover:bg-amber-800/65 text-amber-950 dark:text-amber-100',
    actionClass: 'bg-amber-200/90 dark:bg-amber-800/60 hover:bg-amber-300/90 dark:hover:bg-amber-700/70 text-amber-950 dark:text-amber-50',
    accentTextClass: 'text-amber-700 dark:text-amber-300',
  },
  {
    id: 'red',
    label: 'Red',
    swatchClass: 'bg-gradient-to-br from-red-400 via-red-500 to-rose-700',
    wrapperClass: 'rounded-2xl p-4 sm:p-5 bg-[var(--app-surface)] border border-[var(--app-border)]',
    bannerClass: 'bg-gradient-to-r from-red-200 via-rose-200 to-red-300 dark:from-red-900/75 dark:via-rose-900/70 dark:to-red-950/80',
    avatarRingClass: 'ring-[var(--app-surface)]',
    pillClass: 'bg-red-100 dark:bg-red-900/55 hover:bg-red-200 dark:hover:bg-red-800/65 text-red-950 dark:text-red-100',
    actionClass: 'bg-red-200/90 dark:bg-red-800/60 hover:bg-red-300/90 dark:hover:bg-red-700/70 text-red-950 dark:text-red-50',
    accentTextClass: 'text-red-700 dark:text-red-300',
  },
  {
    id: 'indigo',
    label: 'Indigo',
    swatchClass: 'bg-gradient-to-br from-indigo-300 via-indigo-500 to-slate-800',
    wrapperClass: 'rounded-2xl p-4 sm:p-5 bg-[var(--app-surface)] border border-[var(--app-border)]',
    bannerClass: 'bg-gradient-to-r from-indigo-200 via-blue-200 to-violet-200 dark:from-indigo-900/80 dark:via-blue-950/80 dark:to-violet-900/75',
    avatarRingClass: 'ring-[var(--app-surface)]',
    pillClass: 'bg-indigo-100 dark:bg-indigo-900/55 hover:bg-indigo-200 dark:hover:bg-indigo-800/65 text-indigo-950 dark:text-indigo-100',
    actionClass: 'bg-indigo-200/90 dark:bg-indigo-800/60 hover:bg-indigo-300/90 dark:hover:bg-indigo-700/70 text-indigo-950 dark:text-indigo-50',
    accentTextClass: 'text-indigo-700 dark:text-indigo-300',
  },
  {
    id: 'mint',
    label: 'Mint',
    swatchClass: 'bg-gradient-to-br from-teal-200 via-emerald-300 to-cyan-400',
    wrapperClass: 'rounded-2xl p-4 sm:p-5 bg-[var(--app-surface)] border border-[var(--app-border)]',
    bannerClass: 'bg-gradient-to-r from-teal-100 via-emerald-200 to-cyan-200 dark:from-teal-900/70 dark:via-emerald-900/65 dark:to-cyan-900/70',
    avatarRingClass: 'ring-[var(--app-surface)]',
    pillClass: 'bg-teal-100 dark:bg-teal-900/55 hover:bg-teal-200 dark:hover:bg-teal-800/65 text-teal-950 dark:text-teal-100',
    actionClass: 'bg-teal-200/90 dark:bg-teal-800/60 hover:bg-teal-300/90 dark:hover:bg-teal-700/70 text-teal-950 dark:text-teal-50',
    accentTextClass: 'text-teal-700 dark:text-teal-300',
  },
  {
    id: 'slate',
    label: 'Midnight',
    swatchClass: 'bg-gradient-to-br from-slate-500 via-zinc-700 to-neutral-950',
    wrapperClass: 'rounded-2xl p-4 sm:p-5 bg-[var(--app-surface)] border border-[var(--app-border)]',
    bannerClass: 'bg-gradient-to-r from-slate-300 via-zinc-300 to-slate-400 dark:from-slate-800 dark:via-zinc-800 dark:to-slate-900',
    avatarRingClass: 'ring-[var(--app-surface)]',
    pillClass: 'bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100',
    actionClass: 'bg-slate-200/95 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-50',
    accentTextClass: 'text-slate-700 dark:text-slate-300',
  },
  {
    id: 'coral',
    label: 'Coral',
    swatchClass: 'bg-gradient-to-br from-rose-300 via-orange-300 to-red-400',
    wrapperClass: 'rounded-2xl p-4 sm:p-5 bg-[var(--app-surface)] border border-[var(--app-border)]',
    bannerClass: 'bg-gradient-to-r from-rose-200 via-orange-200 to-amber-100 dark:from-rose-900/65 dark:via-orange-900/60 dark:to-red-900/60',
    avatarRingClass: 'ring-[var(--app-surface)]',
    pillClass: 'bg-rose-100 dark:bg-rose-900/50 hover:bg-rose-200 dark:hover:bg-rose-800/60 text-rose-950 dark:text-rose-100',
    actionClass: 'bg-rose-200/90 dark:bg-rose-800/55 hover:bg-rose-300/90 dark:hover:bg-rose-700/65 text-rose-950 dark:text-rose-50',
    accentTextClass: 'text-rose-700 dark:text-rose-300',
  },
  {
    id: 'lime',
    label: 'Lime',
    swatchClass: 'bg-gradient-to-br from-lime-300 via-lime-400 to-green-500',
    wrapperClass: 'rounded-2xl p-4 sm:p-5 bg-[var(--app-surface)] border border-[var(--app-border)]',
    bannerClass: 'bg-gradient-to-r from-lime-200 via-green-200 to-emerald-100 dark:from-lime-900/65 dark:via-green-900/65 dark:to-emerald-900/60',
    avatarRingClass: 'ring-[var(--app-surface)]',
    pillClass: 'bg-lime-100 dark:bg-lime-900/50 hover:bg-lime-200 dark:hover:bg-lime-800/60 text-lime-950 dark:text-lime-100',
    actionClass: 'bg-lime-200/90 dark:bg-lime-800/55 hover:bg-lime-300/90 dark:hover:bg-lime-700/65 text-lime-950 dark:text-lime-50',
    accentTextClass: 'text-lime-700 dark:text-lime-300',
  },
  {
    id: 'lavender',
    label: 'Lavender',
    swatchClass: 'bg-gradient-to-br from-violet-200 via-purple-300 to-indigo-400',
    wrapperClass: 'rounded-2xl p-4 sm:p-5 bg-[var(--app-surface)] border border-[var(--app-border)]',
    bannerClass: 'bg-gradient-to-r from-violet-200 via-purple-100 to-indigo-200 dark:from-violet-900/65 dark:via-purple-900/60 dark:to-indigo-900/65',
    avatarRingClass: 'ring-[var(--app-surface)]',
    pillClass: 'bg-violet-100 dark:bg-violet-900/50 hover:bg-violet-200 dark:hover:bg-violet-800/60 text-violet-950 dark:text-violet-100',
    actionClass: 'bg-violet-200/90 dark:bg-violet-800/55 hover:bg-violet-300/90 dark:hover:bg-violet-700/65 text-violet-950 dark:text-violet-50',
    accentTextClass: 'text-violet-700 dark:text-violet-300',
  },
  {
    id: 'berry',
    label: 'Berry',
    swatchClass: 'bg-gradient-to-br from-fuchsia-400 via-pink-600 to-purple-800',
    wrapperClass: 'rounded-2xl p-4 sm:p-5 bg-[var(--app-surface)] border border-[var(--app-border)]',
    bannerClass: 'bg-gradient-to-r from-fuchsia-200 via-pink-200 to-purple-200 dark:from-fuchsia-900/70 dark:via-pink-900/70 dark:to-purple-900/75',
    avatarRingClass: 'ring-[var(--app-surface)]',
    pillClass: 'bg-fuchsia-100 dark:bg-fuchsia-900/55 hover:bg-fuchsia-200 dark:hover:bg-fuchsia-800/65 text-fuchsia-950 dark:text-fuchsia-100',
    actionClass: 'bg-fuchsia-200/90 dark:bg-fuchsia-800/60 hover:bg-fuchsia-300/90 dark:hover:bg-fuchsia-700/70 text-fuchsia-950 dark:text-fuchsia-50',
    accentTextClass: 'text-fuchsia-700 dark:text-fuchsia-300',
  },
];

function formatCompactCount(value: number | undefined): string {
  const num = value ?? 0;
  if (num >= 1_000_000_000) return `${(num / 1_000_000_000).toFixed(1)}B`;
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return num.toLocaleString();
}

function PlusHexMiniIcon({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M5.4 18.2L4.2 17.5C3.5 17.1 3.1 16.3 3.1 15.5V8.5C3.1 7.7 3.5 6.9 4.2 6.5L10.8 2.7C11.5 2.3 12.5 2.3 13.2 2.7L19.8 6.5C20.5 6.9 20.9 7.7 20.9 8.5V15.5C20.9 16.3 20.5 17.1 19.8 17.5L13.2 21.3C12.5 21.7 11.5 21.7 10.8 21.3L9.4 20.5C8.9 20.2 8.6 19.6 8.6 19V10.6C8.6 9.3 9.7 8.2 11 8.2H13.4C14.9 8.2 16 9.3 16 10.8V12.1C16 13.5 14.9 14.6 13.5 14.6H12"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ProfileView({
  profile,
  linkedRobloxPlayer,
  linkedLoading,
  robuxBalance,
  friends,
  favoriteGameIds,
  allLoadedGames,
  highScores,
  transactions,
  onUpdateProfile,
  onSyncRobloxUsername,
  onUnlinkRobloxProfile,
  onNotifySaved,
  onOpenWallet,
  onSelectGame,
  onOpenFriendsPage,
  onInspectPlayer,
}: ProfileViewProps) {
  const [avatarMode, setAvatarMode] = useState<'3d' | '2d'>('3d');
  const [showMore, setShowMore] = useState(false);
  const [showAllFavorites, setShowAllFavorites] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'profile' | 'avatar' | null>(null);

  const [draftDisplayName, setDraftDisplayName] = useState(profile.displayName);
  const [draftBio, setDraftBio] = useState(profile.bio);
  const [draftAvatarStyle, setDraftAvatarStyle] = useState<AvatarStyle>(profile.avatarStyle);
  const [draftAvatarBgColor, setDraftAvatarBgColor] = useState(profile.avatarBgColor);
  const [draftBannerBgColor, setDraftBannerBgColor] = useState(profile.bannerBgColor ?? '');
  const [draftBannerBgImageUrl, setDraftBannerBgImageUrl] = useState<string | null>(
    profile.bannerBgImageUrl ?? null,
  );
  const [draftProfileTheme, setDraftProfileTheme] = useState<ProfileThemeId>(
    profile.profileTheme ?? 'default',
  );
  const [draftDisplayNameBadge, setDraftDisplayNameBadge] = useState<DisplayNameBadge>(
    profile.displayNameBadge ?? 'plus',
  );

  const [syncInput, setSyncInput] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    if (menuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [menuOpen]);

  const openModal = (mode: 'profile' | 'avatar') => {
    setDraftDisplayName(profile.displayName);
    setDraftBio(profile.bio);
    setDraftAvatarStyle(profile.avatarStyle);
    setDraftAvatarBgColor(profile.avatarBgColor);
    setDraftBannerBgColor(profile.bannerBgColor ?? '');
    setDraftBannerBgImageUrl(profile.bannerBgImageUrl ?? null);
    setDraftProfileTheme(profile.profileTheme ?? 'default');
    setDraftDisplayNameBadge(profile.displayNameBadge ?? 'plus');
    setSyncError(null);
    setMenuOpen(false);
    setModalMode(mode);
  };

  const closeModal = () => {
    document.documentElement.dataset.appTheme = profile.profileTheme ?? 'default';
    setModalMode(null);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      displayName: draftDisplayName.trim() || profile.username,
      bio: draftBio.trim(),
      bannerBgColor: draftBannerBgColor || undefined,
      bannerBgImageUrl: draftBannerBgImageUrl,
      profileTheme: draftProfileTheme,
      displayNameBadge: draftDisplayNameBadge,
    });
    setModalMode(null);
    onNotifySaved();
  };

  const handleSaveAvatar = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      avatarStyle: draftAvatarStyle,
      avatarBgColor: draftAvatarBgColor,
      bannerBgColor: draftBannerBgColor || undefined,
      bannerBgImageUrl: draftBannerBgImageUrl,
    });
    setModalMode(null);
    onNotifySaved();
  };

  const handleSyncSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = syncInput.trim();
    if (!target) return;
    setSyncing(true);
    setSyncError(null);
    const res = await onSyncRobloxUsername(target);
    setSyncing(false);
    if (!res.ok) {
      setSyncError(res.error ?? 'Could not load that Roblox username.');
    } else {
      onUpdateProfile({ bannerBgImageUrl: null, bannerBgColor: undefined });
      setSyncInput('');
      setModalMode(null);
    }
  };

  const handleQuickSync = async (sample: string) => {
    setSyncing(true);
    setSyncError(null);
    const res = await onSyncRobloxUsername(sample);
    setSyncing(false);
    if (!res.ok) {
      setSyncError(res.error ?? 'Could not load that Roblox username.');
    } else {
      onUpdateProfile({ bannerBgImageUrl: null, bannerBgColor: undefined });
      setModalMode(null);
    }
  };

  const handleCopyProfileLink = async () => {
    const url = linkedRobloxPlayer
      ? `https://www.roblox.com/users/${linkedRobloxPlayer.id}/profile`
      : window.location.href;
    try {
      await navigator.clipboard?.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
    setMenuOpen(false);
  };

  const effectiveDisplayName = linkedRobloxPlayer?.displayName ?? profile.displayName;
  const effectiveUsername = linkedRobloxPlayer?.name ?? profile.username;
  const effectiveBio =
    (linkedRobloxPlayer?.description?.trim() ? linkedRobloxPlayer.description : '') ||
    profile.bio?.trim() ||
    '';

  const friendsCount = linkedRobloxPlayer?.friendsCount ?? friends.length;
  const followersCount = linkedRobloxPlayer?.followersCount ?? 0;
  const followingsCount = linkedRobloxPlayer?.followingsCount ?? 0;

  const wearingItems = linkedRobloxPlayer?.wearingItems ?? [];
  const collectibles = linkedRobloxPlayer?.collectibles ?? [];
  const creations = linkedRobloxPlayer?.creations ?? [];
  const groups = linkedRobloxPlayer?.groups ?? [];
  const previousUsernames = linkedRobloxPlayer?.previousUsernames ?? [];

  // Merge local simulator favorites + real Roblox profile favorites (deduplicated)
  const combinedFavorites = useMemo(() => {
    const map = new Map<number, LiveRobloxGame>();
    for (const idStr of favoriteGameIds) {
      const match = allLoadedGames.find((g) => String(g.universeId) === idStr);
      if (match) map.set(match.universeId, match);
    }
    for (const fav of linkedRobloxPlayer?.favorites ?? []) {
      if (!map.has(fav.universeId)) {
        map.set(fav.universeId, fav);
      }
    }
    return Array.from(map.values());
  }, [favoriteGameIds, allLoadedGames, linkedRobloxPlayer?.favorites]);

  const totalScore = Object.values(highScores).reduce((sum, v) => sum + v, 0);
  const gamesPlayedCount = Object.keys(highScores).length;
  const totalCreationVisits = creations.reduce((sum, g) => sum + g.placeVisits, 0);

  const ownedBackgrounds = linkedRobloxPlayer?.ownedBackgrounds ?? [];
  const equippedBackground = linkedRobloxPlayer?.equippedBackground ?? null;
  const activeBackgroundUrl =
    profile.bannerBgImageUrl ||
    (!profile.bannerBgColor ? equippedBackground?.imageUrl : null) ||
    null;
  const activeBackgroundName = profile.bannerBgImageUrl
    ? ownedBackgrounds.find((b) => b.imageUrl === profile.bannerBgImageUrl)?.name ??
      (equippedBackground?.imageUrl === profile.bannerBgImageUrl ? equippedBackground.name : null)
    : !profile.bannerBgColor
      ? equippedBackground?.name ?? null
      : null;

  const activeTheme =
    PROFILE_THEMES.find((t) => t.id === (profile.profileTheme ?? 'default')) ?? PROFILE_THEMES[0];

  const customBannerStyle =
    !activeBackgroundUrl && profile.bannerBgColor
      ? { backgroundColor: profile.bannerBgColor }
      : undefined;

  return (
    <div className={`max-w-5xl mx-auto pb-8 space-y-6 transition-colors ${activeTheme.wrapperClass}`}>
      {/* Top Profile Banner + Overlapping Avatar + Identity */}
      <section>
        {/* Banner Background with Real Roblox Background + Centered Full Avatar & 3D Toggle */}
        <div
          style={customBannerStyle}
          className={`relative w-full h-[210px] sm:h-[260px] rounded-xl overflow-hidden flex items-center justify-center ${
            activeBackgroundUrl
              ? 'bg-[#2B2E36]'
              : profile.bannerBgColor
                ? ''
                : 'bg-[#C6CAD3] dark:bg-[#2B2E36]'
          }`}
        >
          {activeBackgroundUrl && (
            <img
              src={activeBackgroundUrl}
              alt={activeBackgroundName ? `${activeBackgroundName} background` : 'Roblox profile background'}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover select-none"
            />
          )}

          {activeBackgroundName && (
            <span className="absolute bottom-3 left-3.5 sm:left-[152px] z-20 px-2.5 py-1 rounded-md bg-black/50 backdrop-blur-xs text-white text-[11px] font-medium">
              {activeBackgroundName}
            </span>
          )}

          <button
            type="button"
            onClick={() => setAvatarMode((prev) => (prev === '3d' ? '2d' : '3d'))}
            title={avatarMode === '3d' ? 'Switch to 2D headshot' : 'Switch to full avatar'}
            className="absolute top-3.5 right-3.5 z-20 min-w-[44px] h-10 px-3 rounded-lg bg-[#AFB4BF]/85 dark:bg-[#191B1F]/75 hover:bg-[#9FA5B2] dark:hover:bg-[#191B1F] backdrop-blur-xs text-neutral-900 dark:text-white text-sm font-semibold transition-colors"
          >
            {avatarMode === '3d' ? '3D' : '2D'}
          </button>

          {linkedLoading ? (
            <div className="w-36 h-48 rounded-2xl bg-black/10 dark:bg-white/10 animate-pulse" />
          ) : avatarMode === '3d' && linkedRobloxPlayer?.avatarFullUrl ? (
            <img
              src={linkedRobloxPlayer.avatarFullUrl}
              alt={`${effectiveDisplayName} full avatar`}
              referrerPolicy="no-referrer"
              className="relative z-10 h-[96%] max-h-[250px] w-auto object-contain select-none drop-shadow-sm"
            />
          ) : avatarMode === '2d' && linkedRobloxPlayer?.avatarHeadshotUrl ? (
            <img
              src={linkedRobloxPlayer.avatarHeadshotUrl}
              alt={`${effectiveDisplayName} headshot`}
              referrerPolicy="no-referrer"
              className="relative z-10 w-40 h-40 sm:w-48 sm:h-48 rounded-2xl object-cover shadow-md"
            />
          ) : (
            <AvatarView
              style={profile.avatarStyle}
              bgColor={profile.avatarBgColor}
              alt={effectiveDisplayName}
              size="xl"
              className="relative z-10 !w-36 !h-36 sm:!w-44 sm:!h-44 !rounded-3xl shadow-md"
            />
          )}
        </div>

        {/* Overlapping Circular Avatar + Name + Action Buttons */}
        <div className="relative z-20 px-1 sm:px-2 flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-12 sm:-mt-16">
          <div className="flex items-end gap-4 sm:gap-5 min-w-0">
            <div className="relative shrink-0">
              <AvatarView
                style={profile.avatarStyle}
                bgColor={profile.avatarBgColor}
                imageUrl={linkedRobloxPlayer?.avatarHeadshotUrl}
                backgroundImageUrl={activeBackgroundUrl}
                backgroundColor={!activeBackgroundUrl ? profile.bannerBgColor : undefined}
                alt={effectiveDisplayName}
                size="xl"
                className={`!w-24 !h-24 sm:!w-[126px] sm:!h-[126px] !rounded-full bg-[#E6E8ED] dark:bg-[#23252B] ring-4 ${activeTheme.avatarRingClass}`}
              />
              <span
                className={`absolute bottom-1 right-1 z-20 w-7 h-7 rounded-full bg-[#0074E4] text-white border-[2.5px] flex items-center justify-center ${
                  activeTheme.id === 'default'
                    ? 'border-[#F2F4F5] dark:border-[#121215]'
                    : 'border-[var(--app-surface)]'
                }`}
                title={linkedRobloxPlayer?.presenceStatus ?? 'Online'}
              >
                <User className="w-3.5 h-3.5 stroke-[2.5]" />
              </span>
            </div>

            <div className="min-w-0 pb-1.5 sm:pb-3">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h1 className="font-display font-bold text-2xl sm:text-[28px] text-neutral-900 dark:text-white leading-tight tracking-tight truncate">
                  {effectiveDisplayName}
                </h1>
                <DisplayNameBadgeIcon
                  badge={profile.displayNameBadge ?? 'plus'}
                  className="w-5 h-5 shrink-0"
                />
              </div>
              <p className="text-sm text-neutral-500 dark:text-[#A1A5AE] truncate">
                @{effectiveUsername}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 pb-1 sm:pb-4">
            <button
              type="button"
              onClick={() => openModal('profile')}
              className={`h-9 sm:h-10 px-4 sm:px-5 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${activeTheme.actionClass}`}
            >
              Edit profile
            </button>
            <button
              type="button"
              onClick={() => openModal('avatar')}
              className={`h-9 sm:h-10 px-4 sm:px-5 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${activeTheme.actionClass}`}
            >
              Edit avatar
            </button>

            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-label="More profile options"
                className={`w-9 h-9 sm:w-10 sm:h-10 rounded-lg inline-flex items-center justify-center transition-colors ${activeTheme.actionClass}`}
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-xl bg-white dark:bg-[#1F2127] border border-neutral-200 dark:border-[#2E313A] shadow-xl z-40 py-1.5 text-sm">
                  <button
                    type="button"
                    onClick={() => openModal('profile')}
                    className="w-full px-3.5 py-2 text-left text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-[#2A2D34] inline-flex items-center gap-2.5"
                  >
                    <Link2 className="w-4 h-4 text-neutral-500" />
                    Sync public Roblox user
                  </button>
                  <button
                    type="button"
                    onClick={onOpenWallet}
                    className="w-full px-3.5 py-2 text-left text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-[#2A2D34] inline-flex items-center gap-2.5"
                  >
                    <Wallet className="w-4 h-4 text-neutral-500" />
                    Open Robux Wallet
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyProfileLink}
                    className="w-full px-3.5 py-2 text-left text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-[#2A2D34] inline-flex items-center gap-2.5"
                  >
                    {copiedLink ? (
                      <Check className="w-4 h-4 text-[#00B06F]" />
                    ) : (
                      <Copy className="w-4 h-4 text-neutral-500" />
                    )}
                    {copiedLink ? 'Copied!' : 'Copy profile link'}
                  </button>
                  {linkedRobloxPlayer && (
                    <>
                      <a
                        href={`https://www.roblox.com/users/${linkedRobloxPlayer.id}/profile`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setMenuOpen(false)}
                        className="w-full px-3.5 py-2 text-left text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-[#2A2D34] inline-flex items-center gap-2.5"
                      >
                        <ExternalLink className="w-4 h-4 text-neutral-500" />
                        View on Roblox.com
                      </a>
                      <div className="my-1 border-t border-neutral-100 dark:border-[#2E313A]" />
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onUnlinkRobloxProfile();
                        }}
                        className="w-full px-3.5 py-2 text-left text-red-600 dark:text-red-400 hover:bg-neutral-100 dark:hover:bg-[#2A2D34] inline-flex items-center gap-2.5"
                      >
                        <X className="w-4 h-4" />
                        Switch to local profile
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Pill Stats Row: Friends · Followers · Following */}
        <div className="flex items-center gap-2 flex-wrap mt-3 px-1">
          <button
            type="button"
            onClick={onOpenFriendsPage}
            className={`h-8 px-3.5 rounded-full text-xs sm:text-[13px] font-semibold tabular-nums transition-colors ${activeTheme.pillClass}`}
          >
            {formatCompactCount(friendsCount)} Friends
          </button>
          <span className={`h-8 px-3.5 rounded-full text-xs sm:text-[13px] font-semibold inline-flex items-center tabular-nums transition-colors ${activeTheme.pillClass}`}>
            {formatCompactCount(followersCount)} Followers
          </span>
          <span className={`h-8 px-3.5 rounded-full text-xs sm:text-[13px] font-semibold inline-flex items-center tabular-nums transition-colors ${activeTheme.pillClass}`}>
            {formatCompactCount(followingsCount)} Following
          </span>
        </div>

        {/* Bio + underlined more toggle */}
        <div className="mt-3.5 px-1 space-y-0.5">
          <p className="text-sm text-neutral-700 dark:text-neutral-300 whitespace-pre-line leading-relaxed max-w-2xl">
            {effectiveBio || 'No bio yet'}
          </p>
          <button
            type="button"
            onClick={() => setShowMore((prev) => !prev)}
            className={`text-sm font-medium underline underline-offset-2 hover:opacity-80 ${activeTheme.accentTextClass}`}
          >
            {showMore ? 'less' : 'more'}
          </button>
        </div>

        {/* Expanded Details Panel (About, Stats, Communities, Creations, Wallet) */}
        {showMore && (
          <div className="mt-4 rounded-xl bg-white dark:bg-[#191B1F] border border-neutral-200 dark:border-[#26282E] p-5 space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <p className="text-xs text-neutral-500 dark:text-[#A1A5AE]">Simulated Robux</p>
                <p className="font-display font-bold text-lg text-neutral-900 dark:text-white mt-0.5 inline-flex items-center gap-1 tabular-nums">
                  <RobuxIcon className="w-4 h-4" />
                  {robuxBalance.toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-xs text-neutral-500 dark:text-[#A1A5AE]">Games Played</p>
                <p className="font-display font-bold text-lg text-neutral-900 dark:text-white mt-0.5 tabular-nums">
                  {gamesPlayedCount}
                </p>
              </div>
              <div>
                <p className="text-xs text-neutral-500 dark:text-[#A1A5AE]">High Score Total</p>
                <p className="font-display font-bold text-lg text-neutral-900 dark:text-white mt-0.5 tabular-nums">
                  {totalScore.toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-xs text-neutral-500 dark:text-[#A1A5AE]">
                  {linkedRobloxPlayer ? 'Join Date' : 'Local Friends'}
                </p>
                <p className="font-display font-bold text-sm sm:text-base text-neutral-900 dark:text-white mt-1 inline-flex items-center gap-1.5 tabular-nums">
                  {linkedRobloxPlayer?.created ? (
                    <>
                      <Calendar className="w-4 h-4 text-neutral-400" />
                      {new Date(linkedRobloxPlayer.created).toLocaleDateString([], {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </>
                  ) : (
                    friends.length
                  )}
                </p>
              </div>
            </div>

            {previousUsernames.length > 0 && (
              <p className="text-xs text-neutral-500 dark:text-[#A1A5AE] pt-3 border-t border-neutral-100 dark:border-[#26282E]">
                Previous usernames: {previousUsernames.join(', ')}
              </p>
            )}

            {linkedRobloxPlayer && creations.length > 0 && (
              <div className="pt-3 border-t border-neutral-100 dark:border-[#26282E]">
                <div className="flex items-center justify-between mb-2.5">
                  <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
                    Creations ({creations.length})
                  </h3>
                  <span className="text-xs text-neutral-500 dark:text-[#A1A5AE] tabular-nums">
                    {formatCompactCount(totalCreationVisits)} visits
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                  {creations.slice(0, 4).map((exp) => (
                    <button
                      key={exp.id}
                      type="button"
                      onClick={() =>
                        onSelectGame({
                          universeId: exp.id,
                          rootPlaceId: exp.rootPlaceId ?? 0,
                          name: exp.name,
                          description: exp.description,
                          creatorName: effectiveDisplayName,
                          creatorId: linkedRobloxPlayer.id,
                          creatorVerified: linkedRobloxPlayer.hasVerifiedBadge,
                          playing: exp.playing ?? 0,
                          visits: exp.placeVisits,
                          maxPlayers: 20,
                          rating: 88,
                          genre: 'All Genres',
                          thumbnailUrl: exp.thumbnailUrl ?? exp.iconUrl,
                        })
                      }
                      className="text-left group"
                    >
                      <div className="aspect-[16/9] rounded-lg overflow-hidden bg-neutral-200 dark:bg-[#23252B]">
                        <GameThumbnail
                          thumbnailUrl={exp.thumbnailUrl ?? exp.iconUrl}
                          title={exp.name}
                          className="group-hover:scale-[1.03] transition-transform"
                        />
                      </div>
                      <p className="text-xs font-semibold text-neutral-900 dark:text-white truncate mt-1">
                        {exp.name}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {groups.length > 0 && (
              <div className="pt-3 border-t border-neutral-100 dark:border-[#26282E]">
                <h3 className="text-sm font-bold text-neutral-900 dark:text-white mb-2.5">
                  Communities ({groups.length})
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {groups.slice(0, 6).map((grp) => (
                    <a
                      key={grp.id}
                      href={`https://www.roblox.com/communities/${grp.id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2.5 rounded-lg bg-neutral-100 dark:bg-[#23252B] hover:bg-neutral-200/80 dark:hover:bg-[#2D3038] flex items-center gap-2.5 transition-colors"
                    >
                      <AvatarView imageUrl={grp.iconUrl} alt={grp.name} size="sm" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-neutral-900 dark:text-white truncate">
                          {grp.name}
                        </p>
                        <p className="text-[11px] text-neutral-500 dark:text-[#A1A5AE] truncate">
                          {grp.roleName} · {formatCompactCount(grp.memberCount)}
                        </p>
                      </div>
                    </a>
                  ))}
                </div>
              </div>
            )}

            {collectibles.length > 0 && (
              <div className="pt-3 border-t border-neutral-100 dark:border-[#26282E]">
                <h3 className="text-sm font-bold text-neutral-900 dark:text-white inline-flex items-center gap-1.5 mb-2.5">
                  <Award className="w-4 h-4 text-neutral-500" />
                  Collectibles
                </h3>
                <div className="flex gap-2.5 overflow-x-auto pb-1">
                  {collectibles.map((item) => (
                    <a
                      key={item.assetId}
                      href={`https://www.roblox.com/catalog/${item.assetId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-28 shrink-0 rounded-lg bg-neutral-100 dark:bg-[#23252B] p-2 hover:bg-neutral-200/70 dark:hover:bg-[#2D3038] transition-colors"
                    >
                      <div className="aspect-square rounded-md bg-white/70 dark:bg-[#191B1F] flex items-center justify-center mb-1.5 overflow-hidden">
                        {item.thumbnailUrl ? (
                          <img
                            src={item.thumbnailUrl}
                            alt={item.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <Award className="w-5 h-5 text-neutral-400" />
                        )}
                      </div>
                      <p className="text-[11px] font-medium text-neutral-900 dark:text-white truncate">
                        {item.name}
                      </p>
                      {item.recentAveragePrice !== null && (
                        <p className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                          RAP {item.recentAveragePrice.toLocaleString()}
                        </p>
                      )}
                    </a>
                  ))}
                </div>
              </div>
            )}

            {transactions.length > 0 && (
              <div className="pt-3 border-t border-neutral-100 dark:border-[#26282E]">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
                    Recent Wallet Activity
                  </h3>
                  <button
                    type="button"
                    onClick={onOpenWallet}
                    className="text-xs font-semibold text-neutral-600 dark:text-neutral-300 hover:underline"
                  >
                    Open Wallet
                  </button>
                </div>
                <div className="divide-y divide-neutral-100 dark:divide-[#26282E]">
                  {transactions.slice(0, 4).map((tx) => {
                    const isOutbound = tx.type === 'transfer_sent' || tx.type === 'gift_sent';
                    return (
                      <div
                        key={tx.id}
                        className="py-2 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-neutral-900 dark:text-white truncate">
                            {isOutbound ? `Sent to @${tx.recipientName}` : tx.senderName}
                          </p>
                          <p className="text-neutral-500 dark:text-[#A1A5AE] truncate">{tx.note}</p>
                        </div>
                        <span
                          className={`font-mono font-bold tabular-nums shrink-0 ${
                            isOutbound
                              ? 'text-neutral-900 dark:text-white'
                              : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          {isOutbound ? '-' : '+'}
                          {tx.amount.toLocaleString()} R$
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Currently Wearing Section */}
      <section className="space-y-3">
        <h2 className="font-display font-bold text-xl text-neutral-900 dark:text-white px-1">
          Currently Wearing
        </h2>

        {wearingItems.length > 0 ? (
          <div className="flex gap-3 overflow-x-auto pb-2 px-1">
            {wearingItems.map((item) => {
              const hasPrice =
                item.isForSale && typeof item.priceInRobux === 'number' && item.priceInRobux > 0;
              const isFree = item.isForSale && item.priceInRobux === 0;
              return (
                <a
                  key={item.id}
                  href={`https://www.roblox.com/catalog/${item.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={item.name}
                  className="group w-[148px] sm:w-[164px] shrink-0 flex flex-col"
                >
                  <div className="w-full aspect-square rounded-xl bg-[#D1D4DD] dark:bg-[#23252B] overflow-hidden flex items-center justify-center p-2">
                    {item.thumbnailUrl ? (
                      <img
                        src={item.thumbnailUrl}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-200"
                      />
                    ) : (
                      <Shirt className="w-9 h-9 text-neutral-500" />
                    )}
                  </div>
                  <p className="mt-2 text-sm font-semibold text-neutral-900 dark:text-white line-clamp-2 leading-snug">
                    {item.name}
                  </p>
                  <p className="mt-0.5 text-xs sm:text-[13px] font-medium text-neutral-600 dark:text-[#A1A5AE] inline-flex items-center gap-1 tabular-nums">
                    {hasPrice ? (
                      <>
                        <RobuxIcon className="w-3.5 h-3.5 text-neutral-700 dark:text-neutral-300" />
                        <span>{item.priceInRobux!.toLocaleString()}</span>
                      </>
                    ) : isFree ? (
                      <span>Free</span>
                    ) : (
                      <span>Off Sale</span>
                    )}
                  </p>
                </a>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl bg-white dark:bg-[#191B1F] border border-neutral-200 dark:border-[#26282E] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-sm text-neutral-600 dark:text-neutral-300">
              <div className="w-11 h-11 rounded-xl bg-neutral-100 dark:bg-[#23252B] flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5 text-neutral-500" />
              </div>
              <div>
                <p className="font-semibold text-neutral-900 dark:text-white">
                  {linkedLoading
                    ? 'Loading equipped avatar items...'
                    : `Local ${profile.avatarStyle.charAt(0).toUpperCase() + profile.avatarStyle.slice(1)} Avatar`}
                </p>
                <p className="text-xs text-neutral-500 dark:text-[#A1A5AE]">
                  Link a public Roblox username in Edit profile or Edit avatar to display real equipped items and prices.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => openModal('avatar')}
              className="h-9 px-4 rounded-lg bg-[#E3E5EA] dark:bg-[#2B2D33] hover:bg-[#D5D8DF] dark:hover:bg-[#363942] text-xs font-semibold text-neutral-900 dark:text-white shrink-0 self-start sm:self-center"
            >
              Customize
            </button>
          </div>
        )}
      </section>

      {/* Favorites Section */}
      <section className="space-y-3">
        <button
          type="button"
          onClick={() => setShowAllFavorites((prev) => !prev)}
          className="inline-flex items-center gap-1 font-display font-bold text-xl text-neutral-900 dark:text-white hover:opacity-80 px-1"
        >
          <span>Favorites</span>
          <ChevronRight className="w-5 h-5 stroke-[2.2]" />
        </button>

        {combinedFavorites.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3.5 px-1">
            {(showAllFavorites ? combinedFavorites : combinedFavorites.slice(0, 6)).map((game) => (
              <button
                key={game.universeId}
                type="button"
                onClick={() => onSelectGame(game)}
                className="group text-left flex flex-col"
              >
                <div className="w-full aspect-square rounded-xl overflow-hidden bg-neutral-200 dark:bg-[#23252B]">
                  <GameThumbnail
                    thumbnailUrl={game.iconUrl ?? game.thumbnailUrl}
                    title={game.name}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                  />
                </div>
                <p className="mt-2 text-sm font-semibold text-neutral-900 dark:text-white line-clamp-2 leading-snug">
                  {game.name}
                </p>
                <div className="mt-0.5 flex items-center gap-2.5 text-xs text-neutral-600 dark:text-[#A1A5AE] tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <ThumbsUp className="w-3.5 h-3.5" />
                    {game.rating}%
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" />
                    {formatCompactCount(game.playing)}
                  </span>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <p className="text-sm text-neutral-500 dark:text-[#A1A5AE] px-1">
            No favorite experiences yet. Open any experience and tap Favorite to pin it here.
          </p>
        )}
      </section>

      {/* Friends Row */}
      <section className="space-y-3">
        <button
          type="button"
          onClick={onOpenFriendsPage}
          className="inline-flex items-center gap-1 font-display font-bold text-xl text-neutral-900 dark:text-white hover:opacity-80 px-1 tabular-nums"
        >
          <span>Friends ({formatCompactCount(friendsCount)})</span>
          <ChevronRight className="w-5 h-5 stroke-[2.2]" />
        </button>

        {friends.length > 0 ? (
          <div className="flex items-start gap-4 overflow-x-auto pb-2 px-1">
            {friends.map((friend) => {
              const isInGame = friend.status === 'In-Game';
              const isOnline = friend.status === 'Online';
              return (
                <button
                  key={friend.id}
                  type="button"
                  onClick={() => {
                    if (friend.robloxId && onInspectPlayer) {
                      onInspectPlayer(friend.robloxId);
                    } else {
                      onOpenFriendsPage();
                    }
                  }}
                  className="group flex flex-col items-center w-[92px] sm:w-[100px] shrink-0 text-center"
                >
                  <div className="relative">
                    <AvatarView
                      style={friend.avatarStyle}
                      bgColor={friend.avatarBgColor}
                      imageUrl={friend.avatarHeadshotUrl}
                      alt={friend.displayName}
                      size="xl"
                      className="!w-[82px] !h-[82px] sm:!w-[90px] sm:!h-[90px] !rounded-full bg-[#DCE0E8] dark:bg-[#2B2D33] group-hover:scale-[1.03] transition-transform"
                    />
                    {isInGame && (
                      <span
                        className="absolute bottom-0.5 right-0.5 w-6 h-6 rounded-full bg-[#00B06F] text-white border-2 border-[#F2F4F5] dark:border-[#121215] flex items-center justify-center"
                        title={friend.currentGameTitle || 'In-Game'}
                      >
                        <Gamepad2 className="w-3.5 h-3.5" />
                      </span>
                    )}
                    {isOnline && (
                      <span
                        className="absolute bottom-1 right-1 w-4 h-4 rounded-full bg-[#00B06F] border-2 border-[#F2F4F5] dark:border-[#121215]"
                        title="Online"
                      />
                    )}
                  </div>
                  <p className="mt-2 text-xs sm:text-[13px] font-semibold text-neutral-900 dark:text-white truncate w-full">
                    {friend.displayName}
                  </p>
                  <p className="text-[11px] text-neutral-500 dark:text-[#A1A5AE] truncate w-full">
                    {friend.currentGameTitle || friend.status}
                  </p>
                </button>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-neutral-500 dark:text-[#A1A5AE] px-1">
            No friends added yet. Visit Chat / Friends to add players.
          </p>
        )}
      </section>

      {/* Edit Profile / Edit Avatar Modal */}
      {modalMode && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
          onClick={closeModal}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#1E2026] border border-neutral-200 dark:border-[#2F323C] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-neutral-200 dark:border-[#2F323C] flex items-center justify-between">
              <h2 className="font-display font-bold text-lg text-neutral-900 dark:text-white">
                {modalMode === 'profile' ? 'Edit Profile' : 'Edit Avatar'}
              </h2>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close modal"
                className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-neutral-500 hover:bg-neutral-100 dark:hover:bg-[#2A2D34]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-5 max-h-[80vh] overflow-y-auto">
              {/* Public Roblox Profile Sync */}
              <div className="rounded-xl bg-neutral-50 dark:bg-[#15171C] border border-neutral-200 dark:border-[#2C2F38] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-neutral-800 dark:text-neutral-200 inline-flex items-center gap-1.5">
                    <Link2 className="w-3.5 h-3.5 text-neutral-500" />
                    Sync Public Roblox Profile
                  </p>
                  {linkedRobloxPlayer && (
                    <button
                      type="button"
                      onClick={() => {
                        onUnlinkRobloxProfile();
                        setModalMode(null);
                      }}
                      className="text-[11px] font-semibold text-red-500 hover:underline"
                    >
                      Unlink @{linkedRobloxPlayer.name}
                    </button>
                  )}
                </div>

                <form onSubmit={handleSyncSubmit} className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={syncInput}
                      onChange={(e) => {
                        setSyncInput(e.target.value);
                        setSyncError(null);
                      }}
                      placeholder="Enter Roblox username..."
                      className="w-full h-9 pl-9 pr-3 rounded-lg bg-white dark:bg-[#1E2026] border border-neutral-200 dark:border-[#343742] text-sm text-neutral-900 dark:text-white"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={syncing || syncInput.trim().length < 2}
                    className="h-9 px-3.5 rounded-lg bg-[#191919] dark:bg-white text-white dark:text-[#111216] disabled:opacity-50 text-xs font-semibold whitespace-nowrap"
                  >
                    {syncing ? 'Loading...' : 'Load'}
                  </button>
                </form>

                <div className="flex items-center gap-1.5 flex-wrap">
                  {['Roblox', 'builderman', 'Shedletsky', 'stickmasterluke'].map((sample) => (
                    <button
                      key={sample}
                      type="button"
                      onClick={() => void handleQuickSync(sample)}
                      className="px-2 py-1 rounded-md bg-neutral-200/70 dark:bg-[#2A2D34] hover:bg-neutral-200 dark:hover:bg-[#353944] text-[11px] font-medium text-neutral-800 dark:text-neutral-200"
                    >
                      @{sample}
                    </button>
                  ))}
                </div>

                {syncError && (
                  <div className="flex items-center gap-1.5 text-xs text-red-600 dark:text-red-400">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{syncError}</span>
                  </div>
                )}
              </div>

              {modalMode === 'profile' ? (
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div>
                    <label
                      htmlFor="modal-display-name"
                      className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5"
                    >
                      Local Display Name
                    </label>
                    <input
                      id="modal-display-name"
                      type="text"
                      maxLength={32}
                      value={draftDisplayName}
                      onChange={(e) => setDraftDisplayName(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg bg-neutral-50 dark:bg-[#15171C] border border-neutral-200 dark:border-[#2C2F38] text-sm text-neutral-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="modal-bio"
                      className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5"
                    >
                      Bio
                    </label>
                    <textarea
                      id="modal-bio"
                      rows={3}
                      maxLength={180}
                      value={draftBio}
                      onChange={(e) => setDraftBio(e.target.value)}
                      placeholder="Write a short bio..."
                      className="w-full p-3 rounded-lg bg-neutral-50 dark:bg-[#15171C] border border-neutral-200 dark:border-[#2C2F38] text-sm text-neutral-900 dark:text-white resize-none"
                    />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-2">
                      Display Name Badge
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'plus', label: 'Roblox Plus' },
                          { id: 'verified', label: 'Verified' },
                          { id: 'none', label: 'None' },
                        ] as const
                      ).map((opt) => {
                        const selected = draftDisplayNameBadge === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setDraftDisplayNameBadge(opt.id)}
                            className={`flex flex-col items-center justify-center gap-1.5 px-2.5 py-3 rounded-xl border text-center transition-all ${
                              selected
                                ? 'border-[#00A2FF] bg-sky-50/60 dark:bg-sky-950/30 ring-1 ring-[#00A2FF]/40'
                                : 'border-neutral-200 dark:border-[#2F323C] bg-neutral-50 dark:bg-[#15171C] hover:border-neutral-400 dark:hover:border-neutral-500'
                            }`}
                          >
                            <span className="h-6 flex items-center justify-center">
                              {opt.id === 'plus' ? (
                                <RobloxPlusSquareIcon className="w-5 h-5 text-neutral-900 dark:text-white" />
                              ) : opt.id === 'verified' ? (
                                <RobloxVerifiedSquareIcon className="w-5 h-5" />
                              ) : (
                                <X className="w-4 h-4 text-neutral-400 dark:text-neutral-500" />
                              )}
                            </span>
                            <span className="text-[11px] font-semibold text-neutral-800 dark:text-neutral-200">
                              {opt.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                        App Theme
                      </p>
                      <span className="text-[11px] text-neutral-500 dark:text-[#A1A5AE]">
                        {PROFILE_THEMES.find((t) => t.id === draftProfileTheme)?.label ?? 'Default'}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {PROFILE_THEMES.map((theme) => {
                        const selected = draftProfileTheme === theme.id;
                        return (
                          <button
                            key={theme.id}
                            type="button"
                            onClick={() => {
                              setDraftProfileTheme(theme.id);
                              document.documentElement.dataset.appTheme = theme.id;
                              if (theme.id !== 'default') {
                                setDraftBannerBgColor('');
                              }
                            }}
                            className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border text-left transition-all ${
                              selected
                                ? 'border-[#00A2FF] bg-sky-50/60 dark:bg-sky-950/30 ring-1 ring-[#00A2FF]/40'
                                : 'border-neutral-200 dark:border-[#2F323C] bg-neutral-50 dark:bg-[#15171C] hover:border-neutral-400 dark:hover:border-neutral-500'
                            }`}
                          >
                            <span
                              className={`w-5 h-5 rounded-full shrink-0 border border-black/10 dark:border-white/15 flex items-center justify-center ${theme.swatchClass}`}
                            >
                              {selected && <Check className="w-3 h-3 text-white drop-shadow-sm stroke-[3]" />}
                            </span>
                            <span className="text-[11px] font-semibold text-neutral-800 dark:text-neutral-200 truncate">
                              {theme.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  {(equippedBackground?.imageUrl || ownedBackgrounds.length > 0) && (
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                          Roblox Backgrounds
                        </p>
                        {equippedBackground && (
                          <span className="text-[11px] text-neutral-500 dark:text-[#A1A5AE]">
                            Equipped: {equippedBackground.name}
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {ownedBackgrounds
                          .filter((bg) => bg.imageUrl)
                          .map((bg) => {
                            const selected =
                              draftBannerBgImageUrl === bg.imageUrl ||
                              (!draftBannerBgImageUrl &&
                                !draftBannerBgColor &&
                                equippedBackground?.id === bg.id);
                            return (
                              <button
                                key={bg.id}
                                type="button"
                                onClick={() => {
                                  setDraftBannerBgImageUrl(bg.imageUrl);
                                  setDraftBannerBgColor('');
                                }}
                                title={bg.name}
                                className={`group relative aspect-[16/9] rounded-lg overflow-hidden border-2 transition-all ${
                                  selected
                                    ? 'border-[#00A2FF] ring-2 ring-[#00A2FF]/30'
                                    : 'border-neutral-200 dark:border-neutral-700 hover:border-neutral-400'
                                }`}
                              >
                                <img
                                  src={bg.imageUrl!}
                                  alt={bg.name}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                                <span className="absolute inset-x-0 bottom-0 px-1.5 py-0.5 bg-black/55 text-[10px] text-white truncate text-left">
                                  {bg.name}
                                </span>
                              </button>
                            );
                          })}
                      </div>
                    </div>
                  )}
                  <div>
                    <p className="text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-2">
                      Banner Color
                    </p>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      {BANNER_COLORS.map((c) => (
                        <button
                          key={c.hex}
                          type="button"
                          onClick={() => {
                            setDraftBannerBgColor(c.hex);
                            setDraftBannerBgImageUrl(null);
                          }}
                          title={c.label}
                          className={`w-9 h-9 rounded-lg border-2 transition-transform ${
                            !draftBannerBgImageUrl && draftBannerBgColor === c.hex
                              ? 'border-[#00A2FF] scale-110'
                              : 'border-neutral-300 dark:border-neutral-600'
                          }`}
                          style={{ backgroundColor: c.hex }}
                        />
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          setDraftBannerBgColor('');
                          setDraftBannerBgImageUrl(null);
                        }}
                        className={`h-9 px-3 rounded-lg border text-xs font-semibold ${
                          !draftBannerBgColor && !draftBannerBgImageUrl
                            ? 'border-[#00A2FF] text-neutral-900 dark:text-white'
                            : 'border-neutral-200 dark:border-neutral-700 text-neutral-500'
                        }`}
                      >
                        {equippedBackground ? 'Equipped' : 'Default'}
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={closeModal}
                      className="h-9 px-4 rounded-lg bg-neutral-100 dark:bg-[#2A2D34] text-neutral-700 dark:text-neutral-300 text-xs font-semibold"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="h-9 px-5 rounded-lg bg-[#00A2FF] hover:bg-[#0090E3] text-white text-xs font-semibold"
                    >
                      Save
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleSaveAvatar} className="space-y-4">
                  <div>
                    <p className="text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-2">
                      Local Avatar Style
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {AVATAR_STYLES.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setDraftAvatarStyle(s.id)}
                          className={`h-9 rounded-lg text-xs font-semibold border transition-colors ${
                            draftAvatarStyle === s.id
                              ? 'bg-[#191919] text-white border-[#191919] dark:bg-white dark:text-[#111216] dark:border-white'
                              : 'bg-neutral-50 dark:bg-[#15171C] text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-[#2C2F38]'
                          }`}
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-2">
                      Avatar Icon Backdrop
                    </p>
                    <div className="flex items-center gap-2.5">
                      {AVATAR_COLORS.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => setDraftAvatarBgColor(hex)}
                          aria-label={`Select backdrop color ${hex}`}
                          className={`w-9 h-9 rounded-lg border-2 transition-transform ${
                            draftAvatarBgColor === hex
                              ? 'border-[#00A2FF] scale-110'
                              : 'border-transparent'
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>
                  {(equippedBackground?.imageUrl || ownedBackgrounds.length > 0) && (
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                          Roblox Backgrounds
                        </p>
                        {equippedBackground && (
                          <span className="text-[11px] text-neutral-500 dark:text-[#A1A5AE]">
                            Equipped: {equippedBackground.name}
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {ownedBackgrounds
                          .filter((bg) => bg.imageUrl)
                          .map((bg) => {
                            const selected =
                              draftBannerBgImageUrl === bg.imageUrl ||
                              (!draftBannerBgImageUrl &&
                                !draftBannerBgColor &&
                                equippedBackground?.id === bg.id);
                            return (
                              <button
                                key={bg.id}
                                type="button"
                                onClick={() => {
                                  setDraftBannerBgImageUrl(bg.imageUrl);
                                  setDraftBannerBgColor('');
                                }}
                                title={bg.name}
                                className={`group relative aspect-[16/9] rounded-lg overflow-hidden border-2 transition-all ${
                                  selected
                                    ? 'border-[#00A2FF] ring-2 ring-[#00A2FF]/30'
                                    : 'border-neutral-200 dark:border-neutral-700 hover:border-neutral-400'
                                }`}
                              >
                                <img
                                  src={bg.imageUrl!}
                                  alt={bg.name}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                                <span className="absolute inset-x-0 bottom-0 px-1.5 py-0.5 bg-black/55 text-[10px] text-white truncate text-left">
                                  {bg.name}
                                </span>
                              </button>
                            );
                          })}
                      </div>
                    </div>
                  )}
                  <div>
                    <p className="text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-2">
                      Banner Color
                    </p>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      {BANNER_COLORS.map((c) => (
                        <button
                          key={c.hex}
                          type="button"
                          onClick={() => {
                            setDraftBannerBgColor(c.hex);
                            setDraftBannerBgImageUrl(null);
                          }}
                          title={c.label}
                          className={`w-9 h-9 rounded-lg border-2 transition-transform ${
                            !draftBannerBgImageUrl && draftBannerBgColor === c.hex
                              ? 'border-[#00A2FF] scale-110'
                              : 'border-neutral-300 dark:border-neutral-600'
                          }`}
                          style={{ backgroundColor: c.hex }}
                        />
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          setDraftBannerBgColor('');
                          setDraftBannerBgImageUrl(null);
                        }}
                        className={`h-9 px-3 rounded-lg border text-xs font-semibold ${
                          !draftBannerBgColor && !draftBannerBgImageUrl
                            ? 'border-[#00A2FF] text-neutral-900 dark:text-white'
                            : 'border-neutral-200 dark:border-neutral-700 text-neutral-500'
                        }`}
                      >
                        {equippedBackground ? 'Equipped' : 'Default'}
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={closeModal}
                      className="h-9 px-4 rounded-lg bg-neutral-100 dark:bg-[#2A2D34] text-neutral-700 dark:text-neutral-300 text-xs font-semibold"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="h-9 px-5 rounded-lg bg-[#00A2FF] hover:bg-[#0090E3] text-white text-xs font-semibold"
                    >
                      Save Avatar
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
