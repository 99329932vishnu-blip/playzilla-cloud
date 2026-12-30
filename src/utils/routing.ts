import type { MouseEvent } from 'react';
import { GAME_CATEGORIES, type AppRoute, type GameCategory } from '../types/game';

export const SITE_ORIGIN = 'https://playzilla-cloud.vaghelavishnu0124.workers.dev';
export const SITE_URL = `${SITE_ORIGIN}/`;

export function parseRouteFromPath(pathname: string, search = ''): AppRoute {
  const cleanPath = pathname.replace(/\/+$/, '') || '/';

  if (cleanPath === '/' || cleanPath === '/home' || cleanPath === '/index.html') {
    return { page: 'home' };
  }
  if (cleanPath === '/games') {
    const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
    const catParam = params.get('category');
    const validCat = GAME_CATEGORIES.includes(catParam as GameCategory)
      ? (catParam as GameCategory)
      : 'All';
    return { page: 'games', category: validCat, query: params.get('q') || '' };
  }
  if (cleanPath.startsWith('/game/')) {
    const slug = decodeURIComponent(cleanPath.slice('/game/'.length));
    if (slug) return { page: 'game', slug };
  }
  const lowerPath = cleanPath.toLowerCase();
  if (lowerPath === '/admin' || lowerPath.startsWith('/admin/')) return { page: 'admin' };
  if (cleanPath === '/about') return { page: 'about' };
  if (cleanPath === '/contact') return { page: 'contact' };
  if (cleanPath === '/privacy') return { page: 'privacy' };
  if (cleanPath === '/terms') return { page: 'terms' };
  if (cleanPath === '/copyright') return { page: 'copyright' };
  if (cleanPath === '/disclaimer') return { page: 'disclaimer' };
  if (cleanPath === '/dmca') return { page: 'dmca' };
  if (cleanPath === '/third-party') return { page: 'third-party' };
  return { page: 'home' };
}

export function buildPath(route: AppRoute): string {
  switch (route.page) {
    case 'home':
      return '/';
    case 'games': {
      const params = new URLSearchParams();
      if (route.category && route.category !== 'All') params.set('category', route.category);
      if (route.query) params.set('q', route.query);
      const qs = params.toString();
      return qs ? `/games/?${qs}` : '/games/';
    }
    case 'game':
      return `/game/${encodeURIComponent(route.slug)}/`;
    case 'admin':
      return '/admin';
    case 'about':
      return '/about/';
    case 'contact':
      return '/contact/';
    case 'privacy':
      return '/privacy/';
    case 'terms':
      return '/terms/';
    case 'copyright':
      return '/copyright/';
    case 'disclaimer':
      return '/disclaimer/';
    case 'dmca':
      return '/dmca/';
    case 'third-party':
      return '/third-party/';
  }
}

export function buildCanonicalUrl(route: AppRoute): string {
  switch (route.page) {
    case 'home':
      return `${SITE_ORIGIN}/`;
    case 'games':
      return `${SITE_ORIGIN}/games/`;
    case 'game':
      return `${SITE_ORIGIN}/game/${encodeURIComponent(route.slug)}/`;
    case 'admin':
      return `${SITE_ORIGIN}/admin`;
    case 'about':
      return `${SITE_ORIGIN}/about/`;
    case 'contact':
      return `${SITE_ORIGIN}/contact/`;
    case 'privacy':
      return `${SITE_ORIGIN}/privacy/`;
    case 'terms':
      return `${SITE_ORIGIN}/terms/`;
    case 'copyright':
      return `${SITE_ORIGIN}/copyright/`;
    case 'disclaimer':
      return `${SITE_ORIGIN}/disclaimer/`;
    case 'dmca':
      return `${SITE_ORIGIN}/dmca/`;
    case 'third-party':
      return `${SITE_ORIGIN}/third-party/`;
  }
}

/**
 * Parses either a clean History API pathname or a legacy `#/...` hash URL.
 * When a legacy hash URL is detected, returns `legacyHash: true` so the router
 * can smoothly replace it with a clean crawlable path without breaking links.
 */
export function parseCurrentLocation(): { route: AppRoute; legacyHash: boolean } {
  const hash = window.location.hash;
  if (hash && hash.startsWith('#/')) {
    const raw = hash.slice(1);
    const [pathPart, queryPart] = raw.split('?');
    return {
      route: parseRouteFromPath(pathPart || '/', queryPart || ''),
      legacyHash: true,
    };
  }
  return {
    route: parseRouteFromPath(window.location.pathname, window.location.search),
    legacyHash: false,
  };
}

/**
 * Handles clicks on internal semantic `<a href="...">` links so normal left-clicks
 * use fast SPA routing while Cmd/Ctrl/Shift/middle-click open in a new tab naturally.
 */
export function handleInternalLinkClick(
  event: MouseEvent<HTMLAnchorElement>,
  route: AppRoute,
  onNavigate: (next: AppRoute) => void,
): void {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  ) {
    return;
  }
  event.preventDefault();
  onNavigate(route);
}
