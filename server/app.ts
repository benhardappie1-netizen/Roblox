import express from 'express';
import type { Request, Response } from 'express';
import crypto from 'node:crypto';


interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

interface RobloxSearchItem {
  id: number;
  name: string;
  displayName: string;
  hasVerifiedBadge?: boolean;
  previousUsernames?: string[];
}

interface RobloxThumbnailItem {
  targetId: number;
  state: string;
  imageUrl: string | null;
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

const CACHE_TTL_MS = 120_000;
const FETCH_TIMEOUT_MS = 6_500;
const cache = new Map<string, CacheEntry<unknown>>();

function getCached<T>(key: string): T | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.value as T;
}

function setCached<T>(key: string, value: T): void {
  if (cache.size > 250) {
    const firstKey = cache.keys().next().value;
    if (firstKey) cache.delete(firstKey);
  }
  cache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
}

async function fetchRobloxJson<T>(url: string, init?: RequestInit): Promise<{ ok: boolean; status: number; data: T | null }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      ...init,
      signal: controller.signal,
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'MyRobloxSimulator/1.0',
        ...(init?.headers ?? {}),
      },
    });
    if (!response.ok) {
      return { ok: false, status: response.status, data: null };
    }
    const data = (await response.json()) as T;
    return { ok: true, status: response.status, data };
  } catch {
    return { ok: false, status: 502, data: null };
  } finally {
    clearTimeout(timer);
  }
}

async function fetchHeadshots(userIds: number[]): Promise<Map<number, string>> {
  const map = new Map<number, string>();
  if (userIds.length === 0) return map;

  const cleanIds = Array.from(new Set(userIds.filter((id) => Number.isInteger(id) && id > 0))).slice(0, 20);
  if (cleanIds.length === 0) return map;

  const url = `https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${cleanIds.join(',')}&size=150x150&format=Png&isCircular=false`;
  const res = await fetchRobloxJson<{ data?: RobloxThumbnailItem[] }>(url);
  if (res.ok && Array.isArray(res.data?.data)) {
    for (const item of res.data.data) {
      if (item.targetId && item.imageUrl && item.state === 'Completed') {
        map.set(item.targetId, item.imageUrl);
      }
    }
  }
  return map;
}

async function fetchFullAvatar(userId: number): Promise<string | null> {
  const url = `https://thumbnails.roblox.com/v1/users/avatar?userIds=${userId}&size=420x420&format=Png&isCircular=false`;
  const res = await fetchRobloxJson<{ data?: RobloxThumbnailItem[] }>(url);
  if (res.ok && Array.isArray(res.data?.data)) {
    const first = res.data.data[0];
    if (first?.imageUrl && first.state === 'Completed') {
      return first.imageUrl;
    }
  }
  return null;
}

async function fetchAssetThumbnails(assetIds: number[]): Promise<Map<number, string>> {
  const thumbMap = new Map<number, string>();
  const clean = Array.from(new Set(assetIds.filter((id) => Number.isInteger(id) && id > 0))).slice(0, 20);
  if (clean.length === 0) return thumbMap;

  const thumbRes = await fetchRobloxJson<{ data?: RobloxThumbnailItem[] }>(
    `https://thumbnails.roblox.com/v1/assets?assetIds=${clean.join(',')}&size=150x150&format=Png`,
  );
  if (thumbRes.ok && Array.isArray(thumbRes.data?.data)) {
    for (const t of thumbRes.data.data) {
      if (t.targetId && t.imageUrl && t.state === 'Completed') {
        thumbMap.set(t.targetId, t.imageUrl);
      }
    }
  }
  return thumbMap;
}

async function fetchBackgroundThumbnails(assetIds: number[]): Promise<Map<number, string>> {
  const thumbMap = new Map<number, string>();
  const clean = Array.from(new Set(assetIds.filter((id) => Number.isInteger(id) && id > 0))).slice(0, 12);
  if (clean.length === 0) return thumbMap;

  const thumbRes = await fetchRobloxJson<{ data?: RobloxThumbnailItem[] }>(
    `https://thumbnails.roblox.com/v1/assets?assetIds=${clean.join(',')}&size=768x432&format=Png&isCircular=false`,
  );
  if (thumbRes.ok && Array.isArray(thumbRes.data?.data)) {
    for (const t of thumbRes.data.data) {
      if (t.targetId && t.imageUrl && t.state === 'Completed') {
        thumbMap.set(t.targetId, t.imageUrl);
      }
    }
  }
  return thumbMap;
}

interface AssetEconomyInfo {
  name?: string;
  assetTypeId?: number;
  priceInRobux?: number | null;
  isForSale?: boolean;
}

async function fetchAssetEconomyDetail(assetId: number): Promise<AssetEconomyInfo> {
  const cacheKey = `asset_econ_v2:${assetId}`;
  const cached = getCached<AssetEconomyInfo>(cacheKey);
  if (cached) return cached;

  const res = await fetchRobloxJson<{
    Name?: string;
    AssetTypeId?: number;
    PriceInRobux?: number | null;
    IsForSale?: boolean;
  }>(`https://economy.roblox.com/v2/assets/${assetId}/details`);

  if (!res.ok || !res.data) {
    return {};
  }

  const parsed: AssetEconomyInfo = {
    name: res.data.Name,
    assetTypeId: typeof res.data.AssetTypeId === 'number' ? res.data.AssetTypeId : undefined,
    priceInRobux: typeof res.data.PriceInRobux === 'number' ? res.data.PriceInRobux : null,
    isForSale: Boolean(res.data.IsForSale),
  };
  setCached(cacheKey, parsed);
  return parsed;
}

async function fetchAssetEconomyDetailsBatched(
  assetIds: number[],
): Promise<Map<number, AssetEconomyInfo>> {
  const map = new Map<number, AssetEconomyInfo>();
  for (let i = 0; i < assetIds.length; i += 3) {
    const chunk = assetIds.slice(i, i + 3);
    const results = await Promise.all(chunk.map((id) => fetchAssetEconomyDetail(id)));
    chunk.forEach((id, idx) => {
      map.set(id, results[idx]);
    });
  }
  return map;
}

async function fetchAvatarAndWearing(userId: number): Promise<{
  avatarType: string;
  wearingItems: WearingItem[];
  rawAssetIds: number[];
}> {
  // Prefer v2 endpoint (less aggressively rate-limited than v1)
  const avatarV2Res = await fetchRobloxJson<{
    playerAvatarType?: string;
    assets?: Array<{
      id: number;
      name?: string;
      assetType?: { id?: number; name?: string };
    }>;
  }>(`https://avatar.roblox.com/v2/avatar/users/${userId}/avatar`);

  const avatarRes = avatarV2Res.ok && Array.isArray(avatarV2Res.data?.assets)
    ? avatarV2Res
    : await fetchRobloxJson<{
        playerAvatarType?: string;
        assets?: Array<{
          id: number;
          name?: string;
          assetType?: { id?: number; name?: string };
        }>;
      }>(`https://avatar.roblox.com/v1/users/${userId}/avatar`);

  if (avatarRes.ok && Array.isArray(avatarRes.data?.assets) && avatarRes.data.assets.length > 0) {
    const allAssets = avatarRes.data.assets;
    const rawAssets = allAssets.slice(0, 8);
    const assetIds = rawAssets.map((a) => a.id);
    const [thumbMap, econMap] = await Promise.all([
      fetchAssetThumbnails(assetIds),
      fetchAssetEconomyDetailsBatched(assetIds),
    ]);
    return {
      avatarType: avatarRes.data.playerAvatarType || 'R15',
      rawAssetIds: allAssets.map((a) => a.id),
      wearingItems: rawAssets.map((a) => {
        const econ = econMap.get(a.id);
        return {
          id: a.id,
          name: a.name || econ?.name || `Avatar Item #${a.id}`,
          assetType: a.assetType?.name,
          thumbnailUrl: thumbMap.get(a.id) ?? null,
          priceInRobux: econ?.priceInRobux ?? null,
          isForSale: econ?.isForSale,
        };
      }),
    };
  }

  // Fallback to currently-wearing endpoint
  const wearingRes = await fetchRobloxJson<{ assetIds?: number[] }>(
    `https://avatar.roblox.com/v1/users/${userId}/currently-wearing`,
  );
  const assetIds = Array.isArray(wearingRes.data?.assetIds)
    ? wearingRes.data.assetIds.filter((id) => Number.isInteger(id) && id > 0).slice(0, 8)
    : [];
  if (assetIds.length === 0) {
    return { avatarType: avatarRes.data?.playerAvatarType || 'R15', wearingItems: [], rawAssetIds: [] };
  }

  const [thumbMap, econMap] = await Promise.all([
    fetchAssetThumbnails(assetIds),
    fetchAssetEconomyDetailsBatched(assetIds),
  ]);

  return {
    avatarType: avatarRes.data?.playerAvatarType || 'R15',
    rawAssetIds: assetIds,
    wearingItems: assetIds.map((id) => {
      const econ = econMap.get(id);
      return {
        id,
        name: econ?.name || `Avatar Item #${id}`,
        thumbnailUrl: thumbMap.get(id) ?? null,
        priceInRobux: econ?.priceInRobux ?? null,
        isForSale: econ?.isForSale,
      };
    }),
  };
}

