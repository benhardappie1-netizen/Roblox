import { useEffect, useState } from 'react';
import {
  Search,
  X,
  BadgeCheck,
  ShieldCheck,
  AlertCircle,
  Users,
} from 'lucide-react';
import type { Friend, LiveRobloxGame, PublicRobloxPlayer, Transaction } from '../types';
import { AvatarView } from './AvatarView';
import { RobuxIcon } from './RobuxIcon';
import { RealRobloxProfileView } from './RealRobloxProfileView';
import { apiFetch } from '../lib/accessAuth';

interface LivePlayerSearchViewProps {
  currentUsername: string;
  robuxBalance: number;
  friends: Friend[];
  transactions: Transaction[];
  linkedRobloxId?: number | null;
  initialPlayerId?: number | null;
  onClearInitialPlayer?: () => void;
  initialSearchQuery?: string;
  onClearInitialSearchQuery?: () => void;
  onAddFriend: (player: PublicRobloxPlayer) => void;
  onLinkAsMyProfile: (player: PublicRobloxPlayer) => void;
  onGiftPlayer: (
    player: PublicRobloxPlayer,
    amount: number,
    note: string,
  ) => { ok: boolean; error?: string };
  onSelectGame?: (game: LiveRobloxGame) => void;
}

const SAMPLE_USERNAMES = [
  'Roblox',
  'builderman',
  'Shedletsky',
  'stickmasterluke',
  'asimo3089',
];

