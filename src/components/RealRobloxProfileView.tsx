import { useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Gift,
  UserPlus,
  Check,
  Users,
  Shirt,
  Gamepad2,
  Calendar,
  ExternalLink,
  Link2,
  Sparkles,
  ThumbsUp,
  ChevronRight,
  Award,
  Heart,
} from 'lucide-react';
import type { Friend, LiveRobloxGame, PublicRobloxPlayer } from '../types';
import { AvatarView } from './AvatarView';
import { GameThumbnail } from './GameThumbnail';

interface RealRobloxProfileViewProps {
  player: PublicRobloxPlayer;
  loading?: boolean;
  isOwnLinkedProfile?: boolean;
  isFriend?: boolean;
  friends?: Friend[];
  onBack?: () => void;
  onGiftClick?: () => void;
  onAddFriend?: () => void;
  onLinkAsMyProfile?: () => void;
  onUnlinkProfile?: () => void;
  onSelectGame?: (game: LiveRobloxGame) => void;
  onOpenFriendsPage?: () => void;
}

type ProfileTab = 'about' | 'creations';

function formatCompactCount(value: number | undefined): string {
  const num = value ?? 0;
  if (num >= 1_000_000_000) return `${(num / 1_000_000_000).toFixed(1)}B`;
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return num.toLocaleString();
}

