import { ThumbsUp, Users } from 'lucide-react';
import type { LiveRobloxGame } from '../types';
import { GameThumbnail } from './GameThumbnail';

interface GameCardProps {
  game: LiveRobloxGame;
  onSelect: (game: LiveRobloxGame) => void;
  showPlaying?: boolean;
}

function formatPlayingCount(count: number): string {
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`;
  if (count >= 1_000) return `${(count / 1_000).toFixed(1)}K`;
  return count.toLocaleString();
}

export function GameCard({ game, onSelect, showPlaying = false }: GameCardProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(game)}
      className="group text-left w-full flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded-xl"
    >
      <div className="relative aspect-[16/9] w-full rounded-xl overflow-hidden bg-neutral-200 dark:bg-[#23252B] border border-neutral-200 dark:border-white/[0.06]">
        <GameThumbnail
          thumbnailUrl={game.thumbnailUrl}
          title={game.name}
          className="transition-transform duration-200 group-hover:scale-[1.03]"
        />
      </div>

      <div className="pt-2 px-0.5 min-w-0 w-full">
        <h3 className="font-display font-semibold text-sm text-neutral-900 dark:text-white leading-snug truncate group-hover:underline">
          {game.name}
        </h3>

        <div className="flex items-center gap-2 text-xs text-neutral-600 dark:text-[#A1A5AE] mt-0.5 tabular-nums truncate">
          <span className="inline-flex items-center gap-1">
            <ThumbsUp className="w-3.5 h-3.5 shrink-0" />
            {game.rating}% Rating
          </span>
          {showPlaying && game.playing > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Users className="w-3.5 h-3.5 shrink-0" />
                {formatPlayingCount(game.playing)}
              </span>
            </>
          )}
        </div>
      </div>
    </button>
  );
}
