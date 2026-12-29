import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Heart,
  Maximize2,
  Minimize2,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { AppRoute, GameDefinition } from '../types/game';
import { GAME_REGISTRY } from '../games/registry';
import GameErrorBoundary from './GameErrorBoundary';
import GameCard from './GameCard';

interface GamePlayerShellProps {
  game: GameDefinition;
  relatedGames: GameDefinition[];
  bestScore: number;
  isFavorite: boolean;
  muted: boolean;
  highScores: Record<string, number>;
  favorites: string[];
  onNavigate: (next: AppRoute) => void;
  onToggleFavorite: (gameId: string) => void;
  onToggleMuted: () => void;
  onScoreSubmit: (gameId: string, score: number) => void;
}

export default function GamePlayerShell({
  game,
  relatedGames,
  bestScore,
  isFavorite,
  muted,
  highScores,
  favorites,
  onNavigate,
  onToggleFavorite,
  onToggleMuted,
  onScoreSubmit,
}: GamePlayerShellProps) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [liveScore, setLiveScore] = useState(0);
  const [iframeLoading, setIframeLoading] = useState(game.sourceType === 'embed');
  const [iframeError, setIframeError] = useState(false);

  useEffect(() => {
    setLiveScore(0);
    setReloadKey((k) => k + 1);
    setIframeLoading(game.sourceType === 'embed');
    setIframeError(false);
  }, [game.id, game.sourceType]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    const el = viewportRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen unavailable in some sandboxed iframe contexts
    }
  }, []);

  const bestScoreRef = useRef(bestScore);
  const onScoreSubmitRef = useRef(onScoreSubmit);
  const gameIdRef = useRef(game.id);

  useEffect(() => {
    bestScoreRef.current = bestScore;
  }, [bestScore]);

  useEffect(() => {
    onScoreSubmitRef.current = onScoreSubmit;
  }, [onScoreSubmit]);

  useEffect(() => {
    gameIdRef.current = game.id;
  }, [game.id]);

  const handleScoreChange = useCallback((s: number) => {
    setLiveScore(s);
    if (s > bestScoreRef.current) {
      bestScoreRef.current = s;
      onScoreSubmitRef.current(gameIdRef.current, s);
    }
  }, []);

  const handleGameOver = useCallback((s: number) => {
    setLiveScore(s);
    if (s > bestScoreRef.current) {
      bestScoreRef.current = s;
    }
    onScoreSubmitRef.current(gameIdRef.current, s);
  }, []);

  const LazyGameComponent =
    game.sourceType === 'builtin' && game.componentKey
      ? GAME_REGISTRY[game.componentKey]
      : null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <button
        type="button"
        onClick={() => onNavigate({ page: 'games', category: 'All' })}
        className="inline-flex items-center gap-2 text-sm text-[#94A3B8] hover:text-[#F8FAFC] transition-colors cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to Games</span>
      </button>

      {/* Title & Action Bar */}
      <div className="mt-4 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
            <span className="text-[#4ADE80] font-medium">{game.category}</span>
            <span aria-hidden="true">·</span>
            <span>{game.engineLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{game.deviceSupport}</span>
          </div>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#F8FAFC] sm:text-4xl">
            {game.title}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleFavorite(game.id)}
            className={`inline-flex h-10 items-center gap-1.5 rounded-lg border px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isFavorite
                ? 'border-[#FACC15]/50 bg-[#FACC15]/10 text-[#FACC15]'
                : 'border-white/12 bg-[#10151F] text-[#E2E8F0] hover:border-white/25'
            }`}
          >
            <Heart className={`h-4 w-4 ${isFavorite ? 'fill-[#FACC15]' : ''}`} aria-hidden="true" />
            <span>{isFavorite ? 'Saved' : 'Save'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleMuted}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-white/12 bg-[#10151F] px-3.5 text-xs font-semibold text-[#E2E8F0] hover:border-white/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            aria-label={muted ? 'Unmute game audio' : 'Mute game audio'}
          >
            {muted ? <VolumeX className="h-4 w-4 text-[#94A3B8]" /> : <Volume2 className="h-4 w-4 text-[#38BDF8]" />}
            <span>{muted ? 'Muted' : 'Sound'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIframeLoading(game.sourceType === 'embed');
              setIframeError(false);
              setReloadKey((k) => k + 1);
            }}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-white/12 bg-[#10151F] px-3.5 text-xs font-semibold text-[#E2E8F0] hover:border-white/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Reload</span>
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#22C55E] px-4 text-xs font-bold text-[#052E16] hover:bg-[#4ADE80] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isFullscreen ? (
              <Minimize2 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Maximize2 className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}</span>
          </button>
        </div>
      </div>

      {/* Playable Game Viewport */}
      <div
        ref={viewportRef}
        className={`relative mt-5 w-full overflow-hidden rounded-xl border border-white/12 bg-[#090C12] ${
          isFullscreen ? 'h-screen w-screen rounded-none border-none' : 'aspect-[16/10] sm:aspect-[16/9] min-h-[420px]'
        }`}
      >
        <GameErrorBoundary
          key={reloadKey}
          gameTitle={game.title}
          onReset={() => setReloadKey((k) => k + 1)}
        >
          {LazyGameComponent ? (
            <Suspense
              fallback={
                <div className="flex h-full w-full flex-col items-center justify-center bg-[#090C12] px-6 text-center">
                  <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#22C55E] border-t-transparent" />
                  <p className="mt-4 font-display text-lg font-semibold text-[#F1F5F9]">
                    Loading {game.title}
                  </p>
                  <p className="mt-1 text-xs text-[#94A3B8]">
                    Initializing assets on demand for faster browsing.
                  </p>
                </div>
              }
            >
              <LazyGameComponent
                onScoreChange={handleScoreChange}
                onGameOver={handleGameOver}
                bestScore={bestScore}
                muted={muted}
                onRequestFullscreen={toggleFullscreen}
              />
            </Suspense>
          ) : game.embedUrl ? (
            <div className="relative h-full w-full bg-[#090C12]">
              {iframeLoading && !iframeError && (
                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#090C12]">
                  <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#38BDF8] border-t-transparent" />
                  <p className="mt-3 text-sm text-[#94A3B8]">Loading external HTML5 game...</p>
                </div>
              )}
              {iframeError ? (
                <div className="flex h-full flex-col items-center justify-center px-6 text-center">
                  <p className="font-display text-xl font-bold text-[#F8FAFC]">
                    Unable to embed game URL
                  </p>
                  <p className="mt-2 max-w-md text-sm text-[#94A3B8]">
                    This host may block embedding inside an iframe. Verify the URL in Game Studio.
                  </p>
                </div>
              ) : (
                <iframe
                  key={`${game.id}-${reloadKey}`}
                  src={game.embedUrl}
                  title={game.title}
                  className="h-full w-full border-0"
                  sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-popups"
                  allow="fullscreen; gamepad"
                  onLoad={() => setIframeLoading(false)}
                  onError={() => {
                    setIframeLoading(false);
                    setIframeError(true);
                  }}
                />
              )}
            </div>
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center px-6 text-center">
              <p className="font-display text-xl font-bold text-[#F8FAFC]">Game source not configured</p>
              <p className="mt-2 text-sm text-[#94A3B8]">
                Update this entry in Game Studio to attach an HTML5 game URL.
              </p>
            </div>
          )}
        </GameErrorBoundary>
      </div>

      {/* Details, Instructions & Controls Grid */}
      <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-8">
          <section>
            <h2 className="font-display text-2xl font-bold text-[#F8FAFC]">About {game.title}</h2>
            <p className="mt-3 max-w-[70ch] text-base leading-relaxed text-[#CBD5E1]">
              {game.description}
            </p>
          </section>

          <section className="border-t border-white/10 pt-8">
            <h2 className="font-display text-2xl font-bold text-[#F8FAFC]">How to Play</h2>
            <ol className="mt-4 space-y-3 text-sm leading-relaxed text-[#CBD5E1]">
              {game.instructions.map((step, i) => (
                <li key={i} className="flex gap-3">
                  <span className="font-mono text-xs font-bold text-[#22C55E] pt-0.5 tabular-nums">
                    0{i + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="space-y-6">
          <div className="rounded-xl border border-white/10 bg-[#10151F] p-5">
            <h3 className="font-display text-lg font-bold text-[#F8FAFC]">Your Record</h3>
            <div className="mt-4 grid grid-cols-2 gap-4">
              <div>
                <div className="text-xs text-[#94A3B8]">Best Score</div>
                <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#FACC15]">
                  {bestScore.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#94A3B8]">Current Run</div>
                <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#38BDF8]">
                  {liveScore.toLocaleString()}
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#10151F] p-5">
            <h3 className="font-display text-lg font-bold text-[#F8FAFC]">Controls</h3>
            <dl className="mt-4 divide-y divide-white/8 text-sm">
              {game.controls.map((ctrl) => (
                <div key={ctrl.keys} className="flex items-center justify-between gap-4 py-2.5">
                  <dt className="font-mono text-xs text-[#E2E8F0]">{ctrl.keys}</dt>
                  <dd className="text-right text-xs text-[#94A3B8]">{ctrl.action}</dd>
                </div>
              ))}
            </dl>
          </div>
        </aside>
      </div>

      {/* Related Games */}
      {relatedGames.length > 0 && (
        <section className="mt-16 border-t border-white/10 pt-10">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold text-[#F8FAFC]">More Games to Play</h2>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'games', category: 'All' })}
              className="text-sm font-medium text-[#38BDF8] hover:text-[#7DD3FC] transition-colors cursor-pointer"
            >
              Browse All →
            </button>
          </div>
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {relatedGames.map((rel) => (
              <GameCard
                key={rel.id}
                game={rel}
                bestScore={highScores[rel.id] ?? 0}
                isFavorite={favorites.includes(rel.id)}
                onPlay={(slug) => onNavigate({ page: 'game', slug })}
                onToggleFavorite={onToggleFavorite}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
