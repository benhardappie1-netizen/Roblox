import { useState } from 'react';
import { UserPlus, Search, ChevronRight, ThumbsUp, Users } from 'lucide-react';
import type { Friend, HomeSubTab, LiveRobloxGame } from '../types';
import { AvatarView } from './AvatarView';
import { GameCard } from './GameCard';
import { GameThumbnail } from './GameThumbnail';

interface HomeViewProps {
  subTab: HomeSubTab;
  onChangeSubTab: (tab: HomeSubTab) => void;
  friends: Friend[];
  recommended: LiveRobloxGame[];
  topPlaying: LiveRobloxGame[];
  trending: LiveRobloxGame[];
  upAndComing: LiveRobloxGame[];
  topRated?: LiveRobloxGame[];
  mostPopular?: LiveRobloxGame[];
  allExperiences?: LiveRobloxGame[];
  recentGames: LiveRobloxGame[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  searchResults: LiveRobloxGame[];
  loadingHome: boolean;
  loadingSearch: boolean;
  onSelectGame: (game: LiveRobloxGame) => void;
  onSelectGameById: (universeId: number) => void;
  onAddFriendsClick: () => void;
  onOpenSearchOverlay?: () => void;
}

function formatCompactCount(count: number): string {
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`;
  if (count >= 1_000) return `${(count / 1_000).toFixed(1)}K`;
  return count.toLocaleString();
}

export function HomeView({
  subTab,
  onChangeSubTab,
  friends,
  recommended,
  topPlaying,
  trending,
  upAndComing,
  topRated = [],
  mostPopular = [],
  allExperiences = [],
  recentGames,
  searchQuery,
  onSearchChange,
  searchResults,
  loadingHome,
  loadingSearch,
  onSelectGame,
  onSelectGameById,
  onAddFriendsClick,
  onOpenSearchOverlay,
}: HomeViewProps) {
  const [continueFilter, setContinueFilter] = useState<'suggested' | 'lastPlayed'>('suggested');
  const [chartsGenre, setChartsGenre] = useState<string>('All');
  const isSearching = searchQuery.trim().length >= 2;

  // Row 1 (4 cards) & Row 2 (5 cards) matching the exact Roblox homescreen layout
  const rowOneGames = recommended.slice(0, 4);
  const rowTwoGames = recommended.slice(4, 9);

  // Suggested games for Continue > row (mix of trending + top playing, deduplicated)
  const suggestedContinueGames = Array.from(
    new Map(
      [...trending, ...topPlaying, ...recommended.slice(9)].map((g) => [g.universeId, g]),
    ).values(),
  ).slice(0, 12);
  const continueItems =
    continueFilter === 'suggested' ? suggestedContinueGames : recentGames;

  const renderSkeletonGrid = (cols: string, count: number) => (
    <div className={cols}>
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="space-y-2 animate-pulse">
          <div className="aspect-[16/9] w-full rounded-xl bg-neutral-200 dark:bg-[#23252B]" />
          <div className="h-3.5 w-3/4 rounded bg-neutral-200 dark:bg-[#23252B]" />
          <div className="h-3 w-1/2 rounded bg-neutral-100 dark:bg-[#1D1F24]" />
        </div>
      ))}
    </div>
  );

  return (
    <div className="space-y-6 max-w-[1440px] mx-auto">
      {/* Mobile Search Bar */}
      <div className="md:hidden relative">
        <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={searchQuery}
          onFocus={(e) => {
            if (onOpenSearchOverlay) {
              e.currentTarget.blur();
              onOpenSearchOverlay();
            }
          }}
          onClick={(e) => {
            if (onOpenSearchOverlay) {
              e.currentTarget.blur();
              onOpenSearchOverlay();
            }
          }}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search Roblox experiences..."
          aria-label="Search experiences"
          className="w-full h-10 pl-10 pr-4 text-sm rounded-lg bg-white dark:bg-[#24262B] text-neutral-900 dark:text-white border border-neutral-200 dark:border-[#2E3138] placeholder:text-neutral-500"
        />
      </div>

      {/* Top Tabs: For you | Charts | Plus New */}
      <div className="flex items-center gap-6 border-b border-neutral-200 dark:border-[#26282E]">
        <button
          type="button"
          onClick={() => onChangeSubTab('foryou')}
          className={`pb-2.5 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
            subTab === 'foryou' && !isSearching
              ? 'border-neutral-900 dark:border-white text-neutral-900 dark:text-white'
              : 'border-transparent text-neutral-500 dark:text-[#A1A5AE] hover:text-neutral-900 dark:hover:text-white'
          }`}
        >
          For you
        </button>

        <button
          type="button"
          onClick={() => onChangeSubTab('charts')}
          className={`pb-2.5 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
            subTab === 'charts' && !isSearching
              ? 'border-neutral-900 dark:border-white text-neutral-900 dark:text-white'
              : 'border-transparent text-neutral-500 dark:text-[#A1A5AE] hover:text-neutral-900 dark:hover:text-white'
          }`}
        >
          Charts
        </button>

        <button
          type="button"
          onClick={() => onChangeSubTab('plus')}
          className={`pb-2.5 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap inline-flex items-center gap-2 ${
            subTab === 'plus' && !isSearching
              ? 'border-neutral-900 dark:border-white text-neutral-900 dark:text-white'
              : 'border-transparent text-neutral-500 dark:text-[#A1A5AE] hover:text-neutral-900 dark:hover:text-white'
          }`}
        >
          <span>Plus</span>
          <span className="px-1.5 py-0.5 rounded-md bg-neutral-200 dark:bg-[#2A2D34] text-[10px] font-semibold text-neutral-800 dark:text-neutral-200 leading-none">
            New
          </span>
        </button>
      </div>

      {/* Live Search Results View */}
      {isSearching ? (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="font-display font-bold text-xl text-neutral-900 dark:text-white">
              Search Results for &ldquo;{searchQuery.trim()}&rdquo;
            </h1>
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="text-xs font-semibold text-neutral-600 dark:text-neutral-300 hover:underline"
            >
              Clear search
            </button>
          </div>

          {loadingSearch ? (
            renderSkeletonGrid(
              'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4',
              8,
            )
          ) : searchResults.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#191B1F] border border-neutral-200 dark:border-[#26282E] py-14 px-6 text-center">
              <p className="font-display font-semibold text-base text-neutral-900 dark:text-white">
                No experiences found
              </p>
              <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
                Try searching for another Roblox game title like Brookhaven, Fisch, or Tower.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {searchResults.map((game) => (
                <GameCard
                  key={game.universeId}
                  game={game}
                  onSelect={onSelectGame}
                  showPlaying
                />
              ))}
            </div>
          )}
        </section>
      ) : subTab === 'foryou' ? (
        <div className="space-y-7">
          {/* Friends Horizontal Carousel */}
          <section aria-label="Friends activity">
            <div className="flex items-start gap-4 sm:gap-5 overflow-x-auto pb-2">
              {/* Add Friends Circle */}
              <button
                type="button"
                onClick={onAddFriendsClick}
                className="flex flex-col items-center gap-1.5 shrink-0 w-[82px] group"
              >
                <div className="w-[74px] h-[74px] rounded-full bg-neutral-200 dark:bg-[#2B2D33] group-hover:bg-neutral-300 dark:group-hover:bg-[#353840] flex items-center justify-center text-neutral-800 dark:text-neutral-100 transition-colors">
                  <UserPlus className="w-7 h-7" />
                </div>
                <span className="text-xs font-medium text-neutral-800 dark:text-neutral-200 text-center leading-tight">
                  Add Friends
                </span>
              </button>

              {friends.map((friend) => {
                const isOnline = friend.status !== 'Offline';
                return (
                  <button
                    key={friend.id}
                    type="button"
                    onClick={() => {
                      if (friend.currentGameId && /^\d+$/.test(friend.currentGameId)) {
                        onSelectGameById(Number(friend.currentGameId));
                      } else {
                        onAddFriendsClick();
                      }
                    }}
                    className="flex flex-col items-center gap-1.5 shrink-0 w-[84px] group"
                  >
                    <div className="relative">
                      <AvatarView
                        style={friend.avatarStyle}
                        bgColor={friend.avatarBgColor}
                        imageUrl={friend.avatarHeadshotUrl}
                        alt={friend.displayName}
                        size="lg"
                        className="!w-[74px] !h-[74px] !rounded-full group-hover:scale-[1.03] transition-transform"
                      />
                      {isOnline && (
                        <span
                          className="absolute bottom-0.5 right-0.5 w-4 h-4 rounded-full bg-[#00B06F] border-[2.5px] border-[#F2F4F5] dark:border-[#121215]"
                          title={friend.status}
                        />
                      )}
                    </div>
                    <div className="w-full text-center">
                      <p className="text-xs font-semibold text-neutral-900 dark:text-white truncate">
                        {friend.displayName}
                      </p>
                      <p className="text-[11px] text-neutral-500 dark:text-[#A1A5AE] truncate">
                        {friend.currentGameTitle || friend.status}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Recommended For You (Row 1 = 4 cards, Row 2 = 5 cards, matching exact screenshot) */}
          <section className="space-y-4">
            <h1 className="font-display font-bold text-xl text-neutral-900 dark:text-white tracking-tight">
              Recommended For You
            </h1>

            {loadingHome ? (
              <div className="space-y-5">
                {renderSkeletonGrid(
                  'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4',
                  4,
                )}
                {renderSkeletonGrid(
                  'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5',
                  5,
                )}
              </div>
            ) : (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {rowOneGames.map((game) => (
                    <GameCard
                      key={game.universeId}
                      game={game}
                      onSelect={onSelectGame}
                    />
                  ))}
                </div>

                {rowTwoGames.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
                    {rowTwoGames.map((game) => (
                      <GameCard
                        key={game.universeId}
                        game={game}
                        onSelect={onSelectGame}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Continue > Section (Suggested | Last Played square-icon cards) */}
          <section className="space-y-3.5 pt-1">
            <button
              type="button"
              onClick={() => onChangeSubTab('charts')}
              className="inline-flex items-center gap-1 font-display font-bold text-xl text-neutral-900 dark:text-white hover:opacity-85 transition-opacity"
            >
              <span>Continue</span>
              <ChevronRight className="w-5 h-5 stroke-[2.5]" />
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setContinueFilter('suggested')}
                className={`h-8 px-4 rounded-full text-xs font-semibold transition-colors ${
                  continueFilter === 'suggested'
                    ? 'bg-[#191919] text-white dark:bg-white dark:text-[#121215]'
                    : 'bg-neutral-200 text-neutral-700 hover:bg-neutral-300 dark:bg-[#2B2D33] dark:text-[#D4D6DC] dark:hover:bg-[#353841]'
                }`}
              >
                Suggested
              </button>
              <button
                type="button"
                onClick={() => setContinueFilter('lastPlayed')}
                className={`h-8 px-4 rounded-full text-xs font-semibold transition-colors ${
                  continueFilter === 'lastPlayed'
                    ? 'bg-[#191919] text-white dark:bg-white dark:text-[#121215]'
                    : 'bg-neutral-200 text-neutral-700 hover:bg-neutral-300 dark:bg-[#2B2D33] dark:text-[#D4D6DC] dark:hover:bg-[#353841]'
                }`}
              >
                Last Played
              </button>
            </div>

            {loadingHome && continueFilter === 'suggested' ? (
              <div className="flex gap-3 overflow-x-auto pb-2">
                {Array.from({ length: 8 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="w-[144px] shrink-0 rounded-xl overflow-hidden bg-white dark:bg-[#1E2025] animate-pulse"
                  >
                    <div className="aspect-square w-full bg-neutral-200 dark:bg-[#2A2D34]" />
                    <div className="p-2.5 space-y-2">
                      <div className="h-3.5 w-4/5 rounded bg-neutral-200 dark:bg-[#2A2D34]" />
                      <div className="h-3 w-3/5 rounded bg-neutral-100 dark:bg-[#24262B]" />
                    </div>
                  </div>
                ))}
              </div>
            ) : continueItems.length === 0 ? (
              <div className="rounded-xl bg-white dark:bg-[#191B1F] border border-neutral-200 dark:border-[#26282E] px-5 py-6 text-sm text-neutral-500 dark:text-[#A1A5AE]">
                No recently played experiences yet. Click any experience to launch it and it will appear under Last Played.
              </div>
            ) : (
              <div className="flex gap-3 overflow-x-auto pb-2">
                {continueItems.map((game) => (
                  <button
                    key={game.universeId}
                    type="button"
                    onClick={() => onSelectGame(game)}
                    className="group w-[140px] sm:w-[148px] shrink-0 rounded-xl overflow-hidden bg-white dark:bg-[#1E2025] border border-neutral-200/80 dark:border-transparent hover:ring-1 hover:ring-neutral-300 dark:hover:ring-[#3A3D45] text-left flex flex-col transition-all"
                  >
                    <div className="aspect-square w-full bg-neutral-100 dark:bg-[#23252B] overflow-hidden">
                      <GameThumbnail
                        thumbnailUrl={game.iconUrl ?? game.thumbnailUrl}
                        title={game.name}
                        className="group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    </div>
                    <div className="p-2.5 flex-1 flex flex-col justify-between gap-1.5 w-full">
                      <h3 className="font-display font-semibold text-xs text-neutral-900 dark:text-white leading-snug line-clamp-2 min-h-[2rem]">
                        {game.name}
                      </h3>
                      <div className="flex items-center gap-2.5 text-[11px] text-neutral-500 dark:text-[#A1A5AE] tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <ThumbsUp className="w-3 h-3 shrink-0" />
                          {game.rating}%
                        </span>
                        <span className="inline-flex items-center gap-1 truncate">
                          <Users className="w-3 h-3 shrink-0" />
                          {formatCompactCount(game.playing)}
                        </span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Top Playing Now Carousel Section */}
          {!loadingHome && topPlaying.length > 0 && (
            <section className="space-y-3.5 pt-2">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-lg text-neutral-900 dark:text-white">
                  Top Playing Now
                </h2>
                <button
                  type="button"
                  onClick={() => onChangeSubTab('charts')}
                  className="text-xs font-semibold text-neutral-600 dark:text-[#A1A5AE] hover:text-neutral-900 dark:hover:text-white"
                >
                  See All
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
                {topPlaying.slice(0, 5).map((game) => (
                  <GameCard
                    key={game.universeId}
                    game={game}
                    onSelect={onSelectGame}
                    showPlaying
                  />
                ))}
              </div>
            </section>
          )}
          {/* All Experiences Catalog Section (moved to Home tab) */}
          {allExperiences.length > 0 && (() => {
            const genres = [
              'All',
              ...Array.from(
                new Set(
                  allExperiences
                    .map((g) => g.genre?.trim() ?? '')
                    .filter((g) => {
                      const lower = g.toLowerCase();
                      return Boolean(g) && lower !== 'all' && lower !== 'all genres';
                    }),
                ),
              ).slice(0, 10),
            ];
            const filtered =
              chartsGenre === 'All'
                ? allExperiences
                : allExperiences.filter((g) => g.genre?.trim() === chartsGenre);

            return (
              <section className="space-y-4 pt-3 border-t border-neutral-200 dark:border-[#26282E]">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <h2 className="font-display font-bold text-xl text-neutral-900 dark:text-white">
                      Recommended For You
                    </h2>
                    <span className="text-xs font-medium text-neutral-500 dark:text-[#A1A5AE] tabular-nums">
                      {filtered.length} games
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 overflow-x-auto max-w-full pb-1">
                    {genres.map((genre) => (
                      <button
                        key={genre}
                        type="button"
                        onClick={() => setChartsGenre(genre)}
                        className={`h-8 px-3.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                          chartsGenre === genre
                            ? 'bg-[#191919] text-white dark:bg-white dark:text-[#121215]'
                            : 'bg-neutral-200 text-neutral-700 hover:bg-neutral-300 dark:bg-[#2B2D33] dark:text-[#D4D6DC] dark:hover:bg-[#353841]'
                        }`}
                      >
                        {genre}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
                  {filtered.map((game) => (
                    <GameCard
                      key={`home-all-${game.universeId}`}
                      game={game}
                      onSelect={onSelectGame}
                      showPlaying
                    />
                  ))}
                </div>
              </section>
            );
          })()}
        </div>
      ) : subTab === 'charts' ? (
        /* Charts Tab */
        <div className="space-y-8">
          <section className="space-y-3.5">
            <h1 className="font-display font-bold text-xl text-neutral-900 dark:text-white">
              Top Playing Now
            </h1>
            {loadingHome ? (
              renderSkeletonGrid('grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5', 10)
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
                {topPlaying.slice(0, 15).map((game) => (
                  <GameCard
                    key={game.universeId}
                    game={game}
                    onSelect={onSelectGame}
                    showPlaying
                  />
                ))}
              </div>
            )}
          </section>

          <section className="space-y-3.5">
            <h2 className="font-display font-bold text-xl text-neutral-900 dark:text-white">
              Top Trending
            </h2>
            {loadingHome ? (
              renderSkeletonGrid('grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5', 5)
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
                {trending.slice(0, 15).map((game) => (
                  <GameCard
                    key={game.universeId}
                    game={game}
                    onSelect={onSelectGame}
                    showPlaying
                  />
                ))}
              </div>
            )}
          </section>

          {topRated.length > 0 && (
            <section className="space-y-3.5">
              <h2 className="font-display font-bold text-xl text-neutral-900 dark:text-white">
                Top Rated
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
                {topRated.slice(0, 10).map((game) => (
                  <GameCard
                    key={game.universeId}
                    game={game}
                    onSelect={onSelectGame}
                    showPlaying
                  />
                ))}
              </div>
            </section>
          )}

          {upAndComing.length > 0 && (
            <section className="space-y-3.5">
              <h2 className="font-display font-bold text-xl text-neutral-900 dark:text-white">
                Up &amp; Coming
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
                {upAndComing.slice(0, 10).map((game) => (
                  <GameCard
                    key={game.universeId}
                    game={game}
                    onSelect={onSelectGame}
                    showPlaying
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      ) : (
        /* Plus Tab */
        <div className="space-y-4">
          <h1 className="font-display font-bold text-xl text-neutral-900 dark:text-white">
            Featured &amp; Rising Experiences
          </h1>
          {loadingHome ? (
            renderSkeletonGrid('grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4', 8)
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {Array.from(
                new Map(
                  [...upAndComing, ...mostPopular, ...trending].map((g) => [g.universeId, g]),
                ).values(),
              )
                .slice(0, 40)
                .map((game) => (
                  <GameCard
                    key={game.universeId}
                    game={game}
                    onSelect={onSelectGame}
                    showPlaying
                  />
                ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
