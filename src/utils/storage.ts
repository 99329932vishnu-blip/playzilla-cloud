import { DEFAULT_GAMES } from '../data/defaultGames';
import type { ContactMessage, GameDefinition } from '../types/game';

const STORAGE_KEYS = {
  customGames: 'playzilla_custom_games_v1',
  hiddenIds: 'playzilla_hidden_games_v1',
  highScores: 'playzilla_high_scores_v1',
  favorites: 'playzilla_favorites_v1',
  recentlyPlayed: 'playzilla_recent_v1',
  messages: 'playzilla_contact_messages_v1',
  muted: 'playzilla_muted_v1',
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-mode failures
  }
}

export function loadCustomGames(): GameDefinition[] {
  return safeRead<GameDefinition[]>(STORAGE_KEYS.customGames, []);
}

export function saveCustomGames(games: GameDefinition[]): void {
  safeWrite(STORAGE_KEYS.customGames, games);
}

export function loadHiddenGameIds(): string[] {
  return safeRead<string[]>(STORAGE_KEYS.hiddenIds, []);
}

export function saveHiddenGameIds(ids: string[]): void {
  safeWrite(STORAGE_KEYS.hiddenIds, ids);
}

export function getAllGames(): GameDefinition[] {
  const custom = loadCustomGames();
  const hidden = new Set(loadHiddenGameIds());
  const combined: GameDefinition[] = [];
  const seen = new Set<string>();

  for (const game of custom) {
    if (!hidden.has(game.id)) {
      combined.push(game);
      seen.add(game.id);
    }
  }
  for (const game of DEFAULT_GAMES) {
    if (!hidden.has(game.id) && !seen.has(game.id)) {
      combined.push(game);
    }
  }
  return combined;
}

export function slugifyTitle(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || `game-${Date.now()}`;
}

export function getHighScores(): Record<string, number> {
  return safeRead<Record<string, number>>(STORAGE_KEYS.highScores, {});
}

export function getGameHighScore(gameId: string): number {
  const scores = getHighScores();
  return scores[gameId] ?? 0;
}

export function recordGameHighScore(gameId: string, score: number): number {
  const scores = getHighScores();
  const cleanScore = Math.max(0, Math.floor(score));
  const best = Math.max(scores[gameId] ?? 0, cleanScore);
  if (best !== scores[gameId]) {
    scores[gameId] = best;
    safeWrite(STORAGE_KEYS.highScores, scores);
  }
  return best;
}

export function getFavorites(): string[] {
  return safeRead<string[]>(STORAGE_KEYS.favorites, []);
}

export function toggleFavorite(gameId: string): string[] {
  const current = new Set(getFavorites());
  if (current.has(gameId)) {
    current.delete(gameId);
  } else {
    current.add(gameId);
  }
  const next = Array.from(current);
  safeWrite(STORAGE_KEYS.favorites, next);
  return next;
}

export function getRecentlyPlayed(): string[] {
  return safeRead<string[]>(STORAGE_KEYS.recentlyPlayed, []);
}

export function markRecentlyPlayed(gameId: string): string[] {
  const current = getRecentlyPlayed().filter((id) => id !== gameId);
  const next = [gameId, ...current].slice(0, 6);
  safeWrite(STORAGE_KEYS.recentlyPlayed, next);
  return next;
}

export function getMutedPreference(): boolean {
  return safeRead<boolean>(STORAGE_KEYS.muted, false);
}

export function setMutedPreference(muted: boolean): void {
  safeWrite(STORAGE_KEYS.muted, muted);
}

export function loadContactMessages(): ContactMessage[] {
  return safeRead<ContactMessage[]>(STORAGE_KEYS.messages, []);
}

export function saveContactMessage(msg: Omit<ContactMessage, 'id' | 'createdAt'>): ContactMessage {
  const list = loadContactMessages();
  const created: ContactMessage = {
    ...msg,
    id: `msg_${Date.now()}`,
    createdAt: new Date().toISOString(),
  };
  safeWrite(STORAGE_KEYS.messages, [created, ...list].slice(0, 20));
  return created;
}
