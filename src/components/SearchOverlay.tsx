import { useEffect, useRef } from 'react';
import { Search, ThumbsUp, Users, X } from 'lucide-react';
import type { LiveRobloxGame } from '../types';
import { GameThumbnail } from './GameThumbnail';

interface SearchOverlayProps {
  open: boolean;
  query: string;
  onQueryChange: (q: string) => void;
  onClose: () => void;
  trendingGames: LiveRobloxGame[];
  searchResults: LiveRobloxGame[];
  loadingSearch: boolean;
  onSelectGame: (game: LiveRobloxGame) => void;
  onSearchPlayers: (q: string) => void;
}

const SUGGESTED_QUERIES = [
  'Tycoon',
  'Escape',
  'Survival',
  'Story',
  'Sandbox',
  'Escape Room',
  'Tower Defense',
  'RPG',
  'Life',
  'Obby',
  'Simulator',
];

function formatCompactCount(count: number): string {
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`;
  if (count >= 1_000) return `${(count / 1_000).toFixed(1)}K`;
  return count.toLocaleString();
}

export function SearchOverlay({
  open,
  query,
  onQueryChange,
  onClose,
  trendingGames,
  searchResults,
  loadingSearch,
  onSelectGame,
  onSearchPlayers,
}: SearchOverlayProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      const timer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 20);
      return () => window.clearTimeout(timer);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const isSearching = query.trim().length >= 2;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[1px] flex flex-col"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-h-[92vh] overflow-y-auto bg-white dark:bg-[#191B1F] border-b border-neutral-200 dark:border-[#26282E] shadow-2xl">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-8 py-4 sm:py-5 space-y-5">
          {/* Top Search Input + Cancel Row */}
          <div className="flex items-center gap-3 sm:gap-4 sticky top-0 z-10 bg-white dark:bg-[#191B1F] pb-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-neutral-500 dark:text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(e) => onQueryChange(e.target.value)}
                placeholder="Search"
                aria-label="Search Roblox experiences"
                className="w-full h-10 pl-10 pr-9 text-sm rounded-xl bg-neutral-100 dark:bg-[#25272D] text-neutral-900 dark:text-white placeholder:text-neutral-500 dark:placeholder:text-neutral-400 border border-transparent focus:border-neutral-300 dark:focus:border-[#3A3D45] focus:outline-none transition-colors"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    onQueryChange('');
                    inputRef.current?.focus();
                  }}
                  aria-label="Clear search query"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full inline-flex items-center justify-center text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                onQueryChange('');
                onClose();
              }}
              className="text-sm font-medium text-neutral-700 dark:text-neutral-200 hover:text-neutral-900 dark:hover:text-white px-2 py-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              Cancel
            </button>
          </div>

          {/* Try searching for row */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display font-bold text-base text-neutral-900 dark:text-white">
                Try searching for
              </h2>
              {isSearching && (
                <button
                  type="button"
                  onClick={() => onSearchPlayers(query.trim())}
                  className="text-xs font-semibold text-neutral-600 dark:text-[#A1A5AE] hover:text-neutral-900 dark:hover:text-white hover:underline whitespace-nowrap"
                >
                  Search players named &ldquo;{query.trim()}&rdquo;
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {SUGGESTED_QUERIES.map((tag) => {
                const isSelected = query.trim().toLowerCase() === tag.toLowerCase();
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => onQueryChange(tag)}
                    className={`h-8 px-4 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                      isSelected
                        ? 'bg-[#191919] text-white dark:bg-white dark:text-[#121215]'
                        : 'bg-neutral-100 text-neutral-800 hover:bg-neutral-200 dark:bg-[#25272D] dark:text-neutral-200 dark:hover:bg-[#2F323A]'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          {isSearching ? (
            /* Live Search Results Grid (all matches) */
            <div className="space-y-3 pb-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display font-bold text-base text-neutral-900 dark:text-white">
                  Search Results for &ldquo;{query.trim()}&rdquo;
                </h2>
                {!loadingSearch && (
                  <span className="text-xs text-neutral-500 dark:text-[#A1A5AE] tabular-nums">
                    {searchResults.length} experiences
                  </span>
                )}
              </div>

              {loadingSearch ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3.5">
                  {Array.from({ length: 12 }).map((_, idx) => (
                    <div key={idx} className="space-y-2 animate-pulse">
                      <div className="aspect-square w-full rounded-xl bg-neutral-200 dark:bg-[#25272D]" />
                      <div className="h-3.5 w-4/5 rounded bg-neutral-200 dark:bg-[#25272D]" />
                      <div className="h-3 w-3/5 rounded bg-neutral-100 dark:bg-[#1F2127]" />
                    </div>
                  ))}
                </div>
              ) : searchResults.length === 0 ? (
                <div className="py-10 text-center text-sm text-neutral-500 dark:text-[#A1A5AE]">
                  No experiences found for &ldquo;{query.trim()}&rdquo;. Try another keyword above.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3.5">
                  {searchResults.map((game) => (
                    <button
                      key={game.universeId}
                      type="button"
                      onClick={() => {
                        onSelectGame(game);
                        onClose();
                      }}
                      className="group text-left flex flex-col"
                    >
                      <div className="aspect-square w-full rounded-xl overflow-hidden bg-neutral-200 dark:bg-[#23252B]">
                        <GameThumbnail
                          thumbnailUrl={game.iconUrl ?? game.thumbnailUrl}
                          title={game.name}
                          className="group-hover:scale-[1.03] transition-transform duration-300"
                        />
                      </div>
                      <h3 className="mt-2 font-display font-semibold text-xs sm:text-[13px] text-neutral-900 dark:text-white leading-snug line-clamp-2">
                        {game.name}
                      </h3>
                      <div className="flex items-center gap-2.5 mt-1 text-[11px] text-neutral-500 dark:text-[#A1A5AE] tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <ThumbsUp className="w-3 h-3 shrink-0" />
                          {game.rating}%
                        </span>
                        <span className="inline-flex items-center gap-1 truncate">
                          <Users className="w-3 h-3 shrink-0" />
                          {formatCompactCount(game.playing)}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3 pb-3">
              {/* Trending Games in Philippines (Horizontal Strip) */}
              <h2 className="font-display font-bold text-base text-neutral-900 dark:text-white">
                Trending Games in Philippines
              </h2>

              <div className="flex gap-3.5 overflow-x-auto pb-2">
                {trendingGames.slice(0, 20).map((game) => (
                  <button
                    key={game.universeId}
                    type="button"
                    onClick={() => {
                      onSelectGame(game);
                      onClose();
                    }}
                    className="group w-[148px] sm:w-[158px] shrink-0 text-left flex flex-col"
                  >
                    <div className="aspect-square w-full rounded-xl overflow-hidden bg-neutral-200 dark:bg-[#23252B]">
                      <GameThumbnail
                        thumbnailUrl={game.iconUrl ?? game.thumbnailUrl}
                        title={game.name}
                        className="group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    </div>
                    <h3 className="mt-2 font-display font-semibold text-xs sm:text-[13px] text-neutral-900 dark:text-white leading-snug line-clamp-2">
                      {game.name}
                    </h3>
                    <div className="flex items-center gap-2.5 mt-1 text-[11px] text-neutral-500 dark:text-[#A1A5AE] tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <ThumbsUp className="w-3 h-3 shrink-0" />
                        {game.rating}%
                      </span>
                      <span className="inline-flex items-center gap-1 truncate">
                        <Users className="w-3 h-3 shrink-0" />
                        {formatCompactCount(game.playing)}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
