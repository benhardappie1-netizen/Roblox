import { useEffect, useRef, useState } from 'react';
import {
  Play,
  ThumbsUp,
  ThumbsDown,
  Star,
  Share2,
  BadgeCheck,
  ExternalLink,
  CheckCircle2,
  Users,
  X,
  Bell,
  Flag,
  MoreHorizontal,
  UserPlus,
  Maximize2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import type { LiveRobloxGame } from '../types';
import { GameThumbnail } from './GameThumbnail';
import { RobuxIcon } from './RobuxIcon';
import { apiFetch } from '../lib/accessAuth';

interface GameDetailsViewProps {
  game: LiveRobloxGame;
  isLiked: boolean;
  isFavorite: boolean;
  onBack: () => void;
  onToggleLike: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onShare: (game: LiveRobloxGame) => void;
  onClaimSessionReward: (game: LiveRobloxGame, reward: number) => void;
}

function formatVisits(visits: number): string {
  if (visits >= 1_000_000_000) return `${(visits / 1_000_000_000).toFixed(1)}B+`;
  if (visits >= 1_000_000) return `${(visits / 1_000_000).toFixed(1)}M+`;
  if (visits >= 1_000) return `${(visits / 1_000).toFixed(1)}K+`;
  return visits.toLocaleString();
}

function formatActiveCompact(playing: number): string {
  if (playing >= 1_000_000) return `${(playing / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (playing >= 1_000) return `${Math.round(playing / 1_000)}K`;
  return playing.toLocaleString();
}

export function GameDetailsView({
  game: initialGame,
  isLiked,
  isFavorite,
  onBack,
  onToggleLike,
  onToggleFavorite,
  onShare,
  onClaimSessionReward,
}: GameDetailsViewProps) {
  const [game, setGame] = useState<LiveRobloxGame>(initialGame);
  const [activeIndex, setActiveIndex] = useState(0);
  const [launchingModal, setLaunchingModal] = useState(false);
  const [sessionClaimed, setSessionClaimed] = useState(false);
  const [disliked, setDisliked] = useState(false);
  const [notified, setNotified] = useState(false);
  const [reported, setReported] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const moreMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setGame(initialGame);
    setActiveIndex(0);
    setSessionClaimed(false);
    setDisliked(false);
    setReported(false);
    setMoreMenuOpen(false);
    setLightboxOpen(false);

    let cancelled = false;
    apiFetch(`/api/roblox/games/${initialGame.universeId}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { game?: LiveRobloxGame } | null) => {
        if (!cancelled && data?.game) {
          setGame(data.game);
          setActiveIndex(0);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [initialGame]);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setMoreMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const gallery =
    game.galleryUrls && game.galleryUrls.length > 0
      ? game.galleryUrls
      : game.thumbnailUrl
        ? [game.thumbnailUrl]
        : game.iconUrl
          ? [game.iconUrl]
          : [];

  const safeIndex = gallery.length > 0 ? activeIndex % gallery.length : 0;
  const activeImage = gallery[safeIndex] ?? game.thumbnailUrl ?? game.iconUrl ?? null;
  const heroBannerUrl = gallery[0] ?? game.thumbnailUrl ?? game.iconUrl ?? null;
  const squareIconUrl = game.iconUrl ?? game.thumbnailUrl ?? null;

  const sessionReward = 65;

  const handleLaunchPlay = () => {
    setLaunchingModal(true);
    setSessionClaimed(false);
  };

  const handleClaimReward = () => {
    if (sessionClaimed) return;
    setSessionClaimed(true);
    onClaimSessionReward(game, sessionReward);
  };

  const handlePrevSlide = () => {
    if (gallery.length <= 1) return;
    setActiveIndex((prev) => (prev - 1 + gallery.length) % gallery.length);
  };

  const handleNextSlide = () => {
    if (gallery.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % gallery.length);
  };

  const pillBaseClass =
    'h-9 px-3.5 rounded-full bg-white dark:bg-[#191B1F] border border-neutral-200 dark:border-[#26282E] hover:bg-neutral-100 dark:hover:bg-[#23252B] text-xs font-semibold text-neutral-800 dark:text-neutral-200 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shadow-xs';

  const squareActionClass =
    'w-11 h-11 rounded-xl bg-white dark:bg-[#191B1F] border border-neutral-200 dark:border-[#26282E] hover:bg-neutral-100 dark:hover:bg-[#23252B] text-neutral-900 dark:text-white inline-flex items-center justify-center transition-colors shrink-0 shadow-xs';

  return (
    <div className="min-h-full -m-4 sm:-m-6 lg:-mx-8 lg:-my-6 pb-16">
      {/* Full-bleed Hero Banner with Smooth Theme-Matched Fade */}
      <div className="relative w-full overflow-hidden">
        {/* Background Cover Image */}
        <div className="absolute inset-0 h-[340px] sm:h-[420px] bg-neutral-200 dark:bg-[#191B1F]">
          {heroBannerUrl && (
            <img
              src={heroBannerUrl}
              alt=""
              referrerPolicy="no-referrer"
              aria-hidden="true"
              className="w-full h-full object-cover object-center scale-[1.01] select-none"
            />
          )}
          <div className="absolute inset-0 game-hero-fade" />
        </div>

        {/* Floating Top-Left Close Button */}
        <button
          type="button"
          onClick={onBack}
          aria-label="Close experience details"
          className="absolute top-4 left-4 sm:top-5 sm:left-5 z-20 w-9 h-9 rounded-lg bg-black/55 hover:bg-black/75 text-white backdrop-blur-xs inline-flex items-center justify-center transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Identity Section Overlaid Across Lower Fade */}
        <div className="relative z-10 max-w-[780px] mx-auto px-4 sm:px-6 pt-[155px] sm:pt-[205px] pb-5">
          <div className="flex flex-col sm:flex-row sm:items-end gap-4 sm:gap-6">
            {/* Square Game Icon */}
            <div className="w-[126px] h-[126px] sm:w-[162px] sm:h-[162px] rounded-2xl overflow-hidden bg-white dark:bg-[#191B1F] shadow-2xl ring-1 ring-black/10 dark:ring-white/15 shrink-0">
              <GameThumbnail thumbnailUrl={squareIconUrl} title={game.name} />
            </div>

            {/* Game Title, Maturity, Creator & Action Row */}
            <div className="min-w-0 flex-1 space-y-2 pb-0.5">
              <div>
                <h1 className="font-display font-extrabold text-2xl sm:text-[30px] text-neutral-900 dark:text-white tracking-tight leading-tight drop-shadow-[0_1px_1px_rgba(255,255,255,0.45)] dark:drop-shadow-[0_2px_8px_rgba(0,0,0,0.45)]">
                  {game.name}
                </h1>
                <p className="text-xs sm:text-[13px] font-medium text-neutral-700 dark:text-neutral-300 mt-1">
                  Maturity: Mild
                </p>
                <p className="text-sm font-semibold text-neutral-900 dark:text-white mt-0.5 inline-flex items-center gap-1.5">
                  <span>{game.creatorName}</span>
                  {game.creatorVerified && (
                    <BadgeCheck className="w-4 h-4 text-[#335FFF] dark:text-[#4C78FF] shrink-0" />
                  )}
                </p>
              </div>

              {/* Action Buttons Row */}
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleLaunchPlay}
                  aria-label={`Play ${game.name}`}
                  className="h-11 w-[170px] sm:w-[225px] rounded-xl bg-[#335FFF] hover:bg-[#264EE6] active:scale-[0.99] text-white inline-flex items-center justify-center transition-all shadow-sm"
                >
                  <Play className="w-6 h-6 fill-current" />
                </button>

                <button
                  type="button"
                  onClick={handleLaunchPlay}
                  title="Join private/group session"
                  aria-label="Join session"
                  className={squareActionClass}
                >
                  <UserPlus className="w-5 h-5" />
                </button>

                <div className="relative" ref={moreMenuRef}>
                  <button
                    type="button"
                    onClick={() => setMoreMenuOpen((prev) => !prev)}
                    aria-label="More options"
                    className={squareActionClass}
                  >
                    <MoreHorizontal className="w-5 h-5" />
                  </button>

                  {moreMenuOpen && (
                    <div className="absolute right-0 sm:left-0 sm:right-auto mt-2 w-48 rounded-xl bg-white dark:bg-[#191B1F] border border-neutral-200 dark:border-[#2E313B] shadow-xl py-1.5 z-30">
                      <button
                        type="button"
                        onClick={() => {
                          setMoreMenuOpen(false);
                          onShare(game);
                        }}
                        className="w-full px-3.5 py-2 text-left text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-[#23252B] inline-flex items-center gap-2"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        Copy Experience Link
                      </button>
                      {game.rootPlaceId > 0 && (
                        <a
                          href={`https://www.roblox.com/games/${game.rootPlaceId}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => setMoreMenuOpen(false)}
                          className="w-full px-3.5 py-2 text-left text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-[#23252B] inline-flex items-center gap-2"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          Open on Roblox.com
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Container */}
      <div className="max-w-[780px] mx-auto px-4 sm:px-6 space-y-5">
        {/* Horizontal Stat & Action Pill Strip */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Like % | Dislike Combined Pill */}
          <div className="h-9 rounded-full bg-white dark:bg-[#191B1F] border border-neutral-200 dark:border-[#26282E] inline-flex items-center overflow-hidden shadow-xs">
            <button
              type="button"
              onClick={() => {
                onToggleLike(String(game.universeId));
                if (disliked) setDisliked(false);
              }}
              className={`h-full px-3 inline-flex items-center gap-1.5 text-xs font-semibold transition-colors tabular-nums ${
                isLiked
                  ? 'text-[#335FFF] dark:text-[#6B8AFF] bg-neutral-100 dark:bg-[#23252B]'
                  : 'text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-[#23252B]'
              }`}
              aria-label={`Like (${game.rating}%)`}
            >
              <ThumbsUp className={`w-3.5 h-3.5 ${isLiked ? 'fill-current' : ''}`} />
              {game.rating}%
            </button>
            <span className="h-4 w-px bg-neutral-200 dark:bg-[#2E313B]" aria-hidden="true" />
            <button
              type="button"
              onClick={() => {
                setDisliked((prev) => !prev);
                if (isLiked) onToggleLike(String(game.universeId));
              }}
              className={`h-full px-2.5 inline-flex items-center justify-center transition-colors ${
                disliked
                  ? 'text-red-500 bg-neutral-100 dark:bg-[#23252B]'
                  : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-[#23252B]'
              }`}
              aria-label="Dislike"
            >
              <ThumbsDown className={`w-3.5 h-3.5 ${disliked ? 'fill-current' : ''}`} />
            </button>
          </div>

          {/* Active Players Pill */}
          <span className={`${pillBaseClass} tabular-nums`}>
            <Users className="w-3.5 h-3.5" />
            {formatActiveCompact(game.playing)} active
          </span>

          {/* Notify Pill */}
          <button
            type="button"
            onClick={() => setNotified((prev) => !prev)}
            className={`${pillBaseClass} ${
              notified ? '!text-[#335FFF] dark:!text-[#6B8AFF]' : ''
            }`}
          >
            <Bell className={`w-3.5 h-3.5 ${notified ? 'fill-current' : ''}`} />
            {notified ? 'Notified' : 'Notify'}
          </button>

          {/* Favorite Pill */}
          <button
            type="button"
            onClick={() => onToggleFavorite(String(game.universeId))}
            className={`${pillBaseClass} ${
              isFavorite ? '!text-amber-500 dark:!text-amber-400' : ''
            }`}
          >
            <Star className={`w-3.5 h-3.5 ${isFavorite ? 'fill-current' : ''}`} />
            {isFavorite ? 'Favorited' : 'Favorite'}
          </button>

          {/* Share Pill */}
          <button
            type="button"
            onClick={() => onShare(game)}
            className={pillBaseClass}
          >
            <Share2 className="w-3.5 h-3.5" />
            Share
          </button>

          {/* Report Pill */}
          <button
            type="button"
            onClick={() => setReported((prev) => !prev)}
            className={`${pillBaseClass} ${reported ? '!text-red-500' : ''}`}
          >
            <Flag className="w-3.5 h-3.5" />
            {reported ? 'Reported' : 'Report'}
          </button>
        </div>

        {/* Large Centered 16:9 Media Gallery Carousel */}
        <section className="space-y-2.5">
          <div className="relative group">
            <div className="aspect-[16/9] w-full rounded-2xl overflow-hidden bg-white dark:bg-[#191B1F] border border-neutral-200 dark:border-[#26282E] shadow-lg">
              <GameThumbnail thumbnailUrl={activeImage} title={game.name} />
            </div>

            {activeImage && (
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                aria-label="Expand screenshot"
                className="absolute top-3 right-3 w-9 h-9 rounded-full bg-black/55 hover:bg-black/80 text-white backdrop-blur-xs inline-flex items-center justify-center transition-colors"
              >
                <Maximize2 className="w-4 h-4" />
              </button>
            )}

            {gallery.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={handlePrevSlide}
                  aria-label="Previous screenshot"
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/55 hover:bg-black/80 text-white backdrop-blur-xs inline-flex items-center justify-center transition-all opacity-90 group-hover:opacity-100"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={handleNextSlide}
                  aria-label="Next screenshot"
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/55 hover:bg-black/80 text-white backdrop-blur-xs inline-flex items-center justify-center transition-all opacity-90 group-hover:opacity-100"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}
          </div>

          {gallery.length > 1 && (
            <div className="flex items-center justify-center gap-1.5 pt-0.5">
              {gallery.map((url, idx) => (
                <button
                  key={`${url}-${idx}`}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`View screenshot ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all ${
                    safeIndex === idx
                      ? 'w-6 bg-[#335FFF]'
                      : 'w-1.5 bg-neutral-400/60 dark:bg-neutral-600 hover:bg-neutral-500'
                  }`}
                />
              ))}
            </div>
          )}
        </section>

        {/* About & Experience Stats (Theme-Matched) */}
        <section className="rounded-2xl bg-white dark:bg-[#191B1F] border border-neutral-200 dark:border-[#26282E] overflow-hidden shadow-xs">
          <div className="p-5 sm:p-6">
            <h2 className="font-display font-bold text-lg text-neutral-900 dark:text-white mb-2.5">
              Description
            </h2>
            <p className="text-sm text-neutral-700 dark:text-neutral-300 whitespace-pre-line leading-relaxed">
              {game.description?.trim()
                ? game.description
                : 'Public Roblox experience details loaded directly from Roblox.'}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 border-t border-neutral-200 dark:border-[#26282E] divide-y sm:divide-y-0 sm:divide-x divide-neutral-200 dark:divide-[#26282E]">
            <div className="p-4">
              <p className="text-xs text-neutral-500 dark:text-[#A1A5AE]">Active</p>
              <p className="font-display font-bold text-sm sm:text-base text-neutral-900 dark:text-white mt-0.5 tabular-nums">
                {game.playing.toLocaleString()}
              </p>
            </div>
            <div className="p-4">
              <p className="text-xs text-neutral-500 dark:text-[#A1A5AE]">Visits</p>
              <p className="font-display font-bold text-sm sm:text-base text-neutral-900 dark:text-white mt-0.5 tabular-nums">
                {formatVisits(game.visits)}
              </p>
            </div>
            <div className="p-4">
              <p className="text-xs text-neutral-500 dark:text-[#A1A5AE]">Server Size</p>
              <p className="font-display font-bold text-sm sm:text-base text-neutral-900 dark:text-white mt-0.5 tabular-nums">
                {game.maxPlayers}
              </p>
            </div>
            <div className="p-4">
              <p className="text-xs text-neutral-500 dark:text-[#A1A5AE]">Created</p>
              <p className="font-display font-bold text-sm sm:text-base text-neutral-900 dark:text-white mt-0.5 tabular-nums">
                {game.created
                  ? new Date(game.created).toLocaleDateString([], {
                      month: 'short',
                      year: 'numeric',
                    })
                  : '—'}
              </p>
            </div>
            <div className="p-4">
              <p className="text-xs text-neutral-500 dark:text-[#A1A5AE]">Updated</p>
              <p className="font-display font-bold text-sm sm:text-base text-neutral-900 dark:text-white mt-0.5 tabular-nums">
                {game.updated
                  ? new Date(game.updated).toLocaleDateString([], {
                      month: 'short',
                      day: 'numeric',
                    })
                  : '—'}
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Fullscreen Screenshot Lightbox */}
      {lightboxOpen && activeImage && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-xs flex items-center justify-center p-4 sm:p-8"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setLightboxOpen(false);
          }}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Close fullscreen view"
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white inline-flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>

          {gallery.length > 1 && (
            <>
              <button
                type="button"
                onClick={handlePrevSlide}
                aria-label="Previous screenshot"
                className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white inline-flex items-center justify-center"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                type="button"
                onClick={handleNextSlide}
                aria-label="Next screenshot"
                className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white inline-flex items-center justify-center"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </>
          )}

          <img
            src={activeImage}
            alt={game.name}
            referrerPolicy="no-referrer"
            className="max-w-full max-h-[85vh] rounded-2xl object-contain shadow-2xl"
          />
        </div>
      )}

      {/* Roblox Experience Launch Simulator Modal */}
      {launchingModal && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setLaunchingModal(false);
          }}
        >
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#191B1F] border border-neutral-200 dark:border-[#2E313B] shadow-2xl overflow-hidden">
            <div className="relative aspect-[16/9] w-full bg-neutral-900">
              <GameThumbnail thumbnailUrl={heroBannerUrl} title={game.name} />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
              <button
                type="button"
                onClick={() => setLaunchingModal(false)}
                aria-label="Close server launcher"
                className="absolute top-3 right-3 w-8 h-8 rounded-lg bg-black/55 text-white inline-flex items-center justify-center hover:bg-black/80"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="absolute bottom-3 left-4 right-4 text-white">
                <p className="text-xs font-medium text-emerald-400 inline-flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" />
                  Server Active · {game.playing.toLocaleString()} playing globally
                </p>
                <h3 className="font-display font-bold text-lg truncate mt-0.5">
                  {game.name}
                </h3>
              </div>
            </div>

            <div className="p-5 space-y-4">
              <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                Simulated experience session active inside My Roblox Simulator. You can collect a simulated play reward or open the official game page on Roblox.com.
              </p>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={handleClaimReward}
                  disabled={sessionClaimed}
                  className="w-full h-11 rounded-xl bg-[#335FFF] hover:bg-[#264EE6] disabled:bg-neutral-200 dark:disabled:bg-[#2A2D34] disabled:text-neutral-500 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors tabular-nums"
                >
                  {sessionClaimed ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                      +{sessionReward} R$ (Simulated) Added to Wallet
                    </>
                  ) : (
                    <>
                      <RobuxIcon className="w-4 h-4" />
                      Complete Session (+{sessionReward} R$ Sim)
                    </>
                  )}
                </button>

                {game.rootPlaceId > 0 && (
                  <a
                    href={`https://www.roblox.com/games/${game.rootPlaceId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full h-11 rounded-xl bg-neutral-100 dark:bg-[#26282E] hover:bg-neutral-200 dark:hover:bg-[#31343D] text-neutral-900 dark:text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <ExternalLink className="w-4 h-4" />
                    Open on Roblox.com
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
