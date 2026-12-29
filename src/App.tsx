import { useCallback, useEffect, useMemo, useState } from 'react';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import GamePlayerShell from './components/GamePlayerShell';
import HomePage from './pages/HomePage';
import GamesCatalogPage from './pages/GamesCatalogPage';
import AdminPage from './pages/AdminPage';
import { AboutPage, ContactPage, PrivacyPage, TermsPage } from './pages/InfoPages';
import {
  CopyrightPolicyPage,
  DisclaimerPage,
  DmcaPolicyPage,
  ThirdPartyPolicyPage,
} from './pages/LegalPages';
import { DEFAULT_GAMES } from './data/defaultGames';
import {
  GAME_CATEGORIES,
  type AppRoute,
  type GameCategory,
  type GameDefinition,
} from './types/game';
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
import { syncDocumentSeo } from './utils/seo';

function parseHashRoute(): AppRoute {
  const raw = window.location.hash.replace(/^#/, '') || '/';
  const [pathPart, queryPart] = raw.split('?');
  const path = pathPart.replace(/\/+$/, '') || '/';

  if (path === '/' || path === '/home') return { page: 'home' };
  if (path === '/games') {
    const params = new URLSearchParams(queryPart || '');
    const catParam = params.get('category');
    const validCat = GAME_CATEGORIES.includes(catParam as GameCategory)
      ? (catParam as GameCategory)
      : 'All';
    return { page: 'games', category: validCat, query: params.get('q') || '' };
  }
  if (path.startsWith('/game/')) {
    const slug = decodeURIComponent(path.slice('/game/'.length));
    return { page: 'game', slug };
  }
  if (path === '/admin') return { page: 'admin' };
  if (path === '/about') return { page: 'about' };
  if (path === '/contact') return { page: 'contact' };
  if (path === '/privacy') return { page: 'privacy' };
  if (path === '/terms') return { page: 'terms' };
  if (path === '/copyright') return { page: 'copyright' };
  if (path === '/disclaimer') return { page: 'disclaimer' };
  if (path === '/dmca') return { page: 'dmca' };
  if (path === '/third-party') return { page: 'third-party' };
  return { page: 'home' };
}

function buildHash(route: AppRoute): string {
  switch (route.page) {
    case 'home':
      return '#/';
    case 'games': {
      const params = new URLSearchParams();
      if (route.category && route.category !== 'All') params.set('category', route.category);
      if (route.query) params.set('q', route.query);
      const qs = params.toString();
      return qs ? `#/games?${qs}` : '#/games';
    }
    case 'game':
      return `#/game/${encodeURIComponent(route.slug)}`;
    case 'admin':
      return '#/admin';
    case 'about':
      return '#/about';
    case 'contact':
      return '#/contact';
    case 'privacy':
      return '#/privacy';
    case 'terms':
      return '#/terms';
    case 'copyright':
      return '#/copyright';
    case 'disclaimer':
      return '#/disclaimer';
    case 'dmca':
      return '#/dmca';
    case 'third-party':
      return '#/third-party';
  }
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() => parseHashRoute());
  const [customGames, setCustomGames] = useState<GameDefinition[]>(() => loadCustomGames());
  const [hiddenIds, setHiddenIds] = useState<string[]>(() => loadHiddenGameIds());
  const [highScores, setHighScores] = useState<Record<string, number>>(() => getHighScores());
  const [favorites, setFavorites] = useState<string[]>(() => getFavorites());
  const [muted, setMuted] = useState<boolean>(() => getMutedPreference());

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute());
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((next: AppRoute) => {
    const nextHash = buildHash(next);
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    } else {
      setRoute(next);
    }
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
          <GamesCatalogPage
            games={visibleGames}
            initialCategory={route.category || 'All'}
            initialQuery={route.query || ''}
            highScores={highScores}
            favorites={favorites}
            onNavigate={navigate}
            onToggleFavorite={handleToggleFavorite}
          />
        )}

        {route.page === 'game' && activeGame && (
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
        )}

        {route.page === 'game' && !activeGame && (
          <div className="mx-auto max-w-xl px-4 py-24 text-center">
            <h1 className="font-display text-3xl font-bold text-[#F8FAFC]">Game Not Found</h1>
            <p className="mt-3 text-sm text-[#94A3B8]">
              This game may have been hidden or removed from the catalog.
            </p>
            <button
              type="button"
              onClick={() => navigate({ page: 'games', category: 'All' })}
              className="mt-6 rounded-lg bg-[#22C55E] px-5 py-2.5 text-sm font-bold text-[#052E16] cursor-pointer"
            >
              Browse All Games
            </button>
          </div>
        )}

        {route.page === 'admin' && (
          <AdminPage
            games={visibleGames}
            customGames={customGames}
            hiddenIds={hiddenIds}
            onAddCustomGame={handleAddCustomGame}
            onDeleteCustomGame={handleDeleteCustomGame}
            onToggleHideGame={handleToggleHideGame}
            onResetCatalog={handleResetCatalog}
            onNavigate={navigate}
          />
        )}

        {route.page === 'about' && <AboutPage onNavigate={navigate} />}
        {route.page === 'contact' && <ContactPage />}
        {route.page === 'privacy' && <PrivacyPage onNavigate={navigate} />}
        {route.page === 'terms' && <TermsPage onNavigate={navigate} />}
        {route.page === 'copyright' && <CopyrightPolicyPage onNavigate={navigate} />}
        {route.page === 'disclaimer' && <DisclaimerPage onNavigate={navigate} />}
        {route.page === 'dmca' && <DmcaPolicyPage onNavigate={navigate} />}
        {route.page === 'third-party' && <ThirdPartyPolicyPage onNavigate={navigate} />}
      </main>

      <Footer onNavigate={navigate} />
    </div>
  );
}