export function LivePlayerSearchView({
  currentUsername,
  robuxBalance,
  friends,
  transactions,
  linkedRobloxId,
  initialPlayerId,
  onClearInitialPlayer,
  initialSearchQuery,
  onClearInitialSearchQuery,
  onAddFriend,
  onLinkAsMyProfile,
  onGiftPlayer,
  onSelectGame,
}: LivePlayerSearchViewProps) {
  const [query, setQuery] = useState('');
  const [players, setPlayers] = useState<PublicRobloxPlayer[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  // Full Roblox Profile view state
  const [selectedPlayer, setSelectedPlayer] = useState<PublicRobloxPlayer | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Gift modal state
  const [giftModalOpen, setGiftModalOpen] = useState(false);
  const [giftStep, setGiftStep] = useState<'form' | 'confirm'>('form');
  const [giftAmount, setGiftAmount] = useState('100');
  const [giftNote, setGiftNote] = useState('');
  const [giftError, setGiftError] = useState<string | null>(null);

  const giftHistory = transactions.filter((t) => t.type === 'gift_sent');

  const loadFeatured = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await apiFetch('/api/roblox/featured');
      const data = (await res.json()) as { players?: PublicRobloxPlayer[]; error?: string };
      setPlayers(Array.isArray(data.players) ? data.players : []);
      setHasSearched(false);
    } catch {
      setErrorMsg('Unable to reach public Roblox profile lookup right now.');
    } finally {
      setLoading(false);
    }
  };

  const runSearch = async (searchTerm: string) => {
    const trimmed = searchTerm.trim();
    if (trimmed.length === 0) {
      await loadFeatured();
      return;
    }
    if (trimmed.length < 2) return;

    setLoading(true);
    setErrorMsg(null);
    setHasSearched(true);

    try {
      const res = await apiFetch(`/api/roblox/search?q=${encodeURIComponent(trimmed)}`);
      const data = (await res.json()) as {
        players?: PublicRobloxPlayer[];
        error?: string;
        rateLimited?: boolean;
      };
      if (!res.ok) {
        setErrorMsg(data.error ?? 'Search could not be completed.');
        setPlayers([]);
      } else if (data.rateLimited) {
        setErrorMsg('Roblox public search is temporarily rate-limited. Try entering an exact username.');
        setPlayers(data.players ?? []);
      } else {
        setPlayers(Array.isArray(data.players) ? data.players : []);
      }
    } catch {
      setErrorMsg('Network error while searching public Roblox profiles.');
      setPlayers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length === 0) {
      loadFeatured();
      return;
    }
    if (trimmed.length < 2) return;
    const timer = window.setTimeout(() => {
      runSearch(trimmed);
    }, 420);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  useEffect(() => {
    if (!initialSearchQuery) return;
    setSelectedPlayer(null);
    setQuery(initialSearchQuery);
    onClearInitialSearchQuery?.();
  }, [initialSearchQuery, onClearInitialSearchQuery]);

  useEffect(() => {
    if (!initialPlayerId) return;
    let cancelled = false;
    setLoadingDetail(true);
    apiFetch(`/api/roblox/user/${initialPlayerId}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { player?: PublicRobloxPlayer } | null) => {
        if (!cancelled && data?.player) {
          setSelectedPlayer(data.player);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) {
          setLoadingDetail(false);
          onClearInitialPlayer?.();
        }
      });
    return () => {
      cancelled = true;
    };
  }, [initialPlayerId, onClearInitialPlayer]);

  const openPlayerProfile = async (player: PublicRobloxPlayer) => {
    setSelectedPlayer(player);
    setLoadingDetail(true);
    setGiftModalOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    try {
      const res = await apiFetch(`/api/roblox/user/${player.id}`);
      if (res.ok) {
        const data = (await res.json()) as { player?: PublicRobloxPlayer };
        if (data.player) {
          setSelectedPlayer(data.player);
        }
      }
    } catch {
      // Keep basic profile info on network failure
    } finally {
      setLoadingDetail(false);
    }
  };

  const openGiftFlow = () => {
    setGiftStep('form');
    setGiftAmount('100');
    setGiftNote('');
    setGiftError(null);
    setGiftModalOpen(true);
  };

  const parsedGiftAmount = Number(giftAmount);

  const handleProceedToConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    setGiftError(null);
    if (
      !Number.isFinite(parsedGiftAmount) ||
      !Number.isInteger(parsedGiftAmount) ||
      parsedGiftAmount <= 0
    ) {
      setGiftError('Enter a whole simulated Robux amount greater than 0.');
      return;
    }
    if (parsedGiftAmount > robuxBalance) {
      setGiftError('Insufficient simulated Robux balance.');
      return;
    }
    setGiftStep('confirm');
  };

  const handleConfirmGift = () => {
    if (!selectedPlayer) return;
    const res = onGiftPlayer(selectedPlayer, parsedGiftAmount, giftNote);
    if (!res.ok) {
      setGiftError(res.error ?? 'Could not complete simulated gift.');
      setGiftStep('form');
      return;
    }
    setGiftModalOpen(false);
  };

  const isAlreadyFriend = (player: PublicRobloxPlayer) =>
    friends.some(
      (f) =>
        f.robloxId === player.id ||
        f.username.toLowerCase() === player.name.toLowerCase(),
    );

  // If a player is selected, show the full authentic Roblox profile page
  if (selectedPlayer) {
    return (
      <>
        <RealRobloxProfileView
          player={selectedPlayer}
          loading={loadingDetail}
          isOwnLinkedProfile={linkedRobloxId === selectedPlayer.id}
          isFriend={isAlreadyFriend(selectedPlayer)}
          onBack={() => setSelectedPlayer(null)}
          onGiftClick={openGiftFlow}
          onAddFriend={() => onAddFriend(selectedPlayer)}
          onLinkAsMyProfile={() => onLinkAsMyProfile(selectedPlayer)}
          onSelectGame={onSelectGame}
        />

        {giftModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#191B20] border border-neutral-200 dark:border-neutral-800 shadow-2xl overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-200 dark:border-neutral-800">
                <h3 className="font-display font-bold text-base text-neutral-900 dark:text-white">
                  {giftStep === 'form' ? 'Gift Simulated Robux' : 'Confirm Simulator Gift'}
                </h3>
                <button
                  type="button"
                  onClick={() => setGiftModalOpen(false)}
                  className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                  aria-label="Close gift dialog"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 space-y-5">
                <div className="flex items-center gap-3">
                  <AvatarView
                    imageUrl={selectedPlayer.avatarHeadshotUrl}
                    alt={selectedPlayer.displayName}
                    size="md"
                  />
                  <div className="min-w-0">
                    <p className="font-display font-bold text-base text-neutral-900 dark:text-white truncate">
                      {selectedPlayer.displayName}
                    </p>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">
                      @{selectedPlayer.name} · ID: {selectedPlayer.id}
                    </p>
                  </div>
                </div>

                {giftStep === 'form' ? (
                  <form onSubmit={handleProceedToConfirm} className="space-y-4">
                    <div>
                      <label
                        htmlFor="gift-amount-input"
                        className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5"
                      >
                        Simulated Robux Amount (Available: {robuxBalance.toLocaleString()} R$)
                      </label>
                      <input
                        id="gift-amount-input"
                        type="number"
                        min={1}
                        step={1}
                        value={giftAmount}
                        onChange={(e) => {
                          setGiftAmount(e.target.value);
                          setGiftError(null);
                        }}
                        className="w-full h-10 px-3.5 rounded-xl bg-neutral-50 dark:bg-[#111216] border border-neutral-200 dark:border-neutral-700 text-sm font-mono text-neutral-900 dark:text-white tabular-nums"
                      />
                      <div className="flex items-center gap-1.5 mt-2">
                        {[25, 100, 250, 500].map((amt) => (
                          <button
                            key={amt}
                            type="button"
                            onClick={() => {
                              setGiftAmount(String(amt));
                              setGiftError(null);
                            }}
                            className="px-3 py-1 rounded-lg bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-xs font-mono font-semibold text-neutral-800 dark:text-neutral-200 tabular-nums"
                          >
                            {amt}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="gift-note-input"
                        className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5"
                      >
                        Gift Message (Optional)
                      </label>
                      <input
                        id="gift-note-input"
                        type="text"
                        maxLength={80}
                        value={giftNote}
                        onChange={(e) => setGiftNote(e.target.value)}
                        placeholder="Awesome creations!"
                        className="w-full h-10 px-3.5 rounded-xl bg-neutral-50 dark:bg-[#111216] border border-neutral-200 dark:border-neutral-700 text-sm text-neutral-900 dark:text-white"
                      />
                    </div>

                    {giftError && (
                      <p className="text-xs font-medium text-red-600 dark:text-red-400">
                        {giftError}
                      </p>
                    )}

                    <div className="flex items-center gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => setGiftModalOpen(false)}
                        className="flex-1 h-10 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 text-sm font-semibold"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="flex-1 h-10 rounded-xl bg-[#191919] dark:bg-white text-white dark:text-[#111216] text-sm font-semibold"
                      >
                        Review Gift
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="space-y-4">
                    <div className="rounded-xl bg-neutral-50 dark:bg-[#111216] border border-neutral-200 dark:border-neutral-800 p-4 space-y-2.5 text-sm">
                      <div className="flex justify-between">
                        <span className="text-neutral-500 dark:text-neutral-400">Sender</span>
                        <span className="font-semibold text-neutral-900 dark:text-white">
                          @{currentUsername}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-neutral-500 dark:text-neutral-400">Receiver</span>
                        <span className="font-semibold text-neutral-900 dark:text-white">
                          @{selectedPlayer.name} (ID: {selectedPlayer.id})
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-neutral-500 dark:text-neutral-400">Gift Amount</span>
                        <span className="font-mono font-bold text-neutral-900 dark:text-white tabular-nums">
                          {parsedGiftAmount.toLocaleString()} R$ (Simulated)
                        </span>
                      </div>
                    </div>

                    <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 p-3 text-xs text-amber-950 dark:text-amber-100 leading-relaxed">
                      <span className="font-semibold">Simulator-Only Gift:</span> This gift stays inside your private simulator and does NOT transfer real Robux or reach any real Roblox account.
                    </div>

                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => setGiftStep('form')}
                        className="flex-1 h-10 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 text-sm font-semibold"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={handleConfirmGift}
                        className="flex-1 h-10 rounded-xl bg-[#00B06F] hover:bg-[#009960] text-white text-sm font-semibold"
                      >
                        Confirm Gift
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-neutral-900 dark:text-white">
            Live Roblox Player Search & Gifting
          </h1>
          <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">
            Look up real public Roblox profiles by username or user ID, inspect their full profile, and send simulator-only gifts.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white dark:bg-[#191B20] border border-neutral-200 dark:border-neutral-800 text-xs font-semibold text-neutral-800 dark:text-neutral-200 tabular-nums self-start">
          <RobuxIcon className="w-4 h-4" />
          <span>Balance: {robuxBalance.toLocaleString()} R$ (Simulated)</span>
        </div>
      </div>

      {/* Privacy Notice */}
      <div className="rounded-xl bg-white dark:bg-[#191B20] border border-neutral-200 dark:border-neutral-800 p-4 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-neutral-700 dark:text-neutral-300 shrink-0 mt-0.5" />
        <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
          <span className="font-semibold text-neutral-900 dark:text-white">
            Public Profile Lookup & Simulator-Only Gifting:
          </span>{' '}
          Reads only public Roblox profile data (avatar, currently wearing items, follower counts, groups, and experiences)—never passwords, cookies, or tokens. All gifts stay strictly inside your local simulator.
        </p>
      </div>

      {/* Search Bar */}
      <div className="rounded-2xl bg-white dark:bg-[#191B20] border border-neutral-200 dark:border-neutral-800 p-4 sm:p-5 space-y-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runSearch(query);
          }}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Roblox username or numeric User ID (e.g. builderman)..."
              aria-label="Search Roblox usernames"
              className="w-full h-11 pl-10 pr-4 rounded-xl bg-neutral-50 dark:bg-[#111216] border border-neutral-200 dark:border-neutral-700 text-sm text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:border-neutral-900 dark:focus:border-white"
            />
          </div>
          <button
            type="submit"
            className="h-11 px-5 rounded-xl bg-[#191919] dark:bg-white text-white dark:text-[#111216] hover:opacity-90 text-sm font-semibold whitespace-nowrap transition-opacity"
          >
            Search Players
          </button>
        </form>

        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs text-neutral-500 dark:text-neutral-400 mr-1">
            Try live lookup:
          </span>
          {SAMPLE_USERNAMES.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => setQuery(sample)}
              className="px-2.5 py-1 rounded-lg bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-xs font-medium text-neutral-800 dark:text-neutral-200 transition-colors"
            >
              {sample}
            </button>
          ))}
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="px-2.5 py-1 text-xs font-semibold text-neutral-600 dark:text-neutral-400 hover:underline"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Error State */}
      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 flex items-center gap-2.5 text-sm text-red-700 dark:text-red-300">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Results Grid */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-lg text-neutral-900 dark:text-white">
            {hasSearched
              ? `Search Results${loading ? '' : ` (${players.length})`}`
              : 'Featured Public Roblox Profiles'}
          </h2>
          <span className="text-xs text-neutral-500 dark:text-neutral-400">
            Click any player to open their full Roblox profile
          </span>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl bg-white dark:bg-[#191B20] border border-neutral-200 dark:border-neutral-800 animate-pulse flex items-center gap-3.5"
              >
                <div className="w-12 h-12 rounded-xl bg-neutral-200 dark:bg-neutral-800 shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 bg-neutral-200 dark:bg-neutral-800 rounded w-3/4" />
                  <div className="h-3 bg-neutral-100 dark:bg-neutral-800/70 rounded w-1/2" />
                  <div className="h-2.5 bg-neutral-100 dark:bg-neutral-800/70 rounded w-1/3" />
                </div>
              </div>
            ))}
          </div>
        ) : players.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#191B20] border border-neutral-200 dark:border-neutral-800 py-14 px-6 text-center">
            <Users className="w-8 h-8 text-neutral-400 mx-auto mb-3" />
            <p className="font-display font-semibold text-base text-neutral-900 dark:text-white">
              No players found
            </p>
            <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
              No public Roblox profiles matched "{query.trim()}". Check spelling or try an exact username.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {players.map((player) => (
              <button
                key={player.id}
                type="button"
                onClick={() => openPlayerProfile(player)}
                className="group p-4 rounded-xl bg-white dark:bg-[#191B20] border border-neutral-200 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600 text-left flex items-center gap-3.5 transition-all hover:-translate-y-0.5"
              >
                <AvatarView
                  imageUrl={player.avatarHeadshotUrl}
                  alt={player.displayName}
                  size="md"
                  className="!rounded-full"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1">
                    <p className="font-display font-semibold text-sm text-neutral-900 dark:text-white truncate">
                      {player.displayName}
                    </p>
                    {player.hasVerifiedBadge && (
                      <BadgeCheck className="w-4 h-4 text-blue-500 shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                    @{player.name}
                  </p>
                  <p className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400 mt-1 tabular-nums">
                    ID: {player.id}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Saved Simulated Gift History */}
      <section className="rounded-2xl bg-white dark:bg-[#191B20] border border-neutral-200 dark:border-neutral-800 overflow-hidden">
        <div className="p-5 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
          <div>
            <h2 className="font-display font-bold text-lg text-neutral-900 dark:text-white">
              Simulated Gift History
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Simulator-only gifts sent to searched players (stored locally).
            </p>
          </div>
          <span className="text-xs font-mono text-neutral-500 dark:text-neutral-400 tabular-nums">
            {giftHistory.length} gifts
          </span>
        </div>

        {giftHistory.length === 0 ? (
          <div className="py-10 px-6 text-center text-sm text-neutral-500 dark:text-neutral-400">
            No simulated gifts sent yet. Click any player above to open their full Roblox profile and send a simulated gift.
          </div>
        ) : (
          <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {giftHistory.map((gift) => (
              <div
                key={gift.id}
                className="px-5 py-3.5 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <AvatarView
                    imageUrl={gift.recipientAvatarUrl}
                    alt={gift.recipientName}
                    size="sm"
                    className="!rounded-full"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-neutral-900 dark:text-white truncate">
                      {gift.recipientDisplayName ?? gift.recipientName}{' '}
                      <span className="text-xs font-normal text-neutral-500 dark:text-neutral-400">
                        (@{gift.recipientName}
                        {gift.recipientRobloxId ? ` · ID: ${gift.recipientRobloxId}` : ''})
                      </span>
                    </p>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                      {gift.note} · Simulator-only gift
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-mono text-sm font-bold text-neutral-900 dark:text-white tabular-nums">
                    {gift.amount.toLocaleString()} R$ (Sim)
                  </p>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400 tabular-nums">
                    {new Date(gift.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
