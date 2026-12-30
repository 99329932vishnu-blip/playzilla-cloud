import { useState } from 'react';
import { Gamepad2, Heart, Play } from 'lucide-react';
import type { GameDefinition } from '../types/game';
import { buildPath } from '../utils/routing';

interface GameCardProps {
  game: GameDefinition;
  bestScore?: number;
  isFavorite: boolean;
  onPlay: (slug: string) => void;
  onToggleFavorite: (gameId: string) => void;
}

const ACCENT_RING: Record<GameDefinition['accent'], string> = {
  green: 'hover:border-[#22C55E]/55',
  blue: 'hover:border-[#38BDF8]/55',
  yellow: 'hover:border-[#FACC15]/55',
};

export default function GameCard({
  game,
  bestScore = 0,
  isFavorite,
  onPlay,
  onToggleFavorite,
}: GameCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const gameHref = buildPath({ page: 'game', slug: game.slug });

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
      return;
    }
    e.preventDefault();
    onPlay(game.slug);
  };

  return (
    <article
      className={`group flex flex-col overflow-hidden rounded-xl border border-white/10 bg-[#10151F] transition-all duration-200 hover:-translate-y-0.5 ${ACCENT_RING[game.accent]}`}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#151D2B]">
        <a
          href={gameHref}
          onClick={handleLinkClick}
          className="block h-full w-full text-left"
          aria-label={`Play ${game.title}`}
        >
          {!imgFailed && game.thumbnail ? (
            <img
              src={game.thumbnail}
              alt={`${game.title} — ${game.category} browser game`}
              referrerPolicy="no-referrer"
              loading="lazy"
              decoding="async"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#132033] via-[#0F172A] to-[#0B1220] px-4 text-center">
              <Gamepad2 className="h-9 w-9 text-[#38BDF8]/80" aria-hidden="true" />
              <span className="mt-2 font-display text-base font-semibold text-[#E2E8F0]">
                {game.title}
              </span>
            </div>
          )}

          {/* Subtle play scrim on hover */}
          <div className="absolute inset-0 flex items-center justify-center bg-[#090C12]/45 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#22C55E] px-4 py-2 text-xs font-bold text-[#052E16]">
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              <span>Play</span>
            </span>
          </div>
        </a>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(game.id);
          }}
          className="absolute right-2.5 top-2.5 flex h-9 w-9 items-center justify-center rounded-lg bg-[#090C12]/78 text-[#E2E8F0] hover:text-[#FACC15] transition-colors cursor-pointer"
          aria-label={isFavorite ? `Remove ${game.title} from favorites` : `Save ${game.title} to favorites`}
        >
          <Heart
            className={`h-4 w-4 ${isFavorite ? 'fill-[#FACC15] text-[#FACC15]' : ''}`}
            aria-hidden="true"
          />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
          <span
            className={
              game.accent === 'green'
                ? 'text-[#4ADE80]'
                : game.accent === 'blue'
                  ? 'text-[#38BDF8]'
                  : 'text-[#FACC15]'
            }
          >
            {game.category}
          </span>
          <span aria-hidden="true">·</span>
          <span>{game.engineLabel}</span>
          {game.isNew && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#F8FAFC]">New</span>
            </>
          )}
        </div>

        <a
          href={gameHref}
          onClick={handleLinkClick}
          className="mt-1.5 text-left font-display text-lg font-bold text-[#F8FAFC] hover:text-[#4ADE80] transition-colors"
        >
          {game.title}
        </a>

        <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-[#94A3B8]">
          {game.tagline}
        </p>

        <div className="mt-auto flex items-center justify-between pt-4 text-xs tabular-nums text-[#64748B]">
          <span>
            {bestScore > 0
              ? `Best ${bestScore.toLocaleString()}`
              : game.isCustom
                ? 'Custom HTML5 Game'
                : `${game.category} Game`}
          </span>
          <a
            href={gameHref}
            onClick={handleLinkClick}
            className="font-semibold text-[#38BDF8] hover:text-[#7DD3FC] transition-colors"
          >
            Launch →
          </a>
        </div>
      </div>
    </article>
  );
}
