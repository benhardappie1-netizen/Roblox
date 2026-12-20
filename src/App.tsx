import { Suspense, lazy, useEffect, useState, useCallback, useMemo } from 'react';
import { FALLBACK_ROBLOX_GAMES } from './data/mockGames';
import { useSimulatorStore } from './hooks/useSimulatorStore';
import type { HomeSubTab, LiveRobloxGame, NavTab, PublicRobloxPlayer } from './types';
import { TopNav } from './components/TopNav';
import { Sidebar } from './components/Sidebar';
import { HomeView } from './components/HomeView';
import { ToastContainer } from './components/ToastContainer';
import { SearchOverlay } from './components/SearchOverlay';

const GameDetailsView = lazy(() =>
  import('./components/GameDetailsView').then((m) => ({ default: m.GameDetailsView })),
);
const RobuxTransferView = lazy(() =>
  import('./components/RobuxTransferView').then((m) => ({ default: m.RobuxTransferView })),
);
const LivePlayerSearchView = lazy(() =>
  import('./components/LivePlayerSearchView').then((m) => ({ default: m.LivePlayerSearchView })),
);
const FriendsView = lazy(() =>
  import('./components/FriendsView').then((m) => ({ default: m.FriendsView })),
);
const ProfileView = lazy(() =>
  import('./components/ProfileView').then((m) => ({ default: m.ProfileView })),
);
const SettingsView = lazy(() =>
  import('./components/SettingsView').then((m) => ({ default: m.SettingsView })),
);
const SignedOutScreen = lazy(() =>
  import('./components/SignedOutScreen').then((m) => ({ default: m.SignedOutScreen })),
);
import { apiFetch } from './lib/accessAuth';

interface HomeFeedPayload {
  recommended?: LiveRobloxGame[];
  topPlaying?: LiveRobloxGame[];
  trending?: LiveRobloxGame[];
  upAndComing?: LiveRobloxGame[];
  topRated?: LiveRobloxGame[];
  mostPopular?: LiveRobloxGame[];
  allExperiences?: LiveRobloxGame[];
}

