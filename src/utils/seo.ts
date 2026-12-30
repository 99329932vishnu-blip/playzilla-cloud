import type { AppRoute, GameDefinition } from '../types/game';
import type { GameGuideContent } from '../data/gameGuides';
import { SITE_ORIGIN, SITE_URL, buildCanonicalUrl } from './routing';

export { SITE_URL };

interface SeoMetadata {
  title: string;
  description: string;
  robots: string;
  canonical: string;
  ogType: 'website' | 'article';
  image: string;
  imageAlt: string;
}

const DEFAULT_IMAGE = `${SITE_ORIGIN}/src/assets/images/hero_neon_drift_1798544195146.jpg`;
const DEFAULT_IMAGE_ALT =
  'Neon Drift 3D futuristic hover-runner racing along an elevated highway on PLAYZILLA';

const DEFAULT_META: SeoMetadata = {
  title: 'PLAYZILLA – Free 3D & HTML5 Browser Games',
  description:
    'Play free, instant 3D and HTML5 browser games on PLAYZILLA. No downloads required across Racing, Adventure, Puzzle, and Arcade on desktop and mobile.',
  robots: 'index, follow',
  canonical: SITE_URL,
  ogType: 'website',
  image: DEFAULT_IMAGE,
  imageAlt: DEFAULT_IMAGE_ALT,
};

