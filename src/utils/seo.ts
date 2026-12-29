import type { AppRoute, GameDefinition } from '../types/game';

export const SITE_URL = 'https://playzilla-cloud.vaghelavishnu0124.workers.dev/';

interface SeoMetadata {
  title: string;
  description: string;
  robots: string;
}

const DEFAULT_META: SeoMetadata = {
  title: 'PLAYZILLA – Free 3D & HTML5 Browser Games',
  description:
    'Play free, instant 3D and HTML5 browser games on PLAYZILLA. No downloads required across Racing, Adventure, Puzzle, and Arcade on desktop and mobile.',
  robots: 'index, follow',
};

function getRouteMeta(route: AppRoute, activeGame: GameDefinition | null): SeoMetadata {
  switch (route.page) {
    case 'home':
      return DEFAULT_META;
    case 'games': {
      const cat = route.category && route.category !== 'All' ? route.category : '';
      return {
        title: cat
          ? `${cat} Games – PLAYZILLA`
          : 'All Browser Games – PLAYZILLA',
        description: cat
          ? `Browse free ${cat.toLowerCase()} browser games on PLAYZILLA. Play instantly on desktop and mobile with no downloads.`
          : 'Explore every free 3D, Racing, Adventure, Puzzle, and Arcade browser game available on PLAYZILLA.',
        robots: 'index, follow',
      };
    }
    case 'game':
      if (!activeGame) {
        return {
          title: 'Game Not Found – PLAYZILLA',
          description: 'The requested game could not be found. Browse free 3D and HTML5 games on PLAYZILLA.',
          robots: 'noindex, follow',
        };
      }
      return {
        title: `${activeGame.title} – Play Free on PLAYZILLA`,
        description: `${activeGame.tagline} Play ${activeGame.title} free in your browser with fullscreen and mobile support.`,
        robots: 'index, follow',
      };
    case 'admin':
      return {
        title: 'Game Studio – PLAYZILLA',
        description: 'Local catalog management tool for PLAYZILLA.',
        robots: 'noindex, nofollow',
      };
    case 'about':
      return {
        title: 'About Us – PLAYZILLA',
        description:
          'Learn about PLAYZILLA, an independent browser gaming project created by Vaghela Vishnu to make online games simple, accessible, and enjoyable.',
        robots: 'index, follow',
      };
    case 'contact':
      return {
        title: 'Contact Us – PLAYZILLA',
        description:
          'Get in touch with Vaghela Vishnu for game suggestions, bug reports, performance issues, HTML5 game submissions, or feedback about PLAYZILLA.',
        robots: 'index, follow',
      };
    case 'privacy':
      return {
        title: 'Privacy Policy – PLAYZILLA',
        description:
          'Read how PLAYZILLA handles local browser storage, cookies, analytics, advertising, and third-party services.',
        robots: 'index, follow',
      };
    case 'terms':
      return {
        title: 'Terms and Conditions – PLAYZILLA',
        description:
          'Read the Terms and Conditions for using PLAYZILLA, playing browser games, and managing custom game links.',
        robots: 'index, follow',
      };
    case 'copyright':
      return {
        title: 'Copyright Policy – PLAYZILLA',
        description:
          'Learn how PLAYZILLA protects its original branding, logo, design, and content while respecting third-party copyright ownership.',
        robots: 'index, follow',
      };
    case 'disclaimer':
      return {
        title: 'Disclaimer – PLAYZILLA',
        description:
          'Read PLAYZILLA’s disclaimer regarding independent platform status, third-party games, availability, compatibility, and gameplay limitations.',
        robots: 'index, follow',
      };
    case 'dmca':
      return {
        title: 'Copyright Infringement & DMCA Policy – PLAYZILLA',
        description:
          'Find out how copyright owners can report potentially infringing content on PLAYZILLA by contacting Vaghela Vishnu.',
        robots: 'index, follow',
      };
    case 'third-party':
      return {
        title: 'Third-Party Content Policy – PLAYZILLA',
        description:
          'Read how PLAYZILLA handles third-party games, external services, separate licenses, attribution, and developer credits.',
        robots: 'index, follow',
      };
  }
}

function setMetaTag(selector: string, attribute: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attribute, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function syncDocumentSeo(route: AppRoute, activeGame: GameDefinition | null): void {
  if (typeof document === 'undefined') return;
  const meta = getRouteMeta(route, activeGame);
  document.title = meta.title;
  setMetaTag('meta[name="description"]', 'name', 'description', meta.description);
  setMetaTag('meta[name="robots"]', 'name', 'robots', meta.robots);
  setMetaTag('meta[property="og:title"]', 'property', 'og:title', meta.title);
  setMetaTag('meta[property="og:description"]', 'property', 'og:description', meta.description);
  setMetaTag('meta[name="twitter:title"]', 'name', 'twitter:title', meta.title);
  setMetaTag('meta[name="twitter:description"]', 'name', 'twitter:description', meta.description);

  let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.setAttribute('rel', 'canonical');
    document.head.appendChild(canonical);
  }
  canonical.setAttribute('href', SITE_URL);
}