async function fetchUserBackgrounds(
  userId: number,
  avatarAssetIds: number[],
): Promise<{ equippedBackground: RobloxBackgroundItem | null; ownedBackgrounds: RobloxBackgroundItem[] }> {
  const [profileRes, invRes] = await Promise.all([
    fetchRobloxJson<{
      components?: {
        CurrentlyWearing?: {
          assets?: Array<{ assetId?: number }>;
        };
      };
    }>('https://apis.roblox.com/profile-platform-api/v1/profiles/get', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        profileId: String(userId),
        profileType: 'User',
        components: [{ component: 'CurrentlyWearing' }],
      }),
    }),
    fetchRobloxJson<{
      data?: Array<{ assetId: number; assetName?: string }>;
    }>(`https://inventory.roblox.com/v2/users/${userId}/inventory/92?limit=10&sortOrder=Desc`),
  ]);

  const ownedRaw = invRes.ok && Array.isArray(invRes.data?.data) ? invRes.data.data : [];
  const ownedMap = new Map<number, string>();
  for (const item of ownedRaw) {
    if (item.assetId && !ownedMap.has(item.assetId)) {
      ownedMap.set(item.assetId, item.assetName || `Background #${item.assetId}`);
    }
  }

  const profileWearingIds = (profileRes.data?.components?.CurrentlyWearing?.assets ?? [])
    .map((a) => a.assetId)
    .filter((id): id is number => typeof id === 'number' && Number.isInteger(id) && id > 0);

  let equippedId: number | null = null;
  let equippedName: string | null = null;

  // 1. Instant match: any asset in profile CurrentlyWearing that is also in inventory type 92 (AvatarBackground)
  for (const id of profileWearingIds) {
    if (ownedMap.has(id)) {
      equippedId = id;
      equippedName = ownedMap.get(id) ?? null;
      break;
    }
  }

  // 2. Fallback for private inventories: check extra IDs in CurrentlyWearing not present in avatar v2 assets
  if (!equippedId) {
    const avatarSet = new Set(avatarAssetIds);
    const extras = profileWearingIds.filter((id) => !avatarSet.has(id)).slice(0, 4);
    for (const id of extras) {
      const econ = await fetchAssetEconomyDetail(id);
      if (econ.assetTypeId === 92) {
        equippedId = id;
        equippedName = econ.name || `Background #${id}`;
        break;
      }
    }
  }

  // Fetch 768x432 landscape images for equipped + up to 6 owned backgrounds
  const ownedList = Array.from(ownedMap.entries()).slice(0, 6);
  const idsToFetch = new Set<number>(ownedList.map(([id]) => id));
  if (equippedId) idsToFetch.add(equippedId);

  const bgThumbs = await fetchBackgroundThumbnails(Array.from(idsToFetch));

  const equippedBackground: RobloxBackgroundItem | null = equippedId
    ? {
        id: equippedId,
        name: equippedName || `Background #${equippedId}`,
        imageUrl: bgThumbs.get(equippedId) ?? null,
      }
    : null;

  const ownedBackgrounds: RobloxBackgroundItem[] = ownedList.map(([id, name]) => ({
    id,
    name,
    imageUrl: bgThumbs.get(id) ?? null,
  }));

  return { equippedBackground, ownedBackgrounds };
}

async function fetchUserCollectibles(userId: number): Promise<RobloxCollectible[]> {
  const colRes = await fetchRobloxJson<{
    data?: Array<{
      assetId: number;
      name?: string;
      recentAveragePrice?: number | null;
    }>;
  }>(`https://inventory.roblox.com/v1/users/${userId}/assets/collectibles?limit=10`);

  const raw = colRes.ok && Array.isArray(colRes.data?.data) ? colRes.data.data : [];
  if (raw.length === 0) return [];

  // Deduplicate by assetId, keep up to 6
  const uniqueMap = new Map<number, { assetId: number; name: string; recentAveragePrice: number | null }>();
  for (const item of raw) {
    if (item.assetId && !uniqueMap.has(item.assetId)) {
      uniqueMap.set(item.assetId, {
        assetId: item.assetId,
        name: item.name || `Collectible #${item.assetId}`,
        recentAveragePrice: typeof item.recentAveragePrice === 'number' ? item.recentAveragePrice : null,
      });
    }
    if (uniqueMap.size >= 6) break;
  }

  const items = Array.from(uniqueMap.values());
  const thumbMap = await fetchAssetThumbnails(items.map((i) => i.assetId));

  return items.map((i) => ({
    ...i,
    thumbnailUrl: thumbMap.get(i.assetId) ?? null,
  }));
}

async function fetchUserFavorites(userId: number): Promise<LiveRobloxGame[]> {
  const favRes = await fetchRobloxJson<{
    data?: Array<{
      id: number;
      name?: string;
      placeVisits?: number;
      rootPlace?: { id?: number };
    }>;
  }>(`https://games.roblox.com/v2/users/${userId}/favorite/games?accessFilter=2&limit=10`);

  const raw = favRes.ok && Array.isArray(favRes.data?.data) ? favRes.data.data.slice(0, 6) : [];
  if (raw.length === 0) return [];
  return hydrateRobloxGames(raw.map((g) => g.id));
}

async function fetchUserPresence(userId: number): Promise<{
  status: 'Offline' | 'Online' | 'In-Game' | 'In-Studio';
  lastLocation?: string;
}> {
  const res = await fetchRobloxJson<{
    userPresences?: Array<{
      userPresenceType?: number;
      lastLocation?: string;
    }>;
  }>('https://presence.roblox.com/v1/presence/users', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userIds: [userId] }),
  });

  const entry = res.ok ? res.data?.userPresences?.[0] : undefined;
  const type = entry?.userPresenceType ?? 0;
  if (type === 2) return { status: 'In-Game', lastLocation: entry?.lastLocation || 'In-Game' };
  if (type === 3) return { status: 'In-Studio', lastLocation: entry?.lastLocation || 'Roblox Studio' };
  if (type === 1) return { status: 'Online', lastLocation: entry?.lastLocation || 'Website' };
  return { status: 'Offline', lastLocation: entry?.lastLocation };
}

async function fetchPreviousUsernames(userId: number): Promise<string[]> {
  const res = await fetchRobloxJson<{ data?: Array<{ name?: string }> }>(
    `https://users.roblox.com/v1/users/${userId}/username-history?limit=10&sortOrder=Desc`,
  );
  if (!res.ok || !Array.isArray(res.data?.data)) return [];
  return res.data.data
    .map((item) => item.name)
    .filter((name): name is string => Boolean(name))
    .slice(0, 5);
}

async function fetchUserCreations(userId: number): Promise<RobloxCreation[]> {
  const gamesRes = await fetchRobloxJson<{
    data?: Array<{
      id: number;
      name: string;
      description?: string | null;
      placeVisits?: number;
      rootPlace?: { id?: number };
    }>;
  }>(`https://games.roblox.com/v2/users/${userId}/games?accessFilter=2&limit=10&sortOrder=Desc`);

  const rawGames = gamesRes.ok && Array.isArray(gamesRes.data?.data) ? gamesRes.data.data.slice(0, 8) : [];
  if (rawGames.length === 0) return [];

  const universeIds = rawGames.map((g) => g.id).filter((id) => Number.isInteger(id) && id > 0);
  const [iconRes, hydratedGames] = await Promise.all([
    universeIds.length > 0
      ? fetchRobloxJson<{ data?: RobloxThumbnailItem[] }>(
          `https://thumbnails.roblox.com/v1/games/icons?universeIds=${universeIds.join(',')}&size=256x256&format=Png`,
        )
      : Promise.resolve({ ok: false, status: 400, data: null }),
    hydrateRobloxGames(universeIds),
  ]);

  const iconMap = new Map<number, string>();
  if (iconRes.ok && Array.isArray(iconRes.data?.data)) {
    for (const item of iconRes.data.data) {
      if (item.targetId && item.imageUrl && item.state === 'Completed') {
        iconMap.set(item.targetId, item.imageUrl);
      }
    }
  }

  const hydratedMap = new Map(hydratedGames.map((g) => [g.universeId, g]));

  return rawGames.map((g) => {
    const h = hydratedMap.get(g.id);
    return {
      id: g.id,
      name: g.name || 'Untitled Experience',
      description: g.description || h?.description || '',
      placeVisits: typeof g.placeVisits === 'number' ? g.placeVisits : (h?.visits ?? 0),
      rootPlaceId: g.rootPlace?.id ?? h?.rootPlaceId ?? null,
      iconUrl: iconMap.get(g.id) ?? null,
      thumbnailUrl: h?.thumbnailUrl ?? null,
      playing: h?.playing ?? 0,
    };
  });
}

