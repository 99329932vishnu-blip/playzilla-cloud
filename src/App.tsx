import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';
import { DEFAULT_GAMES } from './data/defaultGames';
import type { AppRoute, GameDefinition } from './types/game';
import {
  getFavorites,
  getHighScores,
  getMutedPreference,
  loadCustomGames,
  loadHiddenGameIds,
  markRecentlyPlayed,
  recordGameHighScore,
  saveCustomGames,
  saveHiddenGameIds,
  setMutedPreference,
  toggleFavorite,
} from './utils/storage';
import { buildPath, parseCurrentLocation } from './utils/routing';
import { syncDocumentSeo } from './utils/seo';

const GamePlayerShell = lazy(() => import('./components/GamePlayerShell'));
const GamesCatalogPage = lazy(() => import('./pages/GamesCatalogPage'));
const AdminPage = lazy(() => import('./pages/AdminPage'));
const AdminAuthGate = lazy(() => import('./components/AdminAuthGate'));
const AboutPage = lazy(() =>
  import('./pages/InfoPages').then((m) => ({ default: m.AboutPage })),
);
const ContactPage = lazy(() =>
  import('./pages/InfoPages').then((m) => ({ default: m.ContactPage })),
);
const PrivacyPage = lazy(() =>
  import('./pages/InfoPages').then((m) => ({ default: m.PrivacyPage })),
);
const TermsPage = lazy(() =>
  import('./pages/InfoPages').then((m) => ({ default: m.TermsPage })),
);
const CopyrightPolicyPage = lazy(() =>
  import('./pages/LegalPages').then((m) => ({ default: m.CopyrightPolicyPage })),
);
const DisclaimerPage = lazy(() =>
  import('./pages/LegalPages').then((m) => ({ default: m.DisclaimerPage })),
);
const DmcaPolicyPage = lazy(() =>
  import('./pages/LegalPages').then((m) => ({ default: m.DmcaPolicyPage })),
);
const ThirdPartyPolicyPage = lazy(() =>
  import('./pages/LegalPages').then((m) => ({ default: m.ThirdPartyPolicyPage })),
);

function RouteLoadingFallback() {
  return (
    <div className="flex min-h-[320px] flex-col items-center justify-center px-4 py-16 text-center">
      <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#38BDF8] border-t-transparent" />
      <p className="mt-3 text-sm text-[#94A3B8]">Loading page...</p>
    </div>
  );
}

