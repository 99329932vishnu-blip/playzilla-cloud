import { useMemo, useState } from 'react';
import { ArrowRight, Play, Search, Smartphone, Zap, Feather } from 'lucide-react';
import {
  GAME_CATEGORIES,
  type AppRoute,
  type GameCategory,
  type GameDefinition,
} from '../types/game';
import GameCard from '../components/GameCard';
import { buildPath, handleInternalLinkClick } from '../utils/routing';

interface HomePageProps {
  games: GameDefinition[];
  highScores: Record<string, number>;
  favorites: string[];
  onNavigate: (next: AppRoute) => void;
  onToggleFavorite: (gameId: string) => void;
}

export default function HomePage({
  games,
  highScores,
  favorites,
  onNavigate,
  onToggleFavorite,
}: HomePageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<GameCategory | 'All'>('All');

  const featuredGame = useMemo(
    () => games.find((g) => g.isFeatured) || games[0],
    [games],
  );

  const isFiltering = searchQuery.trim().length > 0 || selectedCategory !== 'All';

  const filteredGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return games.filter((g) => {
      const catOk = selectedCategory === 'All' || g.category === selectedCategory;
      const queryOk =
        !q ||
        g.title.toLowerCase().includes(q) ||
        g.tagline.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q) ||
        g.tags.some((t) => t.toLowerCase().includes(q));
      return catOk && queryOk;
    });
  }, [games, searchQuery, selectedCategory]);

  const popularGames = useMemo(
    () => games.filter((g) => g.isPopular).slice(0, 6),
    [games],
  );

  const newGames = useMemo(() => {
    const shownIds = new Set(popularGames.map((g) => g.id));
    return games.filter((g) => !shownIds.has(g.id)).slice(0, 6);
  }, [games, popularGames]);

  return (
    <div className="pb-6">
      {/* Hero Section featuring the latest flagship game */}
      {featuredGame && (
        <section className="relative overflow-hidden border-b border-white/10 bg-[#0B101A]">
          <div className="relative mx-auto max-w-7xl">
            <div className="relative min-h-[420px] sm:min-h-[490px] lg:min-h-[540px] flex items-end lg:items-center">
              <img
                src={featuredGame.heroImage || featuredGame.thumbnail}
                alt={`${featuredGame.title} — featured ${featuredGame.category} game on PLAYZILLA`}
                referrerPolicy="no-referrer"
                fetchPriority="high"
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover object-center"
              />
              {/* Measured contrast scrim for crisp WCAG AA legibility */}
              <div
                className="absolute inset-0 bg-gradient-to-r from-[#090C12] via-[#090C12]/82 to-[#090C12]/20"
                aria-hidden="true"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-[#090C12] via-transparent to-[#090C12]/35"
                aria-hidden="true"
              />

              <div className="relative z-10 w-full px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
                <div className="max-w-xl">
                  <p className="text-sm font-medium text-[#4ADE80]">
                    Featured Release · {featuredGame.category} · {featuredGame.engineLabel}
                  </p>
                  <h1 className="mt-3 font-display text-4xl font-bold tracking-tight text-[#F8FAFC] sm:text-5xl lg:text-6xl leading-[1.06]">
                    {featuredGame.title}
                  </h1>
                  <p className="mt-4 max-w-lg text-base leading-relaxed text-[#CBD5E1]">
                    {featuredGame.description}
                  </p>

                  <div className="mt-7 flex flex-wrap items-center gap-3">
                    <a
                      href={buildPath({ page: 'game', slug: featuredGame.slug })}
                      onClick={(e) =>
                        handleInternalLinkClick(
                          e,
                          { page: 'game', slug: featuredGame.slug },
                          onNavigate,
                        )
                      }
                      className="inline-flex h-12 items-center gap-2 rounded-lg bg-[#22C55E] px-6 text-sm font-bold text-[#052E16] hover:bg-[#4ADE80] transition-colors whitespace-nowrap shrink-0"
                    >
                      <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                      <span>Play {featuredGame.title}</span>
                    </a>
                    <a
                      href="/games/"
                      onClick={(e) =>
                        handleInternalLinkClick(e, { page: 'games', category: 'All' }, onNavigate)
                      }
                      className="inline-flex h-12 items-center gap-2 rounded-lg border border-white/20 bg-[#090C12]/65 px-5 text-sm font-semibold text-[#F8FAFC] hover:border-[#38BDF8]/60 hover:text-[#38BDF8] transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>Browse All Games</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Search & Category Filter Toolbar */}
      <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-sm">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search games by title or genre..."
              className="h-11 w-full rounded-lg border border-white/12 bg-[#10151F] pl-10 pr-4 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:border-[#38BDF8] focus:outline-none"
              aria-label="Search games"
            />
          </div>

          <div
            className="flex flex-wrap items-center gap-1.5 rounded-lg bg-[#10151F] p-1 border border-white/10"
            role="tablist"
            aria-label="Filter games by category"
          >
            {(['All', ...GAME_CATEGORIES] as const).map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#38BDF8] text-[#082F49]'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Live Search / Filter Results OR Curated Sections */}
      {isFiltering ? (
        <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold text-[#F8FAFC]">
              {selectedCategory === 'All' ? 'Search Results' : `${selectedCategory} Games`}
              <span className="ml-2 text-sm font-sans font-normal text-[#64748B] tabular-nums">
                ({filteredGames.length})
              </span>
            </h2>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All');
              }}
              className="text-xs font-semibold text-[#38BDF8] hover:text-[#7DD3FC] cursor-pointer"
            >
              Clear Filters
            </button>
          </div>

          {filteredGames.length === 0 ? (
            <div className="mt-8 rounded-xl border border-white/10 bg-[#10151F] px-6 py-12 text-center">
              <p className="font-display text-xl font-bold text-[#F1F5F9]">No matching games found</p>
              <p className="mt-2 text-sm text-[#94A3B8]">
                Try another keyword or clear your active category filter.
              </p>
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filteredGames.map((game) => (
                <GameCard
                  key={game.id}
                  game={game}
                  bestScore={highScores[game.id] ?? 0}
                  isFavorite={favorites.includes(game.id)}
                  onPlay={(slug) => onNavigate({ page: 'game', slug })}
                  onToggleFavorite={onToggleFavorite}
                />
              ))}
            </div>
          )}
        </section>
      ) : (
        <>
          {/* Popular Games */}
          <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#F8FAFC] sm:text-3xl">
                  Popular Games
                </h2>
                <p className="mt-1 text-sm text-[#94A3B8]">
                  Top browser titles played right now with zero downloads.
                </p>
              </div>
              <a
                href="/games/"
                onClick={(e) =>
                  handleInternalLinkClick(e, { page: 'games', category: 'All' }, onNavigate)
                }
                className="text-sm font-semibold text-[#38BDF8] hover:text-[#7DD3FC] transition-colors whitespace-nowrap shrink-0"
              >
                View All →
              </a>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {popularGames.map((game) => (
                <GameCard
                  key={game.id}
                  game={game}
                  bestScore={highScores[game.id] ?? 0}
                  isFavorite={favorites.includes(game.id)}
                  onPlay={(slug) => onNavigate({ page: 'game', slug })}
                  onToggleFavorite={onToggleFavorite}
                />
              ))}
            </div>
          </section>

          {/* More Games (New & Additional Releases — deduplicated from Popular) */}
          {newGames.length > 0 && (
            <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#F8FAFC] sm:text-3xl">
                    New &amp; Featured Additions
                  </h2>
                  <p className="mt-1 text-sm text-[#94A3B8]">
                    More playable titles across Puzzle and Arcade with no repeats.
                  </p>
                </div>
                <a
                  href="/games/"
                  onClick={(e) =>
                    handleInternalLinkClick(e, { page: 'games', category: 'All' }, onNavigate)
                  }
                  className="text-sm font-semibold text-[#4ADE80] hover:text-[#86EFAC] transition-colors whitespace-nowrap shrink-0"
                >
                  Explore Catalog →
                </a>
              </div>

              <div
                className={`mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 ${
                  newGames.length === 3 ? 'lg:grid-cols-3' : newGames.length >= 4 ? 'lg:grid-cols-4' : ''
                }`}
              >
                {newGames.map((game) => (
                  <GameCard
                    key={game.id}
                    game={game}
                    bestScore={highScores[game.id] ?? 0}
                    isFavorite={favorites.includes(game.id)}
                    onPlay={(slug) => onNavigate({ page: 'game', slug })}
                    onToggleFavorite={onToggleFavorite}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Platform Value Strip */}
          <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-6 border-t border-white/10 pt-12 md:grid-cols-3">
              <div className="flex flex-col gap-2">
                <Zap className="h-5 w-5 text-[#22C55E]" aria-hidden="true" />
                <h3 className="font-display text-lg font-bold text-[#F8FAFC]">
                  Instant Browser Play
                </h3>
                <p className="text-sm leading-relaxed text-[#94A3B8]">
                  Every game lazy-loads only when opened so the homepage stays snappy and playable in seconds.
                </p>
              </div>
              <div className="flex flex-col gap-2">
                <Feather className="h-5 w-5 text-[#38BDF8]" aria-hidden="true" />
                <h3 className="font-display text-lg font-bold text-[#F8FAFC]">
                  Built for Low-End Hardware
                </h3>
                <p className="text-sm leading-relaxed text-[#94A3B8]">
                  Procedural 3D graphics, instanced scenery, and adaptive pixel ratios keep frame rates smooth without heavy textures.
                </p>
              </div>
              <div className="flex flex-col gap-2">
                <Smartphone className="h-5 w-5 text-[#FACC15]" aria-hidden="true" />
                <h3 className="font-display text-lg font-bold text-[#F8FAFC]">
                  Desktop &amp; Mobile Controls
                </h3>
                <p className="text-sm leading-relaxed text-[#94A3B8]">
                  Play seamlessly with keyboard shortcuts, mouse dragging, swipe gestures, or touch controls.
                </p>
              </div>
            </div>
          </section>

          {/* Practical Browser Gaming Guide */}
          <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
            <div className="border-t border-white/10 pt-12">
              <h2 className="font-display text-2xl font-bold text-[#F8FAFC] sm:text-3xl">
                How PLAYZILLA Browser Games Work
              </h2>
              <p className="mt-2 max-w-[74ch] text-sm leading-relaxed text-[#94A3B8]">
                Every built-in game runs directly inside your web browser using standard web technologies—no installers, plugins, or accounts required.
              </p>

              <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                <div className="rounded-xl border border-white/10 bg-[#10151F] p-5">
                  <h3 className="font-display text-base font-bold text-[#F8FAFC]">
                    On-Demand Engines
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1]">
                    3D titles (<span className="text-[#E2E8F0]">Neon Drift 3D</span> and{' '}
                    <span className="text-[#E2E8F0]">Turbo Apex</span>) use Three.js WebGL with
                    procedural textures. Arcade and puzzle titles use lightweight HTML5 2D Canvas or
                    DOM grids, and each game downloads only when you open it.
                  </p>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#10151F] p-5">
                  <h3 className="font-display text-base font-bold text-[#F8FAFC]">
                    Controls &amp; Mobile Play
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1]">
                    Desktop players can use arrow keys, WASD, Space, or mouse controls alongside
                    Fullscreen and Mute buttons. On phones and tablets, games adapt with swipe
                    steering, on-screen buttons, tap zones, or touch dragging.
                  </p>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#10151F] p-5">
                  <h3 className="font-display text-base font-bold text-[#F8FAFC]">
                    Performance &amp; Saved Scores
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1]">
                    If a 3D game feels slow on an older device, switch its graphics preset to{' '}
                    <span className="font-mono text-xs text-[#38BDF8]">LOW</span> or close extra
                    tabs. Personal best scores, favorites, and audio settings stay in your
                    browser&apos;s <code className="font-mono text-xs text-[#38BDF8]">localStorage</code>{' '}
                    and reset if you clear site data.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Editorial Portal Overview & Direct Game Guide Links */}
          <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
            <div className="rounded-xl border border-white/10 bg-[#10151F] p-6 sm:p-8">
              <h2 className="font-display text-2xl font-bold text-[#F8FAFC]">
                About PLAYZILLA Browser Games
              </h2>
              <p className="mt-3 max-w-[78ch] text-sm leading-relaxed text-[#CBD5E1]">
                PLAYZILLA is an independent online gaming project created by Vaghela Vishnu. Every built-in title runs directly inside modern desktop and mobile browsers without account sign-ups, app store installs, or heavy downloads. Each game page includes the live playable game along with instructions, desktop and mobile controls, gameplay tips, tested compatibility notes, and FAQs.
              </p>
              <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm">
                <a
                  href="/about/"
                  onClick={(e) => handleInternalLinkClick(e, { page: 'about' }, onNavigate)}
                  className="font-medium text-[#38BDF8] hover:text-[#7DD3FC] transition-colors"
                >
                  About PLAYZILLA →
                </a>
                <a
                  href="/privacy/"
                  onClick={(e) => handleInternalLinkClick(e, { page: 'privacy' }, onNavigate)}
                  className="text-[#94A3B8] hover:text-[#F8FAFC] transition-colors"
                >
                  Privacy Policy
                </a>
                <a
                  href="/contact/"
                  onClick={(e) => handleInternalLinkClick(e, { page: 'contact' }, onNavigate)}
                  className="text-[#94A3B8] hover:text-[#F8FAFC] transition-colors"
                >
                  Contact
                </a>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