async function fetchUserGroups(userId: number): Promise<RobloxGroupMembership[]> {
  const groupsRes = await fetchRobloxJson<{
    data?: Array<{
      group?: { id: number; name: string; memberCount?: number; hasVerifiedBadge?: boolean };
      role?: { name?: string };
    }>;
  }>(`https://groups.roblox.com/v2/users/${userId}/groups/roles`);

  const rawGroups = groupsRes.ok && Array.isArray(groupsRes.data?.data) ? groupsRes.data.data.slice(0, 8) : [];
  const validGroups = rawGroups.filter((item) => item.group?.id);
  if (validGroups.length === 0) return [];

  const groupIds = validGroups.map((g) => g.group!.id);
  const iconRes = await fetchRobloxJson<{ data?: RobloxThumbnailItem[] }>(
    `https://thumbnails.roblox.com/v1/groups/icons?groupIds=${groupIds.join(',')}&size=150x150&format=Png`,
  );

  const iconMap = new Map<number, string>();
  if (iconRes.ok && Array.isArray(iconRes.data?.data)) {
    for (const item of iconRes.data.data) {
      if (item.targetId && item.imageUrl && item.state === 'Completed') {
        iconMap.set(item.targetId, item.imageUrl);
      }
    }
  }

  return validGroups.map((entry) => ({
    id: entry.group!.id,
    name: entry.group!.name,
    memberCount: entry.group!.memberCount ?? 0,
    roleName: entry.role?.name || 'Member',
    hasVerifiedBadge: Boolean(entry.group!.hasVerifiedBadge),
    iconUrl: iconMap.get(entry.group!.id) ?? null,
  }));
}

async function loadFullRobloxProfile(userId: number): Promise<{ status: number; player: PublicRobloxPlayer | null }> {
  const cacheKey = `full_user_v5:${userId}`;
  const cached = getCached<PublicRobloxPlayer>(cacheKey);
  if (cached) {
    return { status: 200, player: cached };
  }

  const [
    userRes,
    headshots,
    fullAvatar,
    friendsCountRes,
    followersCountRes,
    followingsCountRes,
    avatarAndWearing,
    collectibles,
    favorites,
    creations,
    groups,
    presence,
    previousUsernames,
  ] = await Promise.all([
    fetchRobloxJson<{
      id: number;
      name: string;
      displayName: string;
      description?: string;
      created?: string;
      isBanned?: boolean;
      hasVerifiedBadge?: boolean;
    }>(`https://users.roblox.com/v1/users/${userId}`),
    fetchHeadshots([userId]),
    fetchFullAvatar(userId),
    fetchRobloxJson<{ count?: number }>(`https://friends.roblox.com/v1/users/${userId}/friends/count`),
    fetchRobloxJson<{ count?: number }>(`https://friends.roblox.com/v1/users/${userId}/followers/count`),
    fetchRobloxJson<{ count?: number }>(`https://friends.roblox.com/v1/users/${userId}/followings/count`),
    fetchAvatarAndWearing(userId),
    fetchUserCollectibles(userId),
    fetchUserFavorites(userId),
    fetchUserCreations(userId),
    fetchUserGroups(userId),
    fetchUserPresence(userId),
    fetchPreviousUsernames(userId),
  ]);

  if (!userRes.ok || !userRes.data?.id) {
    return { status: userRes.status, player: null };
  }

  const backgrounds = await fetchUserBackgrounds(userId, avatarAndWearing.rawAssetIds);

  const player: PublicRobloxPlayer = {
    id: userRes.data.id,
    name: userRes.data.name,
    displayName: userRes.data.displayName || userRes.data.name,
    hasVerifiedBadge: Boolean(userRes.data.hasVerifiedBadge),
    description: userRes.data.description || '',
    created: userRes.data.created,
    isBanned: Boolean(userRes.data.isBanned),
    avatarHeadshotUrl: headshots.get(userId) ?? null,
    avatarFullUrl: fullAvatar ?? headshots.get(userId) ?? null,
    avatarType: avatarAndWearing.avatarType,
    friendsCount: typeof friendsCountRes.data?.count === 'number' ? friendsCountRes.data.count : 0,
    followersCount: typeof followersCountRes.data?.count === 'number' ? followersCountRes.data.count : 0,
    followingsCount: typeof followingsCountRes.data?.count === 'number' ? followingsCountRes.data.count : 0,
    presenceStatus: presence.status,
    presenceLocation: presence.lastLocation,
    previousUsernames,
    wearingItems: avatarAndWearing.wearingItems,
    equippedBackground: backgrounds.equippedBackground,
    ownedBackgrounds: backgrounds.ownedBackgrounds,
    collectibles,
    favorites,
    creations,
    groups,
  };

  setCached(cacheKey, player);
  return { status: 200, player };
}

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

interface ExploreSortGameItem {
  universeId: number;
  rootPlaceId: number;
  name: string;
  playerCount?: number;
  totalUpVotes?: number;
  totalDownVotes?: number;
  genreL1?: string;
}

interface GameDetailApiItem {
  id: number;
  rootPlaceId: number;
  name: string;
  description?: string | null;
  creator?: { id?: number; name?: string; hasVerifiedBadge?: boolean };
  playing?: number;
  visits?: number;
  maxPlayers?: number;
  genre?: string;
  created?: string;
  updated?: string;
}

interface GameMultiThumbItem {
  universeId: number;
  thumbnails?: Array<{ state?: string; imageUrl?: string | null }>;
}

async function hydrateRobloxGamesBatch(
  cleanIds: number[],
  fallbackVotes?: Map<number, { up: number; down: number; playing?: number; name?: string; rootPlaceId?: number; genre?: string }>,
): Promise<LiveRobloxGame[]> {
  if (cleanIds.length === 0) return [];

  const [detailsRes, thumbsRes, iconsRes, votesRes] = await Promise.all([
    fetchRobloxJson<{ data?: GameDetailApiItem[] }>(
      `https://games.roblox.com/v1/games?universeIds=${cleanIds.join(',')}`,
    ),
    fetchRobloxJson<{ data?: GameMultiThumbItem[] }>(
      `https://thumbnails.roblox.com/v1/games/multiget/thumbnails?universeIds=${cleanIds.join(',')}&countPerUniverse=1&defaults=true&size=768x432&format=Png&isCircular=false`,
    ),
    fetchRobloxJson<{ data?: RobloxThumbnailItem[] }>(
      `https://thumbnails.roblox.com/v1/games/icons?universeIds=${cleanIds.join(',')}&size=256x256&format=Png&isCircular=false`,
    ),
    fetchRobloxJson<{ data?: Array<{ id: number; upVotes: number; downVotes: number }> }>(
      `https://games.roblox.com/v1/games/votes?universeIds=${cleanIds.join(',')}`,
    ),
  ]);

  const detailMap = new Map<number, GameDetailApiItem>();
  if (detailsRes.ok && Array.isArray(detailsRes.data?.data)) {
    for (const item of detailsRes.data.data) {
      detailMap.set(item.id, item);
    }
  }

  const thumbMap = new Map<number, string>();
  if (thumbsRes.ok && Array.isArray(thumbsRes.data?.data)) {
    for (const entry of thumbsRes.data.data) {
      const url = entry.thumbnails?.find((t) => t.imageUrl && t.state === 'Completed')?.imageUrl
        ?? entry.thumbnails?.[0]?.imageUrl
        ?? null;
      if (url) thumbMap.set(entry.universeId, url);
    }
  }

  const iconMap = new Map<number, string>();
  if (iconsRes.ok && Array.isArray(iconsRes.data?.data)) {
    for (const entry of iconsRes.data.data) {
      if (entry.targetId && entry.imageUrl && entry.state === 'Completed') {
        iconMap.set(entry.targetId, entry.imageUrl);
      }
    }
  }

  const voteMap = new Map<number, { up: number; down: number }>();
  if (votesRes.ok && Array.isArray(votesRes.data?.data)) {
    for (const v of votesRes.data.data) {
      voteMap.set(v.id, { up: v.upVotes ?? 0, down: v.downVotes ?? 0 });
    }
  }

  const results: LiveRobloxGame[] = [];
  for (const uid of cleanIds) {
    const detail = detailMap.get(uid);
    const fb = fallbackVotes?.get(uid);
    const votes = voteMap.get(uid) ?? (fb ? { up: fb.up, down: fb.down } : { up: 90, down: 10 });
    const total = votes.up + votes.down;
    const rating = total > 0 ? Math.round((votes.up / total) * 100) : 88;
    const name = detail?.name || fb?.name;
    if (!name) continue;

    const item: LiveRobloxGame = {
      universeId: uid,
      rootPlaceId: detail?.rootPlaceId || fb?.rootPlaceId || 0,
      name,
      description: detail?.description || '',
      creatorName: detail?.creator?.name || 'Roblox Creator',
      creatorId: detail?.creator?.id || 0,
      creatorVerified: Boolean(detail?.creator?.hasVerifiedBadge),
      playing: typeof detail?.playing === 'number' ? detail.playing : (fb?.playing ?? 0),
      visits: typeof detail?.visits === 'number' ? detail.visits : 0,
      maxPlayers: typeof detail?.maxPlayers === 'number' ? detail.maxPlayers : 20,
      rating,
      genre: detail?.genre || fb?.genre || 'All Genres',
      thumbnailUrl: thumbMap.get(uid) ?? null,
      iconUrl: iconMap.get(uid) ?? null,
    };
    if (detail?.created) item.created = detail.created;
    if (detail?.updated) item.updated = detail.updated;
    results.push(item);
  }
  return results;
}