export default function App() {
  const store = useSimulatorStore();

  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [homeSubTab, setHomeSubTab] = useState<HomeSubTab>('foryou');
  const [selectedGame, setSelectedGame] = useState<LiveRobloxGame | null>(null);

  const [drawerOpen, setDrawerOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<LiveRobloxGame[]>([]);
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [searchOverlayOpen, setSearchOverlayOpen] = useState(false);
  const [playerSearchInitialQuery, setPlayerSearchInitialQuery] = useState('');

  const [recommendedGames, setRecommendedGames] = useState<LiveRobloxGame[]>(FALLBACK_ROBLOX_GAMES);
  const [topPlayingGames, setTopPlayingGames] = useState<LiveRobloxGame[]>(FALLBACK_ROBLOX_GAMES);
  const [trendingGames, setTrendingGames] = useState<LiveRobloxGame[]>(FALLBACK_ROBLOX_GAMES);
  const [upAndComingGames, setUpAndComingGames] = useState<LiveRobloxGame[]>([]);
  const [topRatedGames, setTopRatedGames] = useState<LiveRobloxGame[]>([]);
  const [mostPopularGames, setMostPopularGames] = useState<LiveRobloxGame[]>([]);
  const [allExperiences, setAllExperiences] = useState<LiveRobloxGame[]>(FALLBACK_ROBLOX_GAMES);
  const [loadingHome, setLoadingHome] = useState(true);

  const [transferRecipient, setTransferRecipient] = useState<string | null>(null);
  const [linkedRobloxPlayer, setLinkedRobloxPlayer] = useState<PublicRobloxPlayer | null>(null);
  const [linkedLoading, setLinkedLoading] = useState(false);
  const [inspectPlayerId, setInspectPlayerId] = useState<number | null>(null);

  // Hydrate real Roblox headshots onto starter friends
  useEffect(() => {
    let cancelled = false;
    apiFetch('/api/roblox/starter-friends')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { users?: Record<string, { id: number; name: string; displayName: string; avatarHeadshotUrl: string | null }> } | null) => {
        if (!cancelled && data?.users) {
          store.hydrateStarterFriends(data.users);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load live Roblox homescreen games (Recommended, Top Playing, Trending, Up & Coming)
  useEffect(() => {
    let cancelled = false;
    setLoadingHome(true);
    apiFetch('/api/roblox/games/home')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: HomeFeedPayload | null) => {
        if (cancelled || !data) return;
        if (Array.isArray(data.recommended) && data.recommended.length > 0) {
          setRecommendedGames(data.recommended);
        }
        if (Array.isArray(data.topPlaying) && data.topPlaying.length > 0) {
          setTopPlayingGames(data.topPlaying);
        }
        if (Array.isArray(data.trending) && data.trending.length > 0) {
          setTrendingGames(data.trending);
        }
        if (Array.isArray(data.upAndComing)) {
          setUpAndComingGames(data.upAndComing);
        }
        if (Array.isArray(data.topRated)) {
          setTopRatedGames(data.topRated);
        }
        if (Array.isArray(data.mostPopular)) {
          setMostPopularGames(data.mostPopular);
        }
        if (Array.isArray(data.allExperiences) && data.allExperiences.length > 0) {
          setAllExperiences(data.allExperiences);
        }
      })
      .catch(() => {
        // Keep FALLBACK_ROBLOX_GAMES on network error
      })
      .finally(() => {
        if (!cancelled) setLoadingHome(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Debounced live Roblox game search
  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setSearchResults([]);
      setLoadingSearch(false);
      return;
    }

    let cancelled = false;
    setLoadingSearch(true);
    const timer = setTimeout(() => {
      apiFetch(`/api/roblox/games/search?q=${encodeURIComponent(q)}`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { games?: LiveRobloxGame[] } | null) => {
          if (!cancelled) {
            setSearchResults(Array.isArray(data?.games) ? data.games : []);
          }
        })
        .catch(() => {
          if (!cancelled) setSearchResults([]);
        })
        .finally(() => {
          if (!cancelled) setLoadingSearch(false);
        });
    }, 320);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery]);

  // Hydrate linked public Roblox profile if saved in localStorage
  useEffect(() => {
    const linkedId = store.profile.linkedRobloxId;
    if (!linkedId) {
      setLinkedRobloxPlayer(null);
      return;
    }
    if (linkedRobloxPlayer?.id === linkedId) return;

    let cancelled = false;
    setLinkedLoading(true);
    apiFetch(`/api/roblox/user/${linkedId}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { player?: PublicRobloxPlayer } | null) => {
        if (!cancelled && data?.player) {
          setLinkedRobloxPlayer(data.player);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLinkedLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [store.profile.linkedRobloxId, linkedRobloxPlayer?.id]);

  const allLoadedGames = useMemo(() => {
    const map = new Map<number, LiveRobloxGame>();
    for (const g of [
      ...allExperiences,
      ...recommendedGames,
      ...topPlayingGames,
      ...trendingGames,
      ...upAndComingGames,
      ...topRatedGames,
      ...mostPopularGames,
      ...searchResults,
      ...FALLBACK_ROBLOX_GAMES,
    ]) {
      map.set(g.universeId, g);
    }
    return map;
  }, [
    allExperiences,
    recommendedGames,
    topPlayingGames,
    trendingGames,
    upAndComingGames,
    topRatedGames,
    mostPopularGames,
    searchResults,
  ]);

  const recentGames = useMemo(() => {
    return store.recentGameIds
      .map((id) => allLoadedGames.get(Number(id)))
      .filter((g): g is LiveRobloxGame => Boolean(g));
  }, [store.recentGameIds, allLoadedGames]);

  const handleSyncRobloxUsername = useCallback(
    async (username: string): Promise<{ ok: boolean; error?: string }> => {
      try {
        const res = await apiFetch(`/api/roblox/by-username/${encodeURIComponent(username.trim())}`);
        const data = (await res.json()) as { player?: PublicRobloxPlayer; error?: string };
        if (!res.ok || !data.player) {
          return { ok: false, error: data.error ?? 'Roblox user not found.' };
        }
        setLinkedRobloxPlayer(data.player);
        store.updateProfile({
          linkedRobloxId: data.player.id,
          linkedManuallyCleared: false,
          bannerBgImageUrl: null,
          bannerBgColor: undefined,
        });
        store.pushToast({
          type: 'success',
          title: `Synced @${data.player.name}`,
          description: 'Public Roblox profile loaded into your Profile page.',
        });
        return { ok: true };
      } catch {
        return { ok: false, error: 'Network error while fetching public Roblox profile.' };
      }
    },
    [store],
  );

  const handleLinkRobloxPlayer = useCallback(
    (player: PublicRobloxPlayer) => {
      setLinkedRobloxPlayer(player);
      store.updateProfile({
        linkedRobloxId: player.id,
        linkedManuallyCleared: false,
        bannerBgImageUrl: null,
        bannerBgColor: undefined,
      });
      store.pushToast({
        type: 'success',
        title: `Linked @${player.name}`,
        description: 'Now displayed on your Profile page.',
      });
    },
    [store],
  );

  const handleUnlinkRobloxProfile = useCallback(() => {
    setLinkedRobloxPlayer(null);
    store.updateProfile({ linkedRobloxId: null, linkedManuallyCleared: true });
    store.pushToast({
      type: 'info',
      title: 'Switched to local simulator profile',
      description: 'You can reload any public Roblox profile anytime above.',
    });
  }, [store]);

  const handleNavigate = (tab: NavTab) => {
    setActiveTab(tab);
    setSelectedGame(null);
    if (tab === 'games') {
      setHomeSubTab('charts');
    } else if (tab === 'home') {
      setHomeSubTab('foryou');
    }
    if (tab !== 'robux') {
      setTransferRecipient(null);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleSidebar = () => {
    setDrawerOpen((prev) => !prev);
  };

  const handleSearchFromTopNav = (query: string) => {
    setSearchQuery(query);
    if (activeTab !== 'home' && activeTab !== 'games') {
      setActiveTab('home');
      setSelectedGame(null);
    }
  };

  const handleSelectGame = (game: LiveRobloxGame) => {
    setSelectedGame(game);
    store.trackRecentGame(String(game.universeId));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectGameById = useCallback(
    async (universeId: number) => {
      const existing = allLoadedGames.get(universeId);
      if (existing) {
        setActiveTab('home');
        setSelectedGame(existing);
        store.trackRecentGame(String(existing.universeId));
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      try {
        const res = await apiFetch(`/api/roblox/games/${universeId}`);
        if (res.ok) {
          const data = (await res.json()) as { game?: LiveRobloxGame };
          if (data.game) {
            setActiveTab('home');
            setSelectedGame(data.game);
            store.trackRecentGame(String(data.game.universeId));
            window.scrollTo({ top: 0, behavior: 'smooth' });
            return;
          }
        }
      } catch {
        // Fallback below
      }

      const fallback = FALLBACK_ROBLOX_GAMES[0];
      if (fallback) {
        setActiveTab('home');
        setSelectedGame(fallback);
        store.trackRecentGame(String(fallback.universeId));
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [allLoadedGames, store],
  );

  const handleShareGame = async (game: LiveRobloxGame) => {
    const url =
      game.rootPlaceId > 0
        ? `https://www.roblox.com/games/${game.rootPlaceId}`
        : game.name;
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(url);
      }
      store.pushToast({
        type: 'success',
        title: 'Experience link copied',
        description: `"${game.name}" copied to clipboard.`,
      });
    } catch {
      store.pushToast({
        type: 'info',
        title: game.name,
        description: 'Ready in My Roblox Simulator.',
      });
    }
  };

  const handleClaimSessionReward = useCallback(
    (game: LiveRobloxGame, reward: number) => {
      store.recordGameOutcome(String(game.universeId), game.name, 100, reward);
    },
    [store],
  );

  if (!store.profile.isLoggedIn) {
    return (
      <>
        <Suspense fallback={null}>
          <SignedOutScreen
            profile={store.profile}
            onLogin={store.loginAs}
            onToggleTheme={store.toggleTheme}
          />
        </Suspense>
        <ToastContainer toasts={store.toasts} onDismiss={store.dismissToast} />
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F2F4F5] dark:bg-[#121215] text-neutral-900 dark:text-neutral-100">
      <TopNav
        activeTab={activeTab}
        onNavigate={handleNavigate}
        onToggleSidebar={handleToggleSidebar}
        profile={store.profile}
        linkedRobloxPlayer={linkedRobloxPlayer}
        robuxBalance={store.robuxBalance}
        notifications={store.notifications}
        onMarkAllRead={store.markAllNotificationsRead}
        onClearNotifications={store.clearNotifications}
        searchQuery={searchQuery}
        onSearchSubmit={handleSearchFromTopNav}
        onOpenSearchOverlay={() => setSearchOverlayOpen(true)}
      />

      <div className="flex flex-1 min-h-0">
        <Sidebar
          activeTab={activeTab}
          onNavigate={handleNavigate}
          onOpenPlusTab={() => {
            setSelectedGame(null);
            setActiveTab('home');
            setHomeSubTab('plus');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          drawerOpen={drawerOpen}
          onCloseDrawer={() => setDrawerOpen(false)}
          profile={store.profile}
          linkedRobloxPlayer={linkedRobloxPlayer}
          robuxBalance={store.robuxBalance}
          friendsCount={store.friends.length}
          unreadCount={store.notifications.filter((n) => !n.read).length}
          onLogout={store.logout}
          onShowInfo={(title, description) =>
            store.pushToast({
              type: 'info',
              title,
              description,
            })
          }
        />

        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:px-8 lg:py-6">
          <Suspense
            fallback={
              <div className="py-12 flex items-center justify-center">
                <div className="h-8 w-8 rounded-full border-2 border-neutral-300 dark:border-neutral-700 border-t-blue-500 animate-spin" />
              </div>
            }
          >
          {selectedGame ? (
            <GameDetailsView
              game={selectedGame}
              isLiked={store.likedGameIds.includes(String(selectedGame.universeId))}
              isFavorite={store.favoriteGameIds.includes(String(selectedGame.universeId))}
              onBack={() => setSelectedGame(null)}
              onToggleLike={store.toggleLikeGame}
              onToggleFavorite={store.toggleFavoriteGame}
              onShare={handleShareGame}
              onClaimSessionReward={handleClaimSessionReward}
            />
          ) : (
            <>
              {(activeTab === 'home' || activeTab === 'games') && (
                <HomeView
                  subTab={activeTab === 'games' ? 'charts' : homeSubTab}
                  onChangeSubTab={(nextSub) => {
                    setHomeSubTab(nextSub);
                    if (nextSub === 'charts') {
                      setActiveTab('games');
                    } else {
                      setActiveTab('home');
                    }
                  }}
                  friends={store.friends}
                  recommended={recommendedGames}
                  topPlaying={topPlayingGames}
                  trending={trendingGames}
                  upAndComing={upAndComingGames}
                  topRated={topRatedGames}
                  mostPopular={mostPopularGames}
                  allExperiences={allExperiences}
                  recentGames={recentGames}
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  searchResults={searchResults}
                  loadingHome={loadingHome}
                  loadingSearch={loadingSearch}
                  onSelectGame={handleSelectGame}
                  onSelectGameById={handleSelectGameById}
                  onAddFriendsClick={() => handleNavigate('friends')}
                  onOpenSearchOverlay={() => setSearchOverlayOpen(true)}
                />
              )}

              {activeTab === 'robux' && (
                <RobuxTransferView
                  username={linkedRobloxPlayer?.name ?? store.profile.username}
                  displayName={linkedRobloxPlayer?.displayName ?? store.profile.displayName}
                  robuxBalance={store.robuxBalance}
                  friends={store.friends}
                  transactions={store.transactions}
                  canClaimDaily={store.canClaimDaily}
                  preselectedRecipient={transferRecipient}
                  plusPlan={store.profile.plusPlan}
                  featuredBonusGame={
                    allExperiences.find((g) => g.name.toLowerCase().includes('rivals')) ??
                    allExperiences[0] ??
                    topPlayingGames[0] ??
                    null
                  }
                  onClaimDaily={store.claimDailyBonus}
                  onBuyRobux={store.buySimulatedRobux}
                  onSendTransfer={store.sendSimulatedTransfer}
                  onOpenPlayerSearch={() => handleNavigate('players')}
                />
              )}

              {activeTab === 'players' && (
                <LivePlayerSearchView
                  currentUsername={linkedRobloxPlayer?.name ?? store.profile.username}
                  robuxBalance={store.robuxBalance}
                  friends={store.friends}
                  transactions={store.transactions}
                  linkedRobloxId={store.profile.linkedRobloxId}
                  initialPlayerId={inspectPlayerId}
                  onClearInitialPlayer={() => setInspectPlayerId(null)}
                  initialSearchQuery={playerSearchInitialQuery}
                  onClearInitialSearchQuery={() => setPlayerSearchInitialQuery('')}
                  onAddFriend={store.addRobloxPlayerAsFriend}
                  onLinkAsMyProfile={handleLinkRobloxPlayer}
                  onGiftPlayer={store.giftRobloxPlayer}
                  onSelectGame={handleSelectGame}
                />
              )}

              {activeTab === 'friends' && (
                <FriendsView
                  friends={store.friends}
                  onAddFriend={store.addFriend}
                  onRemoveFriend={store.removeFriend}
                  onSendRobuxToFriend={(friendUsername) => {
                    setTransferRecipient(friendUsername);
                    setActiveTab('robux');
                  }}
                  onJoinGame={(gameId) => {
                    const parsed = Number(gameId);
                    if (Number.isInteger(parsed) && parsed > 0) {
                      void handleSelectGameById(parsed);
                    }
                  }}
                  onOpenLiveSearch={() => handleNavigate('players')}
                  onViewProfile={(robloxId) => {
                    setInspectPlayerId(robloxId);
                    setActiveTab('players');
                    setSelectedGame(null);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                />
              )}

              {activeTab === 'profile' && (
                <ProfileView
                  profile={store.profile}
                  linkedRobloxPlayer={linkedRobloxPlayer}
                  linkedLoading={linkedLoading}
                  robuxBalance={store.robuxBalance}
                  friends={store.friends}
                  favoriteGameIds={store.favoriteGameIds}
                  allLoadedGames={Array.from(allLoadedGames.values())}
                  highScores={store.highScores}
                  transactions={store.transactions}
                  onUpdateProfile={store.updateProfile}
                  onSyncRobloxUsername={handleSyncRobloxUsername}
                  onUnlinkRobloxProfile={handleUnlinkRobloxProfile}
                  onNotifySaved={() =>
                    store.pushToast({
                      type: 'success',
                      title: 'Profile updated',
                      description: 'Your avatar and profile changes were saved locally.',
                    })
                  }
                  onOpenWallet={() => handleNavigate('robux')}
                  onSelectGame={handleSelectGame}
                  onOpenFriendsPage={() => handleNavigate('friends')}
                  onInspectPlayer={(robloxId) => {
                    setInspectPlayerId(robloxId);
                    setActiveTab('players');
                    setSelectedGame(null);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                />
              )}

              {activeTab === 'settings' && (
                <SettingsView
                  profile={store.profile}
                  onUpdateProfile={store.updateProfile}
                  onToggleTheme={store.toggleTheme}
                  onResetAll={store.resetAllSimulatorData}
                  onLogout={store.logout}
                  onNotifySaved={(msg) =>
                    store.pushToast({
                      type: 'success',
                      title: 'Settings saved',
                      description: msg,
                    })
                  }
                />
              )}
            </>
          )}
          </Suspense>
        </main>
      </div>

      <SearchOverlay
        open={searchOverlayOpen}
        query={searchQuery}
        onQueryChange={setSearchQuery}
        onClose={() => setSearchOverlayOpen(false)}
        trendingGames={trendingGames.length > 0 ? trendingGames : topPlayingGames}
        searchResults={searchResults}
        loadingSearch={loadingSearch}
        onSelectGame={(game) => {
          setSearchOverlayOpen(false);
          setSearchQuery('');
          handleSelectGame(game);
        }}
        onSearchPlayers={(q) => {
          setSearchOverlayOpen(false);
          setSearchQuery('');
          setSelectedGame(null);
          setPlayerSearchInitialQuery(q);
          setActiveTab('players');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      <ToastContainer toasts={store.toasts} onDismiss={store.dismissToast} />
    </div>
  );
}