export function RealRobloxProfileView({
  player,
  loading = false,
  isOwnLinkedProfile = false,
  isFriend = false,
  friends = [],
  onBack,
  onGiftClick,
  onAddFriend,
  onLinkAsMyProfile,
  onUnlinkProfile,
  onSelectGame,
  onOpenFriendsPage,
}: RealRobloxProfileViewProps) {
  const [activeTab, setActiveTab] = useState<ProfileTab>('about');
  const [avatarViewMode, setAvatarViewMode] = useState<'full' | 'headshot'>('full');
  const [following, setFollowing] = useState(false);

  const wearingItems = player.wearingItems ?? [];
  const collectibles = player.collectibles ?? [];
  const favorites = player.favorites ?? [];
  const creations = player.creations ?? [];
  const groups = player.groups ?? [];
  const previousUsernames = player.previousUsernames ?? [];
  const totalCreationVisits = creations.reduce((sum, g) => sum + g.placeVisits, 0);

  const presenceDotColor =
    player.presenceStatus === 'In-Game'
      ? 'bg-[#0066FF]'
      : player.presenceStatus === 'Online'
        ? 'bg-[#00B06F]'
        : player.presenceStatus === 'In-Studio'
          ? 'bg-amber-500'
          : null;

  return (
    <div className="space-y-4 max-w-5xl mx-auto">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Player Search
        </button>
      )}

      {/* Authentic Roblox Profile Header Card */}
      <section className="rounded-xl bg-white dark:bg-[#191B1F] border border-neutral-200 dark:border-[#26282E] overflow-hidden">
        <div className="p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-center gap-4 sm:gap-5 min-w-0">
            <div className="relative shrink-0">
              <AvatarView
                imageUrl={player.avatarHeadshotUrl}
                alt={player.displayName}
                size="xl"
                className="!w-24 !h-24 sm:!w-[116px] sm:!h-[116px] !rounded-full bg-neutral-200 dark:bg-[#2B2D33]"
              />
              {presenceDotColor && (
                <span
                  className={`absolute bottom-1 right-1 w-5 h-5 rounded-full ${presenceDotColor} border-[3px] border-white dark:border-[#191B1F]`}
                  title={player.presenceLocation || player.presenceStatus}
                />
              )}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="font-display font-bold text-2xl sm:text-[28px] text-neutral-900 dark:text-white tracking-tight leading-tight truncate">
                  {player.displayName}
                </h1>
                {player.hasVerifiedBadge && (
                  <BadgeCheck className="w-5 h-5 text-[#0066FF] shrink-0" aria-label="Verified" />
                )}
              </div>

              <p className="text-sm text-neutral-500 dark:text-[#A1A5AE] mt-0.5 truncate">
                @{player.name}
                {player.presenceStatus && player.presenceStatus !== 'Offline' && (
                  <span className="ml-2 text-xs font-medium text-[#00B06F]">
                    · {player.presenceStatus}
                    {player.presenceLocation ? ` (${player.presenceLocation})` : ''}
                  </span>
                )}
              </p>

              {/* Friends · Followers · Following */}
              <div className="flex items-center gap-5 mt-3 text-sm tabular-nums flex-wrap">
                <button
                  type="button"
                  onClick={onOpenFriendsPage}
                  className="text-left hover:underline"
                >
                  <span className="font-bold text-neutral-900 dark:text-white">
                    {formatCompactCount(player.friendsCount)}
                  </span>{' '}
                  <span className="text-neutral-500 dark:text-[#A1A5AE] text-xs">Friends</span>
                </button>
                <div>
                  <span className="font-bold text-neutral-900 dark:text-white">
                    {formatCompactCount(player.followersCount)}
                  </span>{' '}
                  <span className="text-neutral-500 dark:text-[#A1A5AE] text-xs">Followers</span>
                </div>
                <div>
                  <span className="font-bold text-neutral-900 dark:text-white">
                    {formatCompactCount(player.followingsCount)}
                  </span>{' '}
                  <span className="text-neutral-500 dark:text-[#A1A5AE] text-xs">Following</span>
                </div>
              </div>
            </div>
          </div>

          {/* Roblox Header Action Buttons */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onAddFriend && (
              <button
                type="button"
                disabled={isFriend}
                onClick={onAddFriend}
                className="h-9 px-4 rounded-lg bg-neutral-100 dark:bg-[#2B2D33] hover:bg-neutral-200 dark:hover:bg-[#363942] disabled:opacity-65 text-neutral-900 dark:text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                {isFriend ? (
                  <>
                    <Check className="w-4 h-4 text-[#00B06F]" />
                    Friends
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" />
                    Add Friend
                  </>
                )}
              </button>
            )}

            {!isOwnLinkedProfile && (
              <button
                type="button"
                onClick={() => setFollowing((prev) => !prev)}
                className={`h-9 px-4 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  following
                    ? 'bg-neutral-200 dark:bg-[#363942] text-neutral-900 dark:text-white'
                    : 'bg-neutral-100 dark:bg-[#2B2D33] hover:bg-neutral-200 dark:hover:bg-[#363942] text-neutral-900 dark:text-white'
                }`}
              >
                {following ? 'Following' : 'Follow'}
              </button>
            )}

            {onGiftClick && (
              <button
                type="button"
                onClick={onGiftClick}
                className="h-9 px-4 rounded-lg bg-[#00B06F] hover:bg-[#009960] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Gift className="w-4 h-4" />
                Gift R$ (Sim)
              </button>
            )}

            {onLinkAsMyProfile && !isOwnLinkedProfile && (
              <button
                type="button"
                onClick={onLinkAsMyProfile}
                className="h-9 px-3.5 rounded-lg bg-[#191919] dark:bg-white text-white dark:text-[#121215] hover:opacity-90 text-xs font-semibold inline-flex items-center gap-1.5 transition-opacity whitespace-nowrap"
              >
                <Link2 className="w-3.5 h-3.5" />
                Use as My Profile
              </button>
            )}

            {isOwnLinkedProfile && onUnlinkProfile && (
              <button
                type="button"
                onClick={onUnlinkProfile}
                className="h-9 px-3.5 rounded-lg bg-neutral-100 dark:bg-[#2B2D33] hover:bg-neutral-200 dark:hover:bg-[#363942] text-neutral-800 dark:text-neutral-200 text-xs font-semibold whitespace-nowrap"
              >
                Switch to Local
              </button>
            )}

            <a
              href={`https://www.roblox.com/users/${player.id}/profile`}
              target="_blank"
              rel="noopener noreferrer"
              className="h-9 px-3 rounded-lg border border-neutral-200 dark:border-[#32353E] hover:bg-neutral-50 dark:hover:bg-[#26282E] text-neutral-700 dark:text-neutral-200 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Roblox.com
            </a>
          </div>
        </div>

        {/* Full-Width Roblox About / Creations Tab Bar */}
        <div className="grid grid-cols-2 border-t border-neutral-200 dark:border-[#26282E]">
          <button
            type="button"
            onClick={() => setActiveTab('about')}
            className={`py-3 text-sm font-semibold border-b-2 transition-colors text-center ${
              activeTab === 'about'
                ? 'border-neutral-900 dark:border-white text-neutral-900 dark:text-white'
                : 'border-transparent text-neutral-500 dark:text-[#A1A5AE] hover:text-neutral-900 dark:hover:text-white'
            }`}
          >
            About
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('creations')}
            className={`py-3 text-sm font-semibold border-b-2 transition-colors text-center tabular-nums ${
              activeTab === 'creations'
                ? 'border-neutral-900 dark:border-white text-neutral-900 dark:text-white'
                : 'border-transparent text-neutral-500 dark:text-[#A1A5AE] hover:text-neutral-900 dark:hover:text-white'
            }`}
          >
            Creations
          </button>
        </div>
      </section>

      {loading ? (
        <div className="space-y-4">
          <div className="h-28 rounded-xl bg-white dark:bg-[#191B1F] border border-neutral-200 dark:border-[#26282E] animate-pulse" />
          <div className="h-72 rounded-xl bg-white dark:bg-[#191B1F] border border-neutral-200 dark:border-[#26282E] animate-pulse" />
        </div>
      ) : activeTab === 'about' ? (
        <div className="space-y-4">
          {/* 1. About Bio Section */}
          <section className="rounded-xl bg-white dark:bg-[#191B1F] border border-neutral-200 dark:border-[#26282E] p-5 sm:p-6">
            <h2 className="font-display font-bold text-lg text-neutral-900 dark:text-white mb-2">
              About
            </h2>
            <p className="text-sm text-neutral-700 dark:text-neutral-300 whitespace-pre-line leading-relaxed">
              {player.description?.trim()
                ? player.description
                : 'No bio added on this public Roblox profile.'}
            </p>
            {previousUsernames.length > 0 && (
              <p className="text-xs text-neutral-500 dark:text-[#A1A5AE] mt-3 pt-3 border-t border-neutral-100 dark:border-[#26282E]">
                Previous usernames: {previousUsernames.join(', ')}
              </p>
            )}
          </section>

          {/* 2. Currently Wearing Section (Exact Roblox 2-column stage + 4x2 item grid) */}
          <section className="rounded-xl bg-white dark:bg-[#191B1F] border border-neutral-200 dark:border-[#26282E] p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <h2 className="font-display font-bold text-lg text-neutral-900 dark:text-white">
                  Currently Wearing
                </h2>
                {player.avatarType && (
                  <span className="px-2 py-0.5 rounded-md bg-neutral-100 dark:bg-[#2B2D33] text-[11px] font-semibold text-neutral-600 dark:text-neutral-300">
                    {player.avatarType}
                  </span>
                )}
              </div>
              <span className="text-xs text-neutral-500 dark:text-[#A1A5AE] tabular-nums">
                {wearingItems.length} items
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
              {/* Left: Avatar Render Stage with Real Roblox Background + 2D/Headshot corner toggle */}
              <div className="md:col-span-5 relative rounded-xl bg-neutral-100 dark:bg-[#23252B] flex items-center justify-center p-6 min-h-[290px] overflow-hidden">
                {player.equippedBackground?.imageUrl && (
                  <>
                    <img
                      src={player.equippedBackground.imageUrl}
                      alt={`${player.equippedBackground.name} background`}
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                    <span className="absolute bottom-3 left-3 z-20 px-2 py-0.5 rounded-md bg-black/50 backdrop-blur-xs text-white text-[10px] font-medium">
                      {player.equippedBackground.name}
                    </span>
                  </>
                )}

                <button
                  type="button"
                  onClick={() =>
                    setAvatarViewMode((prev) => (prev === 'full' ? 'headshot' : 'full'))
                  }
                  className="absolute top-3 right-3 z-20 px-2.5 py-1 rounded-md bg-white/80 dark:bg-[#121215]/75 backdrop-blur-xs text-neutral-900 dark:text-white text-[11px] font-semibold border border-neutral-200 dark:border-[#343741] hover:opacity-90 transition-opacity"
                >
                  {avatarViewMode === 'full' ? 'Headshot' : 'Full Avatar'}
                </button>

                {!player.equippedBackground?.imageUrl && (
                  <div className="absolute bottom-6 w-32 h-5 rounded-full bg-black/15 dark:bg-black/40 blur-sm pointer-events-none" />
                )}

                {avatarViewMode === 'full' && player.avatarFullUrl ? (
                  <img
                    src={player.avatarFullUrl}
                    alt={`${player.displayName} avatar render`}
                    referrerPolicy="no-referrer"
                    className="relative z-10 max-h-[250px] w-auto object-contain"
                  />
                ) : (
                  <AvatarView
                    imageUrl={player.avatarHeadshotUrl}
                    alt={player.displayName}
                    size="xl"
                    className="relative z-10 !w-44 !h-44 !rounded-2xl"
                  />
                )}
              </div>

              {/* Right: 4x2 Equipped Items Grid */}
              <div className="md:col-span-7">
                {wearingItems.length === 0 ? (
                  <div className="h-full min-h-[200px] rounded-xl bg-neutral-50 dark:bg-[#23252B] flex flex-col items-center justify-center p-6 text-center text-sm text-neutral-500 dark:text-[#A1A5AE]">
                    <Sparkles className="w-6 h-6 mb-2 text-neutral-400" />
                    Default avatar look (no accessories listed).
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {wearingItems.map((item) => (
                      <a
                        key={item.id}
                        href={`https://www.roblox.com/catalog/${item.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={item.name}
                        className="group rounded-xl bg-neutral-100 dark:bg-[#23252B] hover:bg-neutral-200/80 dark:hover:bg-[#2D3038] p-2.5 flex flex-col transition-colors"
                      >
                        <div className="w-full aspect-square rounded-lg bg-white/70 dark:bg-[#191B1F] overflow-hidden flex items-center justify-center mb-2">
                          {item.thumbnailUrl ? (
                            <img
                              src={item.thumbnailUrl}
                              alt={item.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-contain p-1 group-hover:scale-105 transition-transform"
                            />
                          ) : (
                            <Shirt className="w-6 h-6 text-neutral-400" />
                          )}
                        </div>
                        <p className="text-xs font-medium text-neutral-900 dark:text-white line-clamp-2 leading-snug">
                          {item.name}
                        </p>
                        {item.assetType && (
                          <p className="text-[10px] text-neutral-500 dark:text-[#A1A5AE] mt-0.5 truncate">
                            {item.assetType}
                          </p>
                        )}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* 3. Friends Row (Matches Roblox Profile Friends Strip) */}
          <section className="rounded-xl bg-white dark:bg-[#191B1F] border border-neutral-200 dark:border-[#26282E] p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display font-bold text-lg text-neutral-900 dark:text-white tabular-nums">
                Friends ({formatCompactCount(player.friendsCount)})
              </h2>
              {onOpenFriendsPage && (
                <button
                  type="button"
                  onClick={onOpenFriendsPage}
                  className="text-xs font-semibold text-neutral-600 dark:text-[#A1A5AE] hover:text-neutral-900 dark:hover:text-white inline-flex items-center gap-0.5"
                >
                  See All
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {isOwnLinkedProfile && friends.length > 0 ? (
              <div className="flex items-start gap-4 overflow-x-auto pb-1">
                {friends.slice(0, 8).map((friend) => (
                  <div
                    key={friend.id}
                    className="flex flex-col items-center gap-1.5 shrink-0 w-[78px]"
                  >
                    <div className="relative">
                      <AvatarView
                        style={friend.avatarStyle}
                        bgColor={friend.avatarBgColor}
                        imageUrl={friend.avatarHeadshotUrl}
                        alt={friend.displayName}
                        size="lg"
                        className="!w-[68px] !h-[68px] !rounded-full"
                      />
                      {friend.status !== 'Offline' && (
                        <span className="absolute bottom-0.5 right-0.5 w-3.5 h-3.5 rounded-full bg-[#00B06F] border-2 border-white dark:border-[#191B1F]" />
                      )}
                    </div>
                    <p className="text-xs font-medium text-neutral-900 dark:text-white truncate w-full text-center">
                      {friend.displayName}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-neutral-500 dark:text-[#A1A5AE]">
                {player.friendsCount
                  ? `This player has ${player.friendsCount.toLocaleString()} friends on Roblox (individual friend lists require Roblox authentication to view).`
                  : 'No friends displayed.'}
              </p>
            )}
          </section>

          {/* 4. Collections / Limiteds (Real public collectibles from Roblox Inventory API) */}
          {collectibles.length > 0 && (
            <section className="rounded-xl bg-white dark:bg-[#191B1F] border border-neutral-200 dark:border-[#26282E] p-5 sm:p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display font-bold text-lg text-neutral-900 dark:text-white inline-flex items-center gap-2">
                  <Award className="w-5 h-5 text-neutral-500" />
                  Collections
                </h2>
                <span className="text-xs text-neutral-500 dark:text-[#A1A5AE]">
                  Limited & Collectible Items
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
                {collectibles.map((item) => (
                  <a
                    key={item.assetId}
                    href={`https://www.roblox.com/catalog/${item.assetId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group rounded-xl bg-neutral-100 dark:bg-[#23252B] hover:bg-neutral-200/80 dark:hover:bg-[#2D3038] p-2.5 flex flex-col transition-colors"
                  >
                    <div className="w-full aspect-square rounded-lg bg-white/70 dark:bg-[#191B1F] overflow-hidden flex items-center justify-center mb-2">
                      {item.thumbnailUrl ? (
                        <img
                          src={item.thumbnailUrl}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain p-1 group-hover:scale-105 transition-transform"
                        />
                      ) : (
                        <Award className="w-6 h-6 text-neutral-400" />
                      )}
                    </div>
                    <p className="text-xs font-medium text-neutral-900 dark:text-white line-clamp-2 leading-snug">
                      {item.name}
                    </p>
                    {item.recentAveragePrice !== null && (
                      <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
                        RAP {item.recentAveragePrice.toLocaleString()}
                      </p>
                    )}
                  </a>
                ))}
              </div>
            </section>
          )}

          {/* 5. Favorites (Real favorited Roblox experiences) */}
          {favorites.length > 0 && (
            <section className="rounded-xl bg-white dark:bg-[#191B1F] border border-neutral-200 dark:border-[#26282E] p-5 sm:p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display font-bold text-lg text-neutral-900 dark:text-white inline-flex items-center gap-2">
                  <Heart className="w-5 h-5 text-neutral-500" />
                  Favorites
                </h2>
                <span className="text-xs text-neutral-500 dark:text-[#A1A5AE]">
                  {favorites.length} experiences
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {favorites.map((fav) => (
                  <button
                    key={fav.universeId}
                    type="button"
                    onClick={() => onSelectGame?.(fav)}
                    className="group text-left flex flex-col"
                  >
                    <div className="aspect-[16/9] w-full rounded-xl overflow-hidden bg-neutral-200 dark:bg-[#23252B]">
                      <GameThumbnail
                        thumbnailUrl={fav.thumbnailUrl}
                        title={fav.name}
                        className="group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    </div>
                    <p className="mt-1.5 text-xs font-semibold text-neutral-900 dark:text-white truncate">
                      {fav.name}
                    </p>
                    <p className="text-[11px] text-neutral-500 dark:text-[#A1A5AE] inline-flex items-center gap-1 mt-0.5 tabular-nums">
                      <ThumbsUp className="w-3 h-3" />
                      {fav.rating}% Rating
                    </p>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* 6. Communities / Groups */}
          <section className="rounded-xl bg-white dark:bg-[#191B1F] border border-neutral-200 dark:border-[#26282E] p-5 sm:p-6">
            <h2 className="font-display font-bold text-lg text-neutral-900 dark:text-white inline-flex items-center gap-2 mb-4">
              <Users className="w-5 h-5 text-neutral-500" />
              Communities ({groups.length})
            </h2>

            {groups.length === 0 ? (
              <p className="text-sm text-neutral-500 dark:text-[#A1A5AE]">
                No public communities displayed for this profile.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {groups.map((grp) => (
                  <a
                    key={grp.id}
                    href={`https://www.roblox.com/communities/${grp.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-3 rounded-xl bg-neutral-50 dark:bg-[#23252B] hover:bg-neutral-100 dark:hover:bg-[#2D3038] flex items-center gap-3 transition-colors"
                  >
                    <AvatarView
                      imageUrl={grp.iconUrl}
                      alt={grp.name}
                      size="md"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1">
                        <p className="text-xs font-semibold text-neutral-900 dark:text-white truncate">
                          {grp.name}
                        </p>
                        {grp.hasVerifiedBadge && (
                          <BadgeCheck className="w-3.5 h-3.5 text-[#0066FF] shrink-0" />
                        )}
                      </div>
                      <p className="text-[11px] text-neutral-500 dark:text-[#A1A5AE] truncate">
                        {grp.roleName}
                      </p>
                      <p className="text-[11px] text-neutral-500 dark:text-[#A1A5AE] tabular-nums">
                        {formatCompactCount(grp.memberCount)} members
                      </p>
                    </div>
                  </a>
                ))}
              </div>
            )}
          </section>

          {/* 7. Statistics Card (Exact Roblox bottom card) */}
          <section className="rounded-xl bg-white dark:bg-[#191B1F] border border-neutral-200 dark:border-[#26282E] p-5 sm:p-6">
            <h2 className="font-display font-bold text-lg text-neutral-900 dark:text-white mb-4">
              Statistics
            </h2>
            <div className="grid grid-cols-3 gap-4 text-center sm:text-left">
              <div>
                <p className="text-xs text-neutral-500 dark:text-[#A1A5AE]">Join Date</p>
                <p className="font-display font-bold text-sm sm:text-base text-neutral-900 dark:text-white mt-1 tabular-nums inline-flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-neutral-400 hidden sm:inline" />
                  {player.created
                    ? new Date(player.created).toLocaleDateString([], {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })
                    : 'Unknown'}
                </p>
              </div>
              <div>
                <p className="text-xs text-neutral-500 dark:text-[#A1A5AE]">Place Visits</p>
                <p className="font-display font-bold text-sm sm:text-base text-neutral-900 dark:text-white mt-1 tabular-nums">
                  {totalCreationVisits.toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-xs text-neutral-500 dark:text-[#A1A5AE]">User ID</p>
                <p className="font-mono font-bold text-sm sm:text-base text-neutral-900 dark:text-white mt-1 tabular-nums">
                  {player.id}
                </p>
              </div>
            </div>
          </section>
        </div>
      ) : (
        /* Creations Tab */
        <section className="rounded-xl bg-white dark:bg-[#191B1F] border border-neutral-200 dark:border-[#26282E] p-5 sm:p-6">
          <h2 className="font-display font-bold text-lg text-neutral-900 dark:text-white inline-flex items-center gap-2 mb-4">
            <Gamepad2 className="w-5 h-5 text-neutral-500" />
            Experiences ({creations.length})
          </h2>

          {creations.length === 0 ? (
            <p className="text-sm text-neutral-500 dark:text-[#A1A5AE] py-8 text-center">
              No public experiences published on this Roblox account.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {creations.map((exp) => {
                const gameObj: LiveRobloxGame = {
                  universeId: exp.id,
                  rootPlaceId: exp.rootPlaceId ?? 0,
                  name: exp.name,
                  description: exp.description,
                  creatorName: player.displayName,
                  creatorId: player.id,
                  creatorVerified: player.hasVerifiedBadge,
                  playing: exp.playing ?? 0,
                  visits: exp.placeVisits,
                  maxPlayers: 20,
                  rating: 88,
                  genre: 'All Genres',
                  thumbnailUrl: exp.thumbnailUrl ?? exp.iconUrl,
                };
                return (
                  <button
                    key={exp.id}
                    type="button"
                    onClick={() => onSelectGame?.(gameObj)}
                    className="group text-left rounded-xl bg-neutral-50 dark:bg-[#23252B] overflow-hidden flex flex-col hover:ring-1 hover:ring-neutral-400 dark:hover:ring-neutral-500 transition-all"
                  >
                    <div className="aspect-[16/9] w-full bg-neutral-200 dark:bg-[#191B1F] overflow-hidden">
                      <GameThumbnail
                        thumbnailUrl={exp.thumbnailUrl ?? exp.iconUrl}
                        title={exp.name}
                        className="group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    </div>
                    <div className="p-3.5 flex-1 flex flex-col justify-between gap-2 w-full">
                      <div>
                        <h3 className="font-display font-semibold text-sm text-neutral-900 dark:text-white line-clamp-1">
                          {exp.name}
                        </h3>
                        <p className="text-xs text-neutral-500 dark:text-[#A1A5AE] mt-1 line-clamp-2">
                          {exp.description || 'Public Roblox experience'}
                        </p>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-neutral-200 dark:border-[#2F323A] text-[11px] text-neutral-500 dark:text-[#A1A5AE] tabular-nums">
                        <span>{formatCompactCount(exp.placeVisits)} visits</span>
                        <span>{(exp.playing ?? 0).toLocaleString()} playing</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