async function hydrateRobloxGames(
  universeIds: number[],
  fallbackVotes?: Map<number, { up: number; down: number; playing?: number; name?: string; rootPlaceId?: number; genre?: string }>,
): Promise<LiveRobloxGame[]> {
  const cleanIds = Array.from(new Set(universeIds.filter((id) => Number.isInteger(id) && id > 0))).slice(0, 200);
  if (cleanIds.length === 0) return [];

  const chunks: number[][] = [];
  for (let i = 0; i < cleanIds.length; i += 50) {
    chunks.push(cleanIds.slice(i, i + 50));
  }

  const batchResults = await Promise.all(
    chunks.map((chunk) => hydrateRobloxGamesBatch(chunk, fallbackVotes)),
  );
  return batchResults.flat();
}

interface ExploreSortEntry {
  sortId?: string;
  sortDisplayName?: string;
  games?: ExploreSortGameItem[];
}

interface ExploreHomeCatalog {
  recommended: LiveRobloxGame[];
  topPlaying: LiveRobloxGame[];
  trending: LiveRobloxGame[];
  upAndComing: LiveRobloxGame[];
  topRated: LiveRobloxGame[];
  mostPopular: LiveRobloxGame[];
  allExperiences: LiveRobloxGame[];
}

const CLASSIC_UNIVERSE_IDS = [
  1686885941, // Brookhaven RP
  994732206,  // Blox Fruits
  383310974,  // Adopt Me!
  66654135,   // Murder Mystery 2
  2440500124, // DOORS
  703124385,  // Tower of Hell
  245662005,  // Jailbreak
  2619619496, // BedWars
  111958650,  // Arsenal
  65241,      // Natural Disaster Survival
  754175984,  // Welcome to Bloxburg
  47545,      // Work at a Pizza Place
  198116126,  // Bee Swarm Simulator
  5750914919, // Fisch
  5569032992, // Dress To Impress
  3317771874, // Pet Simulator 99
  4777817887, // Blade Ball
  3647333358, // Evade
  6035872082, // RIVALS
  7018190066, // Dead Rails
  7436755782, // Grow a Garden
];

async function loadExploreCatalog(): Promise<ExploreHomeCatalog> {
  const cacheKey = 'roblox_games_home_v3';
  const cached = getCached<ExploreHomeCatalog>(cacheKey);
  if (cached) return cached;

  const sessionId = crypto.randomUUID();
  const page1Res = await fetchRobloxJson<{
    sorts?: ExploreSortEntry[];
    nextSortsPageToken?: string;
  }>(
    `https://apis.roblox.com/explore-api/v1/get-sorts?sessionId=${sessionId}&device=all&country=all`,
  );

  let allSorts: ExploreSortEntry[] = Array.isArray(page1Res.data?.sorts) ? page1Res.data.sorts : [];
  if (page1Res.data?.nextSortsPageToken) {
    const page2Res = await fetchRobloxJson<{ sorts?: ExploreSortEntry[] }>(
      `https://apis.roblox.com/explore-api/v1/get-sorts?sessionId=${sessionId}&device=all&country=all&sortsPageToken=${encodeURIComponent(page1Res.data.nextSortsPageToken)}`,
    );
    if (Array.isArray(page2Res.data?.sorts)) {
      allSorts = [...allSorts, ...page2Res.data.sorts];
    }
  }

  const getSortGames = (sortId: string, limit: number) =>
    (allSorts.find((s) => s.sortId === sortId)?.games ?? []).slice(0, limit);

  const topItems = getSortGames('top-playing-now', 35);
  const trendItems = getSortGames('top-trending', 35);
  const upcomingItems = getSortGames('up-and-coming', 30);
  const friendsItems = getSortGames('fun-with-friends', 25);
  const ratedItems = getSortGames('top-rated', 30);
  const popularItems = getSortGames('most-popular', 30);
  const earningItems = getSortGames('top-earning', 20);
  const revisitedItems = getSortGames('top-revisited', 20);

  const fallbackMap = new Map<
    number,
    { up: number; down: number; playing?: number; name?: string; rootPlaceId?: number; genre?: string }
  >();

  const allRaw = [
    ...friendsItems,
    ...topItems,
    ...trendItems,
    ...upcomingItems,
    ...ratedItems,
    ...popularItems,
    ...earningItems,
    ...revisitedItems,
  ];
  for (const g of allRaw) {
    if (g?.universeId && !fallbackMap.has(g.universeId)) {
      fallbackMap.set(g.universeId, {
        up: g.totalUpVotes ?? 90,
        down: g.totalDownVotes ?? 10,
        playing: g.playerCount ?? 0,
        name: g.name,
        rootPlaceId: g.rootPlaceId,
        genre: g.genreL1,
      });
    }
  }

  const orderedIds = Array.from(
    new Set([...Array.from(fallbackMap.keys()), ...CLASSIC_UNIVERSE_IDS]),
  ).slice(0, 200);

  const hydrated = await hydrateRobloxGames(orderedIds, fallbackMap);
  const byId = new Map(hydrated.map((g) => [g.universeId, g]));

  const mapList = (items: ExploreSortGameItem[]) =>
    items
      .map((i) => byId.get(i.universeId))
      .filter((g): g is LiveRobloxGame => Boolean(g));

  const recommendedRaw = mapList(friendsItems.length > 0 ? friendsItems : topItems);
  const topPlaying = mapList(topItems);
  const trending = mapList(trendItems);
  const upAndComing = mapList(upcomingItems);
  const topRated = mapList(ratedItems);
  const mostPopular = mapList(popularItems);

  const recommended =
    recommendedRaw.length >= 12
      ? recommendedRaw
      : Array.from(new Map([...recommendedRaw, ...topPlaying, ...trending].map((g) => [g.universeId, g])).values()).slice(0, 18);

  const allExperiences = Array.from(byId.values()).sort((a, b) => b.playing - a.playing);

  const payload: ExploreHomeCatalog = {
    recommended,
    topPlaying,
    trending,
    upAndComing,
    topRated,
    mostPopular,
    allExperiences,
  };

  if (allExperiences.length > 0) {
    setCached(cacheKey, payload);
  }
  return payload;
}

