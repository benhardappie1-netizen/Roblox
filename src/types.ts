export type NavTab =
  | 'home'
  | 'games'
  | 'robux'
  | 'players'
  | 'friends'
  | 'profile'
  | 'settings';

export type HomeSubTab = 'foryou' | 'charts' | 'plus';

export interface LiveRobloxGame {
  universeId: number;
  rootPlaceId: number;
  name: string;
  description: string;
  creatorName: string;
  creatorId: number;
  creatorVerified: boolean;
  playing: number;
  visits: number;
  maxPlayers: number;
  rating: number;
  genre: string;
  thumbnailUrl: string | null;
  iconUrl?: string | null;
  galleryUrls?: string[];
  created?: string;
  updated?: string;
}

export type TransactionType =
  | 'transfer_sent'
  | 'transfer_received'
  | 'gift_sent'
  | 'game_reward'
  | 'daily_bonus'
  | 'robux_purchase';

export interface Transaction {
  id: string;
  type: TransactionType;
  senderName: string;
  recipientName: string;
  recipientDisplayName?: string;
  recipientRobloxId?: number;
  recipientAvatarUrl?: string | null;
  amount: number;
  note: string;
  timestamp: string;
  simulatedOnly: true;
}

export interface Friend {
  id: string;
  username: string;
  displayName: string;
  status: 'Online' | 'In-Game' | 'Offline';
  currentGameId?: string;
  currentGameTitle?: string;
  avatarStyle: AvatarStyle;
  avatarBgColor: string;
  avatarHeadshotUrl?: string | null;
  robloxId?: number;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  category: 'robux' | 'gift' | 'game' | 'friend';
}

export type AvatarStyle =
  | 'classic'
  | 'visor'
  | 'knight'
  | 'builder'
  | 'neon'
  | 'astronaut';

export type ProfileThemeId =
  | 'default'
  | 'pink'
  | 'green'
  | 'sky'
  | 'purple'
  | 'ocean'
  | 'sunset'
  | 'gold'
  | 'red'
  | 'indigo'
  | 'mint'
  | 'slate'
  | 'coral'
  | 'lime'
  | 'lavender'
  | 'berry';

export type DisplayNameBadge = 'plus' | 'verified' | 'none';

export interface UserProfile {
  username: string;
  displayName: string;
  bio: string;
  avatarStyle: AvatarStyle;
  avatarBgColor: string;
  bannerBgColor?: string;
  bannerBgImageUrl?: string | null;
  profileTheme?: ProfileThemeId;
  displayNameBadge?: DisplayNameBadge;
  theme: 'light' | 'dark';
  soundEnabled: boolean;
  compactGrid: boolean;
  isLoggedIn: boolean;
  linkedRobloxId?: number | null;
  linkedManuallyCleared?: boolean;
  plusPlan?: 'Plus' | 'Plus 500' | 'Plus 1000' | null;
}

export interface WearingItem {
  id: number;
  name: string;
  assetType?: string;
  thumbnailUrl: string | null;
  priceInRobux?: number | null;
  isForSale?: boolean;
}

export interface RobloxCollectible {
  assetId: number;
  name: string;
  recentAveragePrice: number | null;
  thumbnailUrl: string | null;
}

export interface RobloxCreation {
  id: number;
  name: string;
  description: string;
  placeVisits: number;
  rootPlaceId: number | null;
  iconUrl: string | null;
  thumbnailUrl?: string | null;
  playing?: number;
}

export interface RobloxGroupMembership {
  id: number;
  name: string;
  memberCount: number;
  roleName: string;
  hasVerifiedBadge: boolean;
  iconUrl: string | null;
}

export interface RobloxBackgroundItem {
  id: number;
  name: string;
  imageUrl: string | null;
}

export interface PublicRobloxPlayer {
  id: number;
  name: string;
  displayName: string;
  hasVerifiedBadge: boolean;
  avatarHeadshotUrl: string | null;
  avatarFullUrl?: string | null;
  avatarType?: string;
  description?: string;
  created?: string;
  isBanned?: boolean;
  friendsCount?: number;
  followersCount?: number;
  followingsCount?: number;
  presenceStatus?: 'Offline' | 'Online' | 'In-Game' | 'In-Studio';
  presenceLocation?: string;
  previousUsernames?: string[];
  wearingItems?: WearingItem[];
  equippedBackground?: RobloxBackgroundItem | null;
  ownedBackgrounds?: RobloxBackgroundItem[];
  collectibles?: RobloxCollectible[];
  favorites?: LiveRobloxGame[];
  creations?: RobloxCreation[];
  groups?: RobloxGroupMembership[];
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}
