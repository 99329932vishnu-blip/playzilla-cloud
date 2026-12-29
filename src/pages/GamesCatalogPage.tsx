import { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import {
  GAME_CATEGORIES,
  type AppRoute,
  type GameCategory,
  type GameDefinition,
} from '../types/game';
import GameCard from '../components/GameCard';

interface GamesCatalogPageProps {
  games: GameDefinition[];
  initialCategory?: GameCategory | 'All';
  initialQuery?: string;
  highScores: Record<string, number>;
  favorites: string[];
  onNavigate: (next: AppRoute) => void;
  onToggleFavorite: (gameId: string) => void;
}

type FilterOption = GameCategory | 'All' | 'Saved';
type SortOption = 'popular' | 'newest' | 'title';

export default function GamesCatalogPage({
  games,
  initialCategory = 'All',
  initialQuery = '',
  highScores,
  favorites,
  onNavigate,
  onToggleFavorite,
}: GamesCatalogPageProps) {
  const [category, setCategory] = useState<FilterOption>(initialCategory);
  const [query, setQuery] = useState(initialQuery);
  const [sortBy, setSortBy] = useState<SortOption>('popular');

  useEffect(() => {
    setCategory(initialCategory);
  }, [initialCategory]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = games.filter((g) => {
      const catOk =
        category === 'All'
          ? true
          : category === 'Saved'
            ? favorites.includes(g.id)
            : g.category === category;
      const qOk =
        !q ||
        g.title.toLowerCase().includes(q) ||
        g.tagline.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q) ||
        g.tags.some((t) => t.toLowerCase().includes(q));
      return catOk && qOk;
    });

    if (sortBy === 'newest') {
      return [...list].sort((a, b) => b.releaseDate.localeCompare(a.releaseDate));
    }
    if (sortBy === 'title') {
      return [...list].sort((a, b) => a.title.localeCompare(b.title));
    }
    return [...list].sort((a, b) => Number(b.isPopular) - Number(a.isPopular));
  }, [games, category, query, sortBy, favorites]);

  const tabs: FilterOption[] = ['All', ...GAME_CATEGORIES, 'Saved'];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#F8FAFC] sm:text-4xl">
          {category === 'All'
            ? 'All Games'
            : category === 'Saved'
              ? 'Saved Games'
              : `${category} Games`}
        </h1>
        <p className="mt-2 text-sm text-[#94A3B8]">
          Browse our full collection of lightweight Three.js 3D and HTML5 browser games.
        </p>
      </div>

      {/* Controls */}
      <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-sm">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search titles or genres..."
            className="h-11 w-full rounded-lg border border-white/12 bg-[#10151F] pl-10 pr-4 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:border-[#38BDF8] focus:outline-none"
            aria-label="Search games catalog"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap items-center gap-1 rounded-lg border border-white/10 bg-[#10151F] p-1">
            {tabs.map((tab) => {
              const active = category === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setCategory(tab)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#22C55E] text-[#052E16]'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  {tab === 'Saved' ? `Saved (${favorites.length})` : tab}
                </button>
              );
            })}
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="h-10 rounded-lg border border-white/12 bg-[#10151F] px-3 text-xs font-medium text-[#E2E8F0] focus:border-[#38BDF8] focus:outline-none cursor-pointer"
            aria-label="Sort games"
          >
            <option value="popular">Sort: Popular</option>
            <option value="newest">Sort: Newest</option>
            <option value="title">Sort: A–Z</option>
          </select>
        </div>
      </div>

      {/* Results Grid */}
      {filtered.length === 0 ? (
        <div className="mt-10 rounded-xl border border-white/10 bg-[#10151F] px-6 py-16 text-center">
          <h2 className="font-display text-xl font-bold text-[#F8FAFC]">No games found</h2>
          <p className="mt-2 text-sm text-[#94A3B8]">
            {category === 'Saved'
              ? 'Click the heart icon on any game card to save it here for quick access.'
              : 'Try adjusting your search query or switching to a different category.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setCategory('All');
              setQuery('');
            }}
            className="mt-5 rounded-lg bg-[#38BDF8] px-4 py-2 text-xs font-bold text-[#082F49] hover:bg-[#7DD3FC] transition-colors cursor-pointer"
          >
            Show All Games
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((game) => (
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
    </div>
  );
}