function toAbsoluteUrl(pathOrUrl: string | undefined): string {
  if (!pathOrUrl) return DEFAULT_IMAGE;
  if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) return pathOrUrl;
  return `${SITE_ORIGIN}${pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`}`;
}

export function getRouteMeta(
  route: AppRoute,
  activeGame: GameDefinition | null,
  guide?: GameGuideContent | null,
): SeoMetadata {
  const canonical = buildCanonicalUrl(route);

  switch (route.page) {
    case 'home':
      return DEFAULT_META;
    case 'games': {
      const cat = route.category && route.category !== 'All' ? route.category : '';
      return {
        title: cat ? `${cat} Browser Games – PLAYZILLA` : 'All Browser Games – PLAYZILLA',
        description: cat
          ? `Browse free ${cat.toLowerCase()} browser games on PLAYZILLA. Play instantly on desktop and mobile with zero downloads.`
          : 'Explore every free 3D, Racing, Adventure, Puzzle, and Arcade browser game on PLAYZILLA with full controls and guides.',
        robots: 'index, follow',
        canonical,
        ogType: 'website',
        image: DEFAULT_IMAGE,
        imageAlt: DEFAULT_IMAGE_ALT,
      };
    }
    case 'game': {
      if (!activeGame) {
        return {
          title: 'Game Not Found – PLAYZILLA',
          description: 'The requested game could not be found. Browse free 3D and HTML5 games on PLAYZILLA.',
          robots: 'noindex, follow',
          canonical,
          ogType: 'website',
          image: DEFAULT_IMAGE,
          imageAlt: DEFAULT_IMAGE_ALT,
        };
      }
      return {
        title: guide?.seoTitle ?? `${activeGame.title} – Play Free on PLAYZILLA`,
        description:
          guide?.seoDescription ??
          `${activeGame.tagline} Play ${activeGame.title} free in your browser with fullscreen and mobile support.`,
        robots: 'index, follow',
        canonical,
        ogType: 'article',
        image: toAbsoluteUrl(activeGame.heroImage || activeGame.thumbnail),
        imageAlt: `${activeGame.title} — ${activeGame.category} browser game on PLAYZILLA`,
      };
    }
    case 'admin':
      return {
        title: 'Game Studio – PLAYZILLA',
        description: 'Local catalog management tool for PLAYZILLA.',
        robots: 'noindex, nofollow',
        canonical,
        ogType: 'website',
        image: DEFAULT_IMAGE,
        imageAlt: DEFAULT_IMAGE_ALT,
      };
    case 'about':
      return {
        title: 'About Us – PLAYZILLA',
        description:
          'Learn about PLAYZILLA, an independent browser gaming project created by Vaghela Vishnu to make online games simple, accessible, and enjoyable.',
        robots: 'index, follow',
        canonical,
        ogType: 'website',
        image: DEFAULT_IMAGE,
        imageAlt: DEFAULT_IMAGE_ALT,
      };
    case 'contact':
      return {
        title: 'Contact Us – PLAYZILLA',
        description:
          'Contact Vaghela Vishnu for game suggestions, bug reports, performance issues, HTML5 game submissions, or feedback about PLAYZILLA.',
        robots: 'index, follow',
        canonical,
        ogType: 'website',
        image: DEFAULT_IMAGE,
        imageAlt: DEFAULT_IMAGE_ALT,
      };
    case 'privacy':
      return {
        title: 'Privacy Policy – PLAYZILLA',
        description:
          'Read how PLAYZILLA handles local browser storage, cookies, analytics, future Google AdSense advertising disclosures, and opt-out options.',
        robots: 'index, follow',
        canonical,
        ogType: 'website',
        image: DEFAULT_IMAGE,
        imageAlt: DEFAULT_IMAGE_ALT,
      };
    case 'terms':
      return {
        title: 'Terms and Conditions – PLAYZILLA',
        description:
          'Read the Terms and Conditions for using PLAYZILLA, playing browser games, and managing custom game links.',
        robots: 'index, follow',
        canonical,
        ogType: 'website',
        image: DEFAULT_IMAGE,
        imageAlt: DEFAULT_IMAGE_ALT,
      };
    case 'copyright':
      return {
        title: 'Copyright Policy – PLAYZILLA',
        description:
          'Learn how PLAYZILLA protects its original branding, logo, design, and content while respecting third-party copyright ownership.',
        robots: 'index, follow',
        canonical,
        ogType: 'website',
        image: DEFAULT_IMAGE,
        imageAlt: DEFAULT_IMAGE_ALT,
      };
    case 'disclaimer':
      return {
        title: 'Disclaimer – PLAYZILLA',
        description:
          'Read PLAYZILLA’s disclaimer regarding independent platform status, third-party games, availability, compatibility, and gameplay limitations.',
        robots: 'index, follow',
        canonical,
        ogType: 'website',
        image: DEFAULT_IMAGE,
        imageAlt: DEFAULT_IMAGE_ALT,
      };
    case 'dmca':
      return {
        title: 'Copyright Infringement & DMCA Policy – PLAYZILLA',
        description:
          'Find out how copyright owners can report potentially infringing content on PLAYZILLA by contacting Vaghela Vishnu.',
        robots: 'index, follow',
        canonical,
        ogType: 'website',
        image: DEFAULT_IMAGE,
        imageAlt: DEFAULT_IMAGE_ALT,
      };
    case 'third-party':
      return {
        title: 'Third-Party Content Policy – PLAYZILLA',
        description:
          'Read how PLAYZILLA handles third-party games, external services, separate licenses, attribution, and developer credits.',
        robots: 'index, follow',
        canonical,
        ogType: 'website',
        image: DEFAULT_IMAGE,
        imageAlt: DEFAULT_IMAGE_ALT,
      };
  }
}

export function buildStructuredData(
  route: AppRoute,
  activeGame: GameDefinition | null,
  meta: SeoMetadata,
  guide?: GameGuideContent | null,
): Record<string, unknown> {
  if (route.page === 'game' && activeGame) {
    const graph: Record<string, unknown>[] = [
      {
        '@type': 'VideoGame',
        name: activeGame.title,
        url: meta.canonical,
        description: activeGame.description,
        genre: activeGame.category,
        image: meta.image,
        inLanguage: 'en',
        applicationCategory: 'GameApplication',
        operatingSystem: 'Web Browser',
        gamePlatform: ['Web Browser', 'Desktop', 'Mobile'],
        playMode: 'SinglePlayer',
        datePublished: activeGame.releaseDate,
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
        },
        publisher: {
          '@type': 'Organization',
          name: 'PLAYZILLA',
          url: SITE_URL,
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: 'Games', item: `${SITE_ORIGIN}/games/` },
          { '@type': 'ListItem', position: 3, name: activeGame.title, item: meta.canonical },
        ],
      },
    ];

    if (guide && guide.faqs.length > 0) {
      graph.push({
        '@type': 'FAQPage',
        mainEntity: guide.faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer,
          },
        })),
      });
    }

    return { '@context': 'https://schema.org', '@graph': graph };
  }

  if (route.page === 'home') {
    return {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebSite',
          name: 'PLAYZILLA',
          url: SITE_URL,
          description:
            'Free, lightweight browser gaming portal featuring procedural Three.js 3D experiences and instant HTML5 games across Racing, Adventure, Puzzle, and Arcade categories.',
          inLanguage: 'en',
        },
        {
          '@type': 'WebApplication',
          name: 'PLAYZILLA',
          url: SITE_URL,
          applicationCategory: 'GameApplication',
          operatingSystem: 'All',
          description:
            'Play free, instant 3D and HTML5 browser games on desktop and mobile with no downloads required.',
          offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
          },
        },
      ],
    };
  }

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': route.page === 'games' ? 'CollectionPage' : 'WebPage',
        name: meta.title,
        url: meta.canonical,
        description: meta.description,
        inLanguage: 'en',
        isPartOf: {
          '@type': 'WebSite',
          name: 'PLAYZILLA',
          url: SITE_URL,
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: meta.title.replace(' – PLAYZILLA', ''), item: meta.canonical },
        ],
      },
    ],
  };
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

let seoSyncToken = 0;

function applyDocumentSeo(
  route: AppRoute,
  activeGame: GameDefinition | null,
  guide?: GameGuideContent | null,
): void {
  const meta = getRouteMeta(route, activeGame, guide);
  document.title = meta.title;
  setMetaTag('meta[name="description"]', 'name', 'description', meta.description);
  setMetaTag('meta[name="robots"]', 'name', 'robots', meta.robots);

  setMetaTag('meta[property="og:type"]', 'property', 'og:type', meta.ogType);
  setMetaTag('meta[property="og:url"]', 'property', 'og:url', meta.canonical);
  setMetaTag('meta[property="og:title"]', 'property', 'og:title', meta.title);
  setMetaTag('meta[property="og:description"]', 'property', 'og:description', meta.description);
  setMetaTag('meta[property="og:image"]', 'property', 'og:image', meta.image);
  setMetaTag('meta[property="og:image:alt"]', 'property', 'og:image:alt', meta.imageAlt);

  setMetaTag('meta[name="twitter:url"]', 'name', 'twitter:url', meta.canonical);
  setMetaTag('meta[name="twitter:title"]', 'name', 'twitter:title', meta.title);
  setMetaTag('meta[name="twitter:description"]', 'name', 'twitter:description', meta.description);
  setMetaTag('meta[name="twitter:image"]', 'name', 'twitter:image', meta.image);
  setMetaTag('meta[name="twitter:image:alt"]', 'name', 'twitter:image:alt', meta.imageAlt);

  let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.setAttribute('rel', 'canonical');
    document.head.appendChild(canonical);
  }
  canonical.setAttribute('href', meta.canonical);

  // Replace or create dynamic JSON-LD structured data (no fake ratings or counts)
  let ldEl = document.head.querySelector<HTMLScriptElement>('script[type="application/ld+json"]');
  if (!ldEl) {
    ldEl = document.createElement('script');
    ldEl.type = 'application/ld+json';
    document.head.appendChild(ldEl);
  }
  ldEl.textContent = JSON.stringify(buildStructuredData(route, activeGame, meta, guide));
}

export function syncDocumentSeo(route: AppRoute, activeGame: GameDefinition | null): void {
  if (typeof document === 'undefined') return;
  const token = ++seoSyncToken;
  applyDocumentSeo(route, activeGame, null);

  if (route.page === 'game' && activeGame) {
    const slug = activeGame.slug;
    void import('../data/gameGuides')
      .then((mod) => {
        if (token !== seoSyncToken) return;
        const guide = mod.getGameGuide(slug);
        if (guide) {
          applyDocumentSeo(route, activeGame, guide);
        }
      })
      .catch(() => {
        // Keep base game SEO metadata already applied if guide chunk fails to load.
      });
  }
}