function GamePlayerLoadingFallback() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="h-4 w-40 rounded bg-white/5" aria-hidden="true" />
      <div className="mt-5 flex min-h-[420px] aspect-[16/10] sm:aspect-[16/9] w-full flex-col items-center justify-center rounded-xl border border-white/10 bg-[#0D121D] px-4 text-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#22C55E] border-t-transparent" />
        <p className="mt-3 text-sm text-[#94A3B8]">Loading game...</p>
      </div>
    </div>
  );
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() => parseCurrentLocation().route);
  const [customGames, setCustomGames] = useState<GameDefinition[]>(() => loadCustomGames());
  const [hiddenIds, setHiddenIds] = useState<string[]>(() => loadHiddenGameIds());
  const [highScores, setHighScores] = useState<Record<string, number>>(() => getHighScores());
  const [favorites, setFavorites] = useState<string[]>(() => getFavorites());
  const [muted, setMuted] = useState<boolean>(() => getMutedPreference());

  // Migrate legacy `#/...` hash links seamlessly to clean crawlable URLs on first load
  useEffect(() => {
    const initial = parseCurrentLocation();
    if (initial.legacyHash) {
      window.history.replaceState(null, '', buildPath(initial.route));
      setRoute(initial.route);
    }
  }, []);

  useEffect(() => {
    const onPopOrHash = () => {
      const parsed = parseCurrentLocation();
      if (parsed.legacyHash) {
        window.history.replaceState(null, '', buildPath(parsed.route));
      }
      setRoute(parsed.route);
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('popstate', onPopOrHash);
    window.addEventListener('hashchange', onPopOrHash);
    return () => {
      window.removeEventListener('popstate', onPopOrHash);
      window.removeEventListener('hashchange', onPopOrHash);
    };
  }, []);

  const navigate = useCallback((next: AppRoute) => {
    const nextPath = buildPath(next);
    const currentPath = window.location.pathname + window.location.search;
    if (currentPath !== nextPath || window.location.hash) {
      window.history.pushState(null, '', nextPath);
    }
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const visibleGames = useMemo(() => {
    const hiddenSet = new Set(hiddenIds);
    const list: GameDefinition[] = [];
    for (const g of customGames) {
      if (!hiddenSet.has(g.id)) list.push(g);
    }
    for (const g of DEFAULT_GAMES) {
      if (!hiddenSet.has(g.id)) list.push(g);
    }
    return list;
  }, [customGames, hiddenIds]);

  const activeGame = useMemo(() => {
    if (route.page !== 'game') return null;
    return visibleGames.find((g) => g.slug === route.slug) || null;
  }, [route, visibleGames]);

  useEffect(() => {
    if (activeGame) {
      markRecentlyPlayed(activeGame.id);
    }
  }, [activeGame]);

  useEffect(() => {
    syncDocumentSeo(route, activeGame);
  }, [route, activeGame]);

  const relatedGames = useMemo(() => {
    if (!activeGame) return [];
    const sameCategory = visibleGames.filter(
      (g) => g.id !== activeGame.id && g.category === activeGame.category,
    );
    const others = visibleGames.filter(
      (g) => g.id !== activeGame.id && g.category !== activeGame.category,
    );
    return [...sameCategory, ...others].slice(0, 3);
  }, [activeGame, visibleGames]);

  const handleToggleFavorite = useCallback((gameId: string) => {
    const next = toggleFavorite(gameId);
    setFavorites(next);
  }, []);

  const handleToggleMuted = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      setMutedPreference(next);
      return next;
    });
  }, []);

  const handleScoreSubmit = useCallback((gameId: string, score: number) => {
    const best = recordGameHighScore(gameId, score);
    setHighScores((prev) => (prev[gameId] === best ? prev : { ...prev, [gameId]: best }));
  }, []);

  const handleAddCustomGame = useCallback((game: GameDefinition) => {
    setCustomGames((prev) => {
      const next = [game, ...prev];
      saveCustomGames(next);
      return next;
    });
  }, []);

  const handleDeleteCustomGame = useCallback((id: string) => {
    setCustomGames((prev) => {
      const next = prev.filter((g) => g.id !== id);
      saveCustomGames(next);
      return next;
    });
  }, []);

  const handleToggleHideGame = useCallback((id: string) => {
    setHiddenIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      saveHiddenGameIds(next);
      return next;
    });
  }, []);

  const handleResetCatalog = useCallback(() => {
    setHiddenIds([]);
    saveHiddenGameIds([]);
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-[#090C12] text-[#F1F5F9]">
      <Navbar route={route} onNavigate={navigate} />

      <main className="flex-1">
        {route.page === 'home' && (
          <HomePage
            games={visibleGames}
            highScores={highScores}
            favorites={favorites}
            onNavigate={navigate}
            onToggleFavorite={handleToggleFavorite}
          />
        )}

        {route.page === 'games' && (
          <Suspense fallback={<RouteLoadingFallback />}>
            <GamesCatalogPage
              games={visibleGames}
              initialCategory={route.category || 'All'}
              initialQuery={route.query || ''}
              highScores={highScores}
              favorites={favorites}
              onNavigate={navigate}
              onToggleFavorite={handleToggleFavorite}
            />
          </Suspense>
        )}

        {route.page === 'game' && activeGame && (
          <Suspense fallback={<GamePlayerLoadingFallback />}>
            <GamePlayerShell
              game={activeGame}
              relatedGames={relatedGames}
              bestScore={highScores[activeGame.id] ?? 0}
              isFavorite={favorites.includes(activeGame.id)}
              muted={muted}
              highScores={highScores}
              favorites={favorites}
              onNavigate={navigate}
              onToggleFavorite={handleToggleFavorite}
              onToggleMuted={handleToggleMuted}
              onScoreSubmit={handleScoreSubmit}
            />
          </Suspense>
        )}

        {route.page === 'game' && !activeGame && (
          <div className="mx-auto max-w-xl px-4 py-24 text-center">
            <h1 className="font-display text-3xl font-bold text-[#F8FAFC]">Game Not Found</h1>
            <p className="mt-3 text-sm text-[#94A3B8]">
              This game may have been hidden or removed from the catalog.
            </p>
            <a
              href="/games/"
              onClick={(e) => {
                e.preventDefault();
                navigate({ page: 'games', category: 'All' });
              }}
              className="mt-6 inline-block rounded-lg bg-[#22C55E] px-5 py-2.5 text-sm font-bold text-[#052E16]"
            >
              Browse All Games
            </a>
          </div>
        )}

        {route.page === 'admin' && (
          <Suspense fallback={<RouteLoadingFallback />}>
            <AdminAuthGate onNavigate={navigate}>
              {(onSignOut) => (
                <Suspense fallback={<RouteLoadingFallback />}>
                  <AdminPage
                    games={visibleGames}
                    customGames={customGames}
                    hiddenIds={hiddenIds}
                    onAddCustomGame={handleAddCustomGame}
                    onDeleteCustomGame={handleDeleteCustomGame}
                    onToggleHideGame={handleToggleHideGame}
                    onResetCatalog={handleResetCatalog}
                    onNavigate={navigate}
                    onSignOut={onSignOut}
                  />
                </Suspense>
              )}
            </AdminAuthGate>
          </Suspense>
        )}

        {(route.page === 'about' ||
          route.page === 'contact' ||
          route.page === 'privacy' ||
          route.page === 'terms' ||
          route.page === 'copyright' ||
          route.page === 'disclaimer' ||
          route.page === 'dmca' ||
          route.page === 'third-party') && (
          <Suspense fallback={<RouteLoadingFallback />}>
            {route.page === 'about' && <AboutPage onNavigate={navigate} />}
            {route.page === 'contact' && <ContactPage />}
            {route.page === 'privacy' && <PrivacyPage onNavigate={navigate} />}
            {route.page === 'terms' && <TermsPage onNavigate={navigate} />}
            {route.page === 'copyright' && <CopyrightPolicyPage onNavigate={navigate} />}
            {route.page === 'disclaimer' && <DisclaimerPage onNavigate={navigate} />}
            {route.page === 'dmca' && <DmcaPolicyPage onNavigate={navigate} />}
            {route.page === 'third-party' && <ThirdPartyPolicyPage onNavigate={navigate} />}
          </Suspense>
        )}
      </main>

      <Footer onNavigate={navigate} />
    </div>
  );
}