export function createApiApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  // Server-verified Access & Owner Key Gate (all secrets stay on the server)
  type AccessRole = 'visitor' | 'owner';
  type KeyDurationTier = '1h' | '10h' | '24h' | '3d' | '7d' | 'lifetime';

  const KEY_DURATION_CONFIG: Record<KeyDurationTier, { ms: number | null; label: string; shortLabel: string }> = {
    '1h': { ms: 60 * 60 * 1000, label: '1 Hour', shortLabel: '1h' },
    '10h': { ms: 10 * 60 * 60 * 1000, label: '10 Hours', shortLabel: '10h' },
    '24h': { ms: 24 * 60 * 60 * 1000, label: '24 Hours', shortLabel: '24h' },
    '3d': { ms: 3 * 24 * 60 * 60 * 1000, label: '3 Days', shortLabel: '3d' },
    '7d': { ms: 7 * 24 * 60 * 60 * 1000, label: '7 Days', shortLabel: '7d' },
    lifetime: { ms: null, label: 'Lifetime', shortLabel: 'Lifetime' },
  };

  interface TimedKeyRecord {
    id: string;
    maskedKey: string;
    salt: string;
    hash: string;
    durationTier: KeyDurationTier;
    durationLabel: string;
    durationMs: number | null;
    note: string;
    createdAt: number;
    activatedAt: number | null;
    expiresAt: number | null;
    useCount: number;
    revoked: boolean;
  }

  const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
  const LIFETIME_SESSION_TTL_MS = 365 * 24 * 60 * 60 * 1000;
  const isServerless = Boolean(process.env.VERCEL);
  const ephemeralSessionSecret = crypto.randomBytes(32).toString('hex');
  const activeSessions = new Map<string, { exp: number; role: AccessRole; keyId?: string; isLifetime?: boolean }>();
  const revokedSessionIds = new Set<string>();
  const timedKeys = new Map<string, TimedKeyRecord>();
  let claimedKeyHash: { salt: string; hash: string } | null = null;
  let claimedOwnerKeyHash: { salt: string; hash: string } | null = null;
  const attemptBuckets = new Map<string, { count: number; resetAt: number }>();

  const KEY_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

  const getEnvAccessKey = () => (process.env.APP_ACCESS_KEY ?? '').trim();
  const getEnvOwnerKey = () => (process.env.APP_OWNER_KEY ?? '').trim();

  const getSessionSecret = (): string => {
    const explicit = process.env.SESSION_SECRET?.trim();
    if (explicit) return explicit;
    const owner = getEnvOwnerKey();
    const access = getEnvAccessKey();
    if (owner || access) {
      return crypto
        .createHash('sha256')
        .update(`roblox-sim-session-v1:${owner}:${access}`)
        .digest('hex');
    }
    return ephemeralSessionSecret;
  };

  const isKeyConfigured = () =>
    getEnvAccessKey().length > 0 || claimedKeyHash !== null || timedKeys.size > 0;
  const isOwnerKeyConfigured = () => getEnvOwnerKey().length > 0 || claimedOwnerKeyHash !== null;

  const generateFormattedTimedKey = (): string => {
    const bytes = crypto.randomBytes(16);
    const chars = Array.from(bytes, (b) => KEY_ALPHABET[b % KEY_ALPHABET.length]).join('');
    return `KEY-${chars.slice(0, 4)}-${chars.slice(4, 8)}-${chars.slice(8, 12)}-${chars.slice(12, 16)}`;
  };

  const hashTimedKey = (normalizedKey: string, salt: string): string => {
    return crypto.createHash('sha256').update(`${salt}:${normalizedKey}`).digest('hex');
  };

  const sanitizeTimedKey = (record: TimedKeyRecord) => {
    const now = Date.now();
    const status: 'revoked' | 'expired' | 'active' | 'unused' = record.revoked
      ? 'revoked'
      : record.expiresAt !== null && now >= record.expiresAt
        ? 'expired'
        : record.activatedAt !== null
          ? 'active'
          : 'unused';
    return {
      id: record.id,
      maskedKey: record.maskedKey,
      durationTier: record.durationTier,
      durationLabel: record.durationLabel,
      shortLabel: KEY_DURATION_CONFIG[record.durationTier].shortLabel,
      note: record.note,
      createdAt: record.createdAt,
      activatedAt: record.activatedAt,
      expiresAt: record.expiresAt,
      useCount: record.useCount,
      revoked: record.revoked,
      status,
    };
  };

  const findTimedKeyMatch = (submitted: string): TimedKeyRecord | null => {
    const normalized = submitted.trim().toUpperCase();
    if (!normalized.startsWith('KEY-') || normalized.length > 64) return null;
    for (const record of timedKeys.values()) {
      const candidate = Buffer.from(hashTimedKey(normalized, record.salt), 'hex');
      const stored = Buffer.from(record.hash, 'hex');
      if (candidate.length === stored.length && crypto.timingSafeEqual(candidate, stored)) {
        return record;
      }
    }
    return null;
  };

  const revokeSessionsForKey = (keyId: string): number => {
    let count = 0;
    for (const [sid, session] of activeSessions) {
      if (session.keyId === keyId) {
        activeSessions.delete(sid);
        revokedSessionIds.add(sid);
        count += 1;
      }
    }
    return count;
  };

  const isRateLimited = (ip: string): boolean => {
    const now = Date.now();
    if (attemptBuckets.size > 2000) {
      for (const [k, v] of attemptBuckets) {
        if (now > v.resetAt) attemptBuckets.delete(k);
      }
      if (attemptBuckets.size > 2000) {
        const oldest = attemptBuckets.keys().next().value;
        if (oldest) attemptBuckets.delete(oldest);
      }
    }
    const bucket = attemptBuckets.get(ip);
    if (!bucket || now > bucket.resetAt) {
      attemptBuckets.set(ip, { count: 1, resetAt: now + 60_000 });
      return false;
    }
    bucket.count += 1;
    return bucket.count > 12;
  };

  const hashAccessKey = (key: string): { salt: string; hash: string } => {
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(key, salt, 64).toString('hex');
    return { salt, hash };
  };

  const safeEqualStrings = (a: string, b: string): boolean => {
    const digestA = crypto.createHash('sha256').update(a).digest();
    const digestB = crypto.createHash('sha256').update(b).digest();
    return crypto.timingSafeEqual(digestA, digestB);
  };

  const verifyHash = (submitted: string, storedHash: { salt: string; hash: string }): boolean => {
    const derived = crypto.scryptSync(submitted, storedHash.salt, 64);
    const stored = Buffer.from(storedHash.hash, 'hex');
    return derived.length === stored.length && crypto.timingSafeEqual(derived, stored);
  };

  const verifySubmittedKey = (submitted: string): boolean => {
    const envKey = getEnvAccessKey();
    if (envKey.length > 0) {
      return safeEqualStrings(submitted, envKey);
    }
    if (!claimedKeyHash) return false;
    return verifyHash(submitted, claimedKeyHash);
  };

  const verifySubmittedOwnerKey = (submitted: string): boolean => {
    const envOwnerKey = getEnvOwnerKey();
    if (envOwnerKey.length > 0) {
      return safeEqualStrings(submitted, envOwnerKey);
    }
    if (!claimedOwnerKeyHash) return false;
    return verifyHash(submitted, claimedOwnerKeyHash);
  };

  const issueAccessToken = (
    role: AccessRole,
    options?: { exp?: number; keyId?: string; isLifetime?: boolean },
  ): string => {
    const sid = crypto.randomBytes(24).toString('base64url');
    const exp = options?.exp ?? Date.now() + SESSION_TTL_MS;
    const payloadObj: {
      sid: string;
      role: AccessRole;
      exp: number;
      keyId?: string;
      isLifetime?: boolean;
    } = { sid, role, exp };
    if (options?.keyId) payloadObj.keyId = options.keyId;
    if (options?.isLifetime) payloadObj.isLifetime = true;
    const encodedPayload = Buffer.from(JSON.stringify(payloadObj), 'utf8').toString('base64url');
    const sig = crypto
      .createHmac('sha256', getSessionSecret())
      .update(encodedPayload)
      .digest('base64url');
    activeSessions.set(sid, { exp, role, keyId: options?.keyId, isLifetime: options?.isLifetime });
    if (activeSessions.size > 500) {
      const oldest = activeSessions.keys().next().value;
      if (oldest) activeSessions.delete(oldest);
    }
    return `${encodedPayload}.${sig}`;
  };

  const validateBearerToken = (
    authHeader: string | undefined,
  ): { sid: string; role: AccessRole; exp: number | null } | null => {
    if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
    const token = authHeader.slice(7).trim();
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [encodedPayload, sig] = parts;
    if (!encodedPayload || !sig) return null;
    const expectedSig = crypto
      .createHmac('sha256', getSessionSecret())
      .update(encodedPayload)
      .digest('base64url');
    const sigBuf = Buffer.from(sig);
    const expSigBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expSigBuf.length || !crypto.timingSafeEqual(sigBuf, expSigBuf)) {
      return null;
    }
    let parsed: {
      sid?: string;
      role?: AccessRole;
      exp?: number;
      keyId?: string;
      isLifetime?: boolean;
    };
    try {
      parsed = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
    } catch {
      return null;
    }
    const { sid, role, exp, keyId, isLifetime } = parsed;
    if (
      typeof sid !== 'string' ||
      (role !== 'visitor' && role !== 'owner') ||
      typeof exp !== 'number' ||
      !Number.isFinite(exp)
    ) {
      return null;
    }
    const now = Date.now();
    if (now > exp || revokedSessionIds.has(sid)) {
      activeSessions.delete(sid);
      return null;
    }
    const session = activeSessions.get(sid);
    if (!isServerless && (!session || now > session.exp)) {
      activeSessions.delete(sid);
      return null;
    }
    const effectiveKeyId = session?.keyId ?? keyId;
    if (effectiveKeyId) {
      const record = timedKeys.get(effectiveKeyId);
      if (record) {
        if (record.revoked || (record.expiresAt !== null && now >= record.expiresAt)) {
          activeSessions.delete(sid);
          return null;
        }
        return { sid, role: session?.role ?? role, exp: record.expiresAt };
      }
      if (!isServerless) {
        activeSessions.delete(sid);
        return null;
      }
    }
    return {
      sid,
      role: session?.role ?? role,
      exp: (session?.isLifetime ?? isLifetime) ? null : (session?.exp ?? exp),
    };
  };

  const requireAccessKey = (req: Request, res: Response, next: () => void) => {
    const session = validateBearerToken(req.headers.authorization);
    if (!session) {
      res.status(401).json({ error: 'Access key required or expired.' });
      return;
    }
    next();
  };

  const requireOwnerKey = (req: Request, res: Response, next: () => void) => {
    const session = validateBearerToken(req.headers.authorization);
    if (!session) {
      res.status(401).json({ error: 'Owner key required.' });
      return;
    }
    if (session.role !== 'owner') {
      res.status(403).json({ error: 'Owner access required for this action.' });
      return;
    }
    next();
  };

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.get('/api/access/status', (req: Request, res: Response) => {
    const configured = isKeyConfigured();
    const ownerConfigured = isOwnerKeyConfigured();
    const session = validateBearerToken(req.headers.authorization);
    res.json({
      configured,
      ownerConfigured,
      source: getEnvAccessKey().length > 0 ? 'env' : claimedKeyHash ? 'setup' : 'none',
      ownerSource: getEnvOwnerKey().length > 0 ? 'env' : claimedOwnerKeyHash ? 'setup' : 'none',
      unlocked: Boolean(session),
      role: session?.role ?? null,
      expiresAt: session?.exp ?? null,
    });
  });

  app.post('/api/access/setup', (req: Request, res: Response) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (isRateLimited(clientIp)) {
      res.status(429).json({ error: 'Too many attempts. Please wait a minute and try again.' });
      return;
    }
    if (isKeyConfigured() || isOwnerKeyConfigured()) {
      res.status(409).json({ error: 'Access keys are already configured.' });
      return;
    }
    const rawKey = typeof req.body?.key === 'string' ? req.body.key.trim() : '';
    const rawOwnerKey = typeof req.body?.ownerKey === 'string' ? req.body.ownerKey.trim() : '';
    if (rawKey.length < 4 || rawKey.length > 128) {
      res.status(400).json({ error: 'Visitor access key must be between 4 and 128 characters.' });
      return;
    }
    if (rawOwnerKey.length < 4 || rawOwnerKey.length > 128) {
      res.status(400).json({ error: 'Owner key must be between 4 and 128 characters.' });
      return;
    }
    if (safeEqualStrings(rawKey, rawOwnerKey)) {
      res.status(400).json({ error: 'Owner key must be different from the visitor access key.' });
      return;
    }
    claimedKeyHash = hashAccessKey(rawKey);
    claimedOwnerKeyHash = hashAccessKey(rawOwnerKey);
    const token = issueAccessToken('owner');
    res.json({ ok: true, token, role: 'owner' as const });
  });

  app.post('/api/access/verify', (req: Request, res: Response) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (isRateLimited(clientIp)) {
      res.status(429).json({ error: 'Too many attempts. Please wait a minute and try again.' });
      return;
    }
    if (!isKeyConfigured()) {
      res.status(409).json({ error: 'No access key is configured yet. Create one first.' });
      return;
    }
    const rawKey = typeof req.body?.key === 'string' ? req.body.key.trim() : '';
    if (rawKey.length < 1 || rawKey.length > 128) {
      res.status(400).json({ error: 'Please enter your access key.' });
      return;
    }

    // 1. Check timed license keys first (1h, 10h, 24h, 3d, 7d)
    const timedMatch = findTimedKeyMatch(rawKey);
    if (timedMatch) {
      const now = Date.now();
      if (timedMatch.revoked) {
        res.status(401).json({ error: 'This key has been revoked.' });
        return;
      }
      if (timedMatch.expiresAt !== null && now >= timedMatch.expiresAt) {
        res.status(401).json({ error: 'This key has expired.' });
        return;
      }
      if (timedMatch.activatedAt === null) {
        timedMatch.activatedAt = now;
        timedMatch.expiresAt =
          timedMatch.durationMs !== null ? now + timedMatch.durationMs : null;
      }
      timedMatch.useCount += 1;
      const isLifetime = timedMatch.expiresAt === null;
      const exp = isLifetime ? Date.now() + LIFETIME_SESSION_TTL_MS : timedMatch.expiresAt ?? undefined;
      const token = issueAccessToken('visitor', { exp, keyId: timedMatch.id, isLifetime });
      res.json({
        ok: true,
        token,
        role: 'visitor' as const,
        expiresAt: timedMatch.expiresAt,
        keyLabel: timedMatch.durationLabel,
      });
      return;
    }

    // 2. Fallback to master visitor access key
    if (!verifySubmittedKey(rawKey)) {
      res.status(401).json({ error: 'Invalid access key. Try again.' });
      return;
    }
    const token = issueAccessToken('visitor');
    res.json({ ok: true, token, role: 'visitor' as const });
  });

  app.post('/api/access/verify-owner', (req: Request, res: Response) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (isRateLimited(clientIp)) {
      res.status(429).json({ error: 'Too many attempts. Please wait a minute and try again.' });
      return;
    }
    if (!isOwnerKeyConfigured()) {
      res.status(409).json({
        error: 'No owner key is configured yet. Set APP_OWNER_KEY in your server Secrets.',
      });
      return;
    }
    const rawKey = typeof req.body?.key === 'string' ? req.body.key.trim() : '';
    if (rawKey.length < 1 || rawKey.length > 128) {
      res.status(400).json({ error: 'Please enter your owner key.' });
      return;
    }
    if (!verifySubmittedOwnerKey(rawKey)) {
      res.status(401).json({ error: 'Invalid owner key. Try again.' });
      return;
    }
    const token = issueAccessToken('owner');
    res.json({ ok: true, token, role: 'owner' as const });
  });

  app.get('/api/access/owner/info', requireOwnerKey, (_req: Request, res: Response) => {
    let visitorSessions = 0;
    let ownerSessions = 0;
    const now = Date.now();
    for (const [sid, session] of activeSessions) {
      if (now > session.exp) {
        activeSessions.delete(sid);
        continue;
      }
      if (session.role === 'owner') ownerSessions += 1;
      else visitorSessions += 1;
    }
    res.json({
      accessSource: getEnvAccessKey().length > 0 ? 'env' : claimedKeyHash ? 'setup' : 'none',
      ownerSource: getEnvOwnerKey().length > 0 ? 'env' : claimedOwnerKeyHash ? 'setup' : 'none',
      visitorSessions,
      ownerSessions,
    });
  });

  app.get('/api/access/owner/keys', requireOwnerKey, (_req: Request, res: Response) => {
    const keys = Array.from(timedKeys.values())
      .sort((a, b) => b.createdAt - a.createdAt)
      .map(sanitizeTimedKey);
    res.json({ keys });
  });

  app.post('/api/access/owner/keys', requireOwnerKey, (req: Request, res: Response) => {
    const rawDuration = typeof req.body?.duration === 'string' ? req.body.duration.trim() : '';
    if (!(rawDuration in KEY_DURATION_CONFIG)) {
      res.status(400).json({ error: 'Choose a valid duration: 1h, 10h, 24h, 3d, 7d, or lifetime.' });
      return;
    }
    const durationTier = rawDuration as KeyDurationTier;
    const config = KEY_DURATION_CONFIG[durationTier];
    const note =
      typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 40) : '';

    // Evict oldest expired/revoked entry if cap is reached
    if (timedKeys.size >= 200) {
      const now = Date.now();
      let evictedId: string | null = null;
      for (const [id, rec] of timedKeys) {
        if (rec.revoked || (rec.expiresAt !== null && now >= rec.expiresAt)) {
          evictedId = id;
          break;
        }
      }
      if (!evictedId) {
        res.status(400).json({ error: 'Maximum of 200 active keys reached. Delete an unused key first.' });
        return;
      }
      timedKeys.delete(evictedId);
    }

    const plaintextKey = generateFormattedTimedKey();
    const id = crypto.randomBytes(8).toString('hex');
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashTimedKey(plaintextKey, salt);
    const parts = plaintextKey.split('-');
    const maskedKey = `${parts[0]}-${parts[1]}-••••-••••-••••`;

    const record: TimedKeyRecord = {
      id,
      maskedKey,
      salt,
      hash,
      durationTier,
      durationLabel: config.label,
      durationMs: config.ms,
      note,
      createdAt: Date.now(),
      activatedAt: null,
      expiresAt: null,
      useCount: 0,
      revoked: false,
    };
    timedKeys.set(id, record);

    // Return plaintext key only once at creation so the owner can copy it
    res.status(201).json({
      ok: true,
      key: plaintextKey,
      record: sanitizeTimedKey(record),
    });
  });

  app.post('/api/access/owner/keys/:id/revoke', requireOwnerKey, (req: Request, res: Response) => {
    const id = typeof req.params.id === 'string' ? req.params.id.trim() : '';
    const record = timedKeys.get(id);
    if (!record) {
      res.status(404).json({ error: 'Key not found.' });
      return;
    }
    record.revoked = true;
    const revokedSessions = revokeSessionsForKey(id);
    res.json({ ok: true, revokedSessions, record: sanitizeTimedKey(record) });
  });

  app.delete('/api/access/owner/keys/:id', requireOwnerKey, (req: Request, res: Response) => {
    const id = typeof req.params.id === 'string' ? req.params.id.trim() : '';
    if (!timedKeys.has(id)) {
      res.status(404).json({ error: 'Key not found.' });
      return;
    }
    timedKeys.delete(id);
    const revokedSessions = revokeSessionsForKey(id);
    res.json({ ok: true, revokedSessions });
  });

  app.post('/api/access/owner/update-access-key', requireOwnerKey, (req: Request, res: Response) => {
    if (getEnvAccessKey().length > 0) {
      res.status(409).json({
        error: 'APP_ACCESS_KEY is controlled by server Secrets. Update it there to change the visitor key.',
      });
      return;
    }
    const rawKey = typeof req.body?.key === 'string' ? req.body.key.trim() : '';
    if (rawKey.length < 4 || rawKey.length > 128) {
      res.status(400).json({ error: 'New visitor access key must be between 4 and 128 characters.' });
      return;
    }
    if (verifySubmittedOwnerKey(rawKey)) {
      res.status(400).json({ error: 'Visitor access key must be different from the owner key.' });
      return;
    }
    claimedKeyHash = hashAccessKey(rawKey);
    const revokeVisitors = Boolean(req.body?.revokeVisitors);
    let revokedCount = 0;
    if (revokeVisitors) {
      for (const [sid, session] of activeSessions) {
        if (session.role === 'visitor' && !session.keyId) {
          activeSessions.delete(sid);
          revokedSessionIds.add(sid);
          revokedCount += 1;
        }
      }
    }
    res.json({ ok: true, revokedCount });
  });

  app.post('/api/access/owner/revoke-visitors', requireOwnerKey, (_req: Request, res: Response) => {
    let revokedCount = 0;
    for (const [sid, session] of activeSessions) {
      if (session.role === 'visitor') {
        activeSessions.delete(sid);
        revokedSessionIds.add(sid);
        revokedCount += 1;
      }
    }
    res.json({ ok: true, revokedCount });
  });

  app.post('/api/access/logout', (req: Request, res: Response) => {
    const session = validateBearerToken(req.headers.authorization);
    if (session) {
      activeSessions.delete(session.sid);
      revokedSessionIds.add(session.sid);
      if (revokedSessionIds.size > 2000) {
        const oldest = revokedSessionIds.values().next().value;
        if (oldest) revokedSessionIds.delete(oldest);
      }
    }
    res.json({ ok: true });
  });

  // Protect all live Roblox API proxy routes behind the verified access/owner session
  app.use('/api/roblox', requireAccessKey);

  // Live Roblox Homescreen Sorts & Full Explore Catalog (up to 200 experiences)
  app.get('/api/roblox/games/home', async (_req: Request, res: Response) => {
    const payload = await loadExploreCatalog();
    res.json(payload);
  });

  // Live Roblox Game Search (aggregates all omni-search Game groups + catalog matches)
  app.get('/api/roblox/games/search', async (req: Request, res: Response) => {
    const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (rawQuery.length < 2 || rawQuery.length > 50) {
      res.status(400).json({ error: 'Enter 2 to 50 characters to search games.', games: [] });
      return;
    }

    const cacheKey = `roblox_game_search_v2:${rawQuery.toLowerCase()}`;
    const cached = getCached<LiveRobloxGame[]>(cacheKey);
    if (cached) {
      res.json({ games: cached });
      return;
    }

    const [searchRes, catalog] = await Promise.all([
      fetchRobloxJson<{
        searchResults?: Array<{
          contentGroupType?: string;
          contents?: Array<{
            universeId: number;
            rootPlaceId: number;
            name: string;
            playerCount?: number;
            totalUpVotes?: number;
            totalDownVotes?: number;
          }>;
        }>;
      }>(
        `https://apis.roblox.com/search-api/omni-search?searchQuery=${encodeURIComponent(rawQuery)}&sessionId=${crypto.randomUUID()}`,
      ),
      loadExploreCatalog().catch(() => null),
    ]);

    const gameGroups = (searchRes.data?.searchResults ?? []).filter(
      (g) => g.contentGroupType === 'Game',
    );
    const items = gameGroups.flatMap((g) => g.contents ?? []).slice(0, 40);

    const fallbackMap = new Map<
      number,
      { up: number; down: number; playing?: number; name?: string; rootPlaceId?: number }
    >();
    for (const g of items) {
      if (g?.universeId && !fallbackMap.has(g.universeId)) {
        fallbackMap.set(g.universeId, {
          up: g.totalUpVotes ?? 90,
          down: g.totalDownVotes ?? 10,
          playing: g.playerCount ?? 0,
          name: g.name,
          rootPlaceId: g.rootPlaceId,
        });
      }
    }

    const liveGames = await hydrateRobloxGames(
      Array.from(fallbackMap.keys()),
      fallbackMap,
    );

    const qLower = rawQuery.toLowerCase();
    const aliasTerms = new Set([qLower, ...qLower.split(/\s+/).filter((w) => w.length >= 2)]);
    if (qLower === 'life') {
      aliasTerms.add('roleplay');
      aliasTerms.add('rp');
      aliasTerms.add('brookhaven');
      aliasTerms.add('berry');
    } else if (qLower === 'escape room') {
      aliasTerms.add('escape');
    } else if (qLower === 'sandbox') {
      aliasTerms.add('build');
      aliasTerms.add('craft');
    }

    const catalogMatches = (catalog?.allExperiences ?? []).filter((g) => {
      const hay = `${g.name} ${g.genre} ${g.creatorName} ${g.description}`.toLowerCase();
      if (hay.includes(qLower)) return true;
      for (const term of aliasTerms) {
        if (hay.includes(term)) return true;
      }
      return false;
    });

    const mergedMap = new Map<number, LiveRobloxGame>();
    for (const g of liveGames) mergedMap.set(g.universeId, g);
    for (const g of catalogMatches) {
      if (!mergedMap.has(g.universeId)) mergedMap.set(g.universeId, g);
    }

    const games = Array.from(mergedMap.values()).slice(0, 48);
    if (games.length > 0) {
      setCached(cacheKey, games);
    }
    res.json({ games });
  });

  // Live Roblox Single Game Details + Multi-Thumbnail Gallery
  app.get('/api/roblox/games/:universeId', async (req: Request, res: Response) => {
    const rawId = typeof req.params.universeId === 'string' ? req.params.universeId.trim() : '';
    if (!/^\d{1,14}$/.test(rawId)) {
      res.status(400).json({ error: 'Invalid universe ID.' });
      return;
    }
    const universeId = Number(rawId);
    const cacheKey = `roblox_game_detail:${universeId}`;
    const cached = getCached<LiveRobloxGame>(cacheKey);
    if (cached) {
      res.json({ game: cached });
      return;
    }

    const [games, galleryRes] = await Promise.all([
      hydrateRobloxGames([universeId]),
      fetchRobloxJson<{ data?: GameMultiThumbItem[] }>(
        `https://thumbnails.roblox.com/v1/games/multiget/thumbnails?universeIds=${universeId}&countPerUniverse=4&defaults=true&size=768x432&format=Png&isCircular=false`,
      ),
    ]);

    const game = games[0];
    if (!game) {
      res.status(404).json({ error: 'Roblox experience not found.' });
      return;
    }

    const gallery = (galleryRes.data?.data?.[0]?.thumbnails ?? [])
      .map((t) => t.imageUrl)
      .filter((u): u is string => Boolean(u));
    game.galleryUrls = gallery.length > 0 ? gallery : game.thumbnailUrl ? [game.thumbnailUrl] : [];

    setCached(cacheKey, game);
    res.json({ game });
  });

  // Curated public Roblox creators to populate initial directory from live Roblox API
  app.get('/api/roblox/featured', async (_req: Request, res: Response) => {
    const cacheKey = 'featured_players_v1';
    const cached = getCached<PublicRobloxPlayer[]>(cacheKey);
    if (cached) {
      res.json({ players: cached, source: 'live-roblox-api' });
      return;
    }

    const featuredUsernames = [
      'Roblox',
      'builderman',
      'Shedletsky',
      'stickmasterluke',
      'asimo3089',
      'Merely',
      'Coems',
      'KreekCraft',
    ];

    const exactRes = await fetchRobloxJson<{ data?: Array<{ requestedUsername: string; id: number; name: string; displayName: string; hasVerifiedBadge?: boolean }> }>(
      'https://users.roblox.com/v1/usernames/users',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usernames: featuredUsernames, excludeBannedUsers: true }),
      },
    );

    const rawUsers = exactRes.ok && Array.isArray(exactRes.data?.data) ? exactRes.data.data : [];
    const headshots = await fetchHeadshots(rawUsers.map((u) => u.id));

    const players: PublicRobloxPlayer[] = rawUsers.map((u) => ({
      id: u.id,
      name: u.name,
      displayName: u.displayName || u.name,
      hasVerifiedBadge: Boolean(u.hasVerifiedBadge),
      avatarHeadshotUrl: headshots.get(u.id) ?? null,
    }));

    if (players.length > 0) {
      setCached(cacheKey, players);
    }

    res.json({ players, source: 'live-roblox-api' });
  });

  // Resolve real headshots for starter friends carousel
  app.get('/api/roblox/starter-friends', async (_req: Request, res: Response) => {
    const cacheKey = 'starter_friends_v1';
    const cached = getCached<Record<string, { id: number; name: string; displayName: string; avatarHeadshotUrl: string | null }>>(cacheKey);
    if (cached) {
      res.json({ users: cached });
      return;
    }

    const usernames = ['Suspend', 'NUR', 'GothamMaster', 'xxjonarxx', 'PapaAbhinav', '12kxayah', 'Roblox', 'builderman'];
    const exactRes = await fetchRobloxJson<{
      data?: Array<{ requestedUsername: string; id: number; name: string; displayName: string }>;
    }>('https://users.roblox.com/v1/usernames/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ usernames, excludeBannedUsers: false }),
    });

    const rawUsers = exactRes.ok && Array.isArray(exactRes.data?.data) ? exactRes.data.data : [];
    const headshots = await fetchHeadshots(rawUsers.map((u) => u.id));
    const usersMap: Record<string, { id: number; name: string; displayName: string; avatarHeadshotUrl: string | null }> = {};
    for (const u of rawUsers) {
      usersMap[u.name.toLowerCase()] = {
        id: u.id,
        name: u.name,
        displayName: u.displayName || u.name,
        avatarHeadshotUrl: headshots.get(u.id) ?? null,
      };
    }

    if (Object.keys(usersMap).length > 0) {
      setCached(cacheKey, usersMap);
    }
    res.json({ users: usersMap });
  });

  // Live public Roblox player search
  app.get('/api/roblox/search', async (req: Request, res: Response) => {
    const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (rawQuery.length < 2 || rawQuery.length > 40) {
      res.status(400).json({ error: 'Search query must be between 2 and 40 characters.', players: [] });
      return;
    }

    const safeQuery = rawQuery.replace(/[^a-zA-Z0-9_.\s-]/g, '').trim();
    if (safeQuery.length < 2) {
      res.status(400).json({ error: 'Please enter valid username characters.', players: [] });
      return;
    }

    const cacheKey = `search:${safeQuery.toLowerCase()}`;
    const cached = getCached<{ players: PublicRobloxPlayer[]; rateLimited?: boolean }>(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    const merged = new Map<number, RobloxSearchItem>();
    let rateLimited = false;

    // 1. Exact username lookup (very reliable & fast)
    const exactPromise = fetchRobloxJson<{ data?: RobloxSearchItem[] }>(
      'https://users.roblox.com/v1/usernames/users',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usernames: [safeQuery], excludeBannedUsers: false }),
      },
    );

    // 2. Keyword search (if >= 3 chars, per Roblox API requirements)
    const keywordPromise =
      safeQuery.length >= 3
        ? fetchRobloxJson<{ data?: RobloxSearchItem[] }>(
            `https://users.roblox.com/v1/users/search?keyword=${encodeURIComponent(safeQuery)}&limit=10`,
          )
        : Promise.resolve({ ok: true, status: 200, data: { data: [] } });

    // 3. Numeric User ID lookup if user entered digits
    const numericIdPromise = /^\d{1,12}$/.test(safeQuery)
      ? fetchRobloxJson<RobloxSearchItem>(`https://users.roblox.com/v1/users/${safeQuery}`)
      : Promise.resolve({ ok: false, status: 404, data: null });

    const [exactRes, keywordRes, idRes] = await Promise.all([exactPromise, keywordPromise, numericIdPromise]);

    if (exactRes.ok && Array.isArray(exactRes.data?.data)) {
      for (const item of exactRes.data.data) {
        if (item?.id) merged.set(item.id, item);
      }
    }

    if (idRes.ok && idRes.data?.id) {
      merged.set(idRes.data.id, idRes.data);
    }

    if (keywordRes.status === 429) {
      rateLimited = true;
    } else if (keywordRes.ok && Array.isArray(keywordRes.data?.data)) {
      for (const item of keywordRes.data.data) {
        if (item?.id && !merged.has(item.id)) {
          merged.set(item.id, item);
        }
      }
    }

    const list = Array.from(merged.values()).slice(0, 12);
    const headshots = await fetchHeadshots(list.map((u) => u.id));

    const players: PublicRobloxPlayer[] = list.map((u) => ({
      id: u.id,
      name: u.name,
      displayName: u.displayName || u.name,
      hasVerifiedBadge: Boolean(u.hasVerifiedBadge),
      avatarHeadshotUrl: headshots.get(u.id) ?? null,
    }));

    const payload = { players, rateLimited: rateLimited && players.length === 0 };
    if (players.length > 0) {
      setCached(cacheKey, payload);
    }
    res.json(payload);
  });

  // Live public Roblox player profile details
  app.get('/api/roblox/user/:id', async (req: Request, res: Response) => {
    const rawId = typeof req.params.id === 'string' ? req.params.id.trim() : '';
    if (!/^\d{1,12}$/.test(rawId)) {
      res.status(400).json({ error: 'Invalid Roblox user ID.' });
      return;
    }

    const userId = Number(rawId);
    const { status, player } = await loadFullRobloxProfile(userId);
    if (!player) {
      res.status(status === 404 ? 404 : 502).json({
        error: status === 404 ? 'Roblox user not found.' : 'Could not load public Roblox profile right now.',
      });
      return;
    }

    res.json({ player });
  });

  // Lookup full public Roblox profile by exact username
  app.get('/api/roblox/by-username/:username', async (req: Request, res: Response) => {
    const rawName = typeof req.params.username === 'string' ? req.params.username.trim() : '';
    if (!/^[a-zA-Z0-9_]{2,30}$/.test(rawName)) {
      res.status(400).json({ error: 'Enter a valid Roblox username (letters, numbers, underscores).' });
      return;
    }

    const exactRes = await fetchRobloxJson<{ data?: Array<{ id: number }> }>(
      'https://users.roblox.com/v1/usernames/users',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usernames: [rawName], excludeBannedUsers: false }),
      },
    );

    const userId = exactRes.ok ? exactRes.data?.data?.[0]?.id : undefined;
    if (!userId) {
      res.status(404).json({ error: `No public Roblox user found named "${rawName}".` });
      return;
    }

    const { status, player } = await loadFullRobloxProfile(userId);
    if (!player) {
      res.status(status === 404 ? 404 : 502).json({
        error: 'Could not load public Roblox profile right now.',
      });
      return;
    }

    res.json({ player });
  });

  // Return clean JSON 404 for unknown API paths instead of falling through to index.html
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  // Global Express error handler (prevents HTML stack traces or hung requests in production)
  app.use(
    (
      err: unknown,
      _req: Request,
      res: Response,
      _next: (e?: unknown) => void,
    ) => {
      if (res.headersSent) return;
      const isBadJson =
        err instanceof SyntaxError && 'status' in err && (err as { status?: number }).status === 400;
      if (isBadJson) {
        res.status(400).json({ error: 'Invalid JSON request body.' });
        return;
      }
      res.status(500).json({ error: 'Internal server error. Please try again.' });
    },
  );

  return app;
}
