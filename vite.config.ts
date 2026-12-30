import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      // Generates static dist/<route>/index.html files for direct URL loads,
      // refreshes, and non-JS crawlers with exact per-route metadata while
      // preserving the Google Search Console verification meta tag.
      {
        name: 'generate-static-route-html',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const templatePath = path.join(distDir, 'index.html');
          if (!fs.existsSync(templatePath)) {
            return;
          }
          const baseHtml = fs.readFileSync(templatePath, 'utf-8');
          const origin = 'https://playzilla-cloud.vaghelavishnu0124.workers.dev';
          const defaultImage = `${origin}/src/assets/images/hero_neon_drift_1798544195146.jpg`;
          const defaultAlt =
            'Neon Drift 3D futuristic hover-runner racing along an elevated highway on PLAYZILLA';

          const escapeAttr = (value: string): string =>
            value
              .replace(/&/g, '&amp;')
              .replace(/"/g, '&quot;')
              .replace(/</g, '&lt;')
              .replace(/>/g, '&gt;');

          const replaceTag = (html: string, pattern: RegExp, replacement: string): string =>
            html.replace(pattern, () => replacement);

          interface StaticRouteSpec {
            routePath: string;
            title: string;
            description: string;
            ogType: 'website' | 'article';
            image?: string;
            imageAlt?: string;
            heading: string;
            summary: string;
            jsonLd: Record<string, unknown>;
          }

          const gameMeta = [
            {
              slug: 'neon-drift-3d',
              name: 'Neon Drift 3D',
              category: '3D',
              releaseDate: '2026-12-20',
              title: 'Neon Drift 3D – Free 3D Endless Runner | PLAYZILLA',
              description:
                'Play Neon Drift 3D free in your browser. Dodge pylons, leap amber barriers, slide under overhead beams, and switch between LOW, MEDIUM, and HIGH WebGL graphics.',
              image: `${origin}/src/assets/images/hero_neon_drift_1798544195146.jpg`,
              summary:
                'Pilot an armored hover-runner across a three-lane obsidian skyway rendered in real-time Three.js with desktop keyboard and mobile touch controls.',
            },
            {
              slug: 'turbo-apex',
              name: 'Turbo Apex',
              category: 'Racing',
              releaseDate: '2026-12-14',
              title: 'Turbo Apex – Free 3D Highway Racing Game | PLAYZILLA',
              description:
                'Play Turbo Apex free online. Weave through four highway lanes, chain near-misses to charge nitro boosts, and push your racing score higher on desktop or mobile.',
              image: `${origin}/src/assets/images/card_turbo_apex_1798544195758.jpg`,
              summary:
                'Four-lane highway overtaking racer with near-miss nitro charging, LOW/MEDIUM/HIGH quality presets, and responsive touch steering.',
            },
            {
              slug: 'cyber-maze',
              name: 'Cyber Maze',
              category: 'Adventure',
              releaseDate: '2026-11-28',
              title: 'Cyber Maze – Free Procedural Labyrinth Game | PLAYZILLA',
              description:
                'Play Cyber Maze free in your browser. Explore procedurally generated corridors, collect energy shards, evade sentinel drones, grab the golden key, and escape.',
              image: `${origin}/src/assets/images/card_cyber_maze_1798544196945.jpg`,
              summary:
                'Top-down stealth labyrinth built with a responsive CSS/DOM grid featuring procedural levels, golden key objectives, and sentinel drone patrols.',
            },
            {
              slug: 'hexa-flip',
              name: 'Hexa Flip',
              category: 'Puzzle',
              releaseDate: '2026-12-10',
              title: 'Hexa Flip – Free Logic Grid Puzzle Game | PLAYZILLA',
              description:
                'Play Hexa Flip free online. Toggle connected tiles to turn the entire board emerald green in as few moves as possible, with undo support and escalating stages.',
              image: `${origin}/src/assets/images/card_hexa_flip_1798544195925.jpg`,
              summary:
                'No-timer logic grid puzzle where clicking or tapping a tile flips it and its orthogonal neighbors with Undo and Reset support.',
            },
            {
              slug: 'star-breaker',
              name: 'Star Breaker',
              category: 'Arcade',
              releaseDate: '2026-11-15',
              title: 'Star Breaker – Free Brick Breaker Arcade Game | PLAYZILLA',
              description:
                'Play Star Breaker free online. Control your kinetic paddle, aim sharp deflection angles, shatter multi-hit bricks, catch power capsules, and clear arcade stages.',
              image: `${origin}/src/assets/images/card_star_breaker_1798544195975.jpg`,
              summary:
                'Classic HTML5 2D Canvas brick breaker with angle-controlled paddle deflection, armored multi-hit blocks, and power capsules.',
            },
            {
              slug: 'pulse-jump',
              name: 'Pulse Jump',
              category: 'Arcade',
              releaseDate: '2026-12-02',
              title: 'Pulse Jump – Free One-Button Precision Jumper | PLAYZILLA',
              description:
                'Play Pulse Jump free in your browser. Charge and release timed leaps across moving ledges, hit emerald center pads for bonus streaks, and chase high scores.',
              image: `${origin}/src/assets/images/card_pulse_jump_1798544198028.jpg`,
              summary:
                'Minimalist one-button vertical timing game built for quick sessions on desktop and mobile with precision center-pad bonus streaks.',
            },
          ];

          const pageLd = (
            type: 'CollectionPage' | 'WebPage',
            name: string,
            canonical: string,
            description: string,
          ) => ({
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': type,
                name,
                url: canonical,
                description,
                inLanguage: 'en',
                isPartOf: { '@type': 'WebSite', name: 'PLAYZILLA', url: `${origin}/` },
              },
              {
                '@type': 'BreadcrumbList',
                itemListElement: [
                  { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
                  {
                    '@type': 'ListItem',
                    position: 2,
                    name: name.replace(' – PLAYZILLA', ''),
                    item: canonical,
                  },
                ],
              },
            ],
          });

          const routes: StaticRouteSpec[] = [
            {
              routePath: 'games',
              title: 'All Browser Games – PLAYZILLA',
              description:
                'Explore every free 3D, Racing, Adventure, Puzzle, and Arcade browser game on PLAYZILLA with full controls and guides.',
              ogType: 'website',
              heading: 'All Browser Games',
              summary:
                'Browse PLAYZILLA’s collection of free 3D, Racing, Adventure, Puzzle, and Arcade browser games.',
              jsonLd: pageLd(
                'CollectionPage',
                'All Browser Games – PLAYZILLA',
                `${origin}/games/`,
                'Explore every free 3D, Racing, Adventure, Puzzle, and Arcade browser game on PLAYZILLA with full controls and guides.',
              ),
            },
            ...gameMeta.map((g): StaticRouteSpec => {
              const canonical = `${origin}/game/${g.slug}/`;
              return {
                routePath: `game/${g.slug}`,
                title: g.title,
                description: g.description,
                ogType: 'article',
                image: g.image,
                imageAlt: `${g.name} — ${g.category} browser game on PLAYZILLA`,
                heading: g.name,
                summary: g.summary,
                jsonLd: {
                  '@context': 'https://schema.org',
                  '@graph': [
                    {
                      '@type': 'VideoGame',
                      name: g.name,
                      url: canonical,
                      description: g.summary,
                      genre: g.category,
                      image: g.image,
                      inLanguage: 'en',
                      applicationCategory: 'GameApplication',
                      operatingSystem: 'Web Browser',
                      gamePlatform: ['Web Browser', 'Desktop', 'Mobile'],
                      playMode: 'SinglePlayer',
                      datePublished: g.releaseDate,
                      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
                      publisher: { '@type': 'Organization', name: 'PLAYZILLA', url: `${origin}/` },
                    },
                    {
                      '@type': 'BreadcrumbList',
                      itemListElement: [
                        { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
                        { '@type': 'ListItem', position: 2, name: 'Games', item: `${origin}/games/` },
                        { '@type': 'ListItem', position: 3, name: g.name, item: canonical },
                      ],
                    },
                  ],
                },
              };
            }),
            {
              routePath: 'about',
              title: 'About Us – PLAYZILLA',
              description:
                'Learn about PLAYZILLA, an independent browser gaming project created by Vaghela Vishnu to make online games simple, accessible, and enjoyable.',
              ogType: 'website',
              heading: 'About PLAYZILLA',
              summary:
                'Independent browser gaming project created by Vaghela Vishnu to make online games simple and accessible.',
              jsonLd: pageLd(
                'WebPage',
                'About Us – PLAYZILLA',
                `${origin}/about/`,
                'Learn about PLAYZILLA, an independent browser gaming project created by Vaghela Vishnu to make online games simple, accessible, and enjoyable.',
              ),
            },
            {
              routePath: 'contact',
              title: 'Contact Us – PLAYZILLA',
              description:
                'Contact Vaghela Vishnu for game suggestions, bug reports, performance issues, HTML5 game submissions, or feedback about PLAYZILLA.',
              ogType: 'website',
              heading: 'Contact PLAYZILLA',
              summary: 'Reach founder Vaghela Vishnu directly at vaghelavishnu0124@gmail.com.',
              jsonLd: pageLd(
                'WebPage',
                'Contact Us – PLAYZILLA',
                `${origin}/contact/`,
                'Contact Vaghela Vishnu for game suggestions, bug reports, performance issues, HTML5 game submissions, or feedback about PLAYZILLA.',
              ),
            },
            {
              routePath: 'privacy',
              title: 'Privacy Policy – PLAYZILLA',
              description:
                'Read how PLAYZILLA handles local browser storage, cookies, analytics, future Google AdSense advertising disclosures, and opt-out options.',
              ogType: 'website',
              heading: 'Privacy Policy',
              summary:
                'Explains localStorage usage, cookie status, analytics status, future Google AdSense disclosures, and opt-out options.',
              jsonLd: pageLd(
                'WebPage',
                'Privacy Policy – PLAYZILLA',
                `${origin}/privacy/`,
                'Read how PLAYZILLA handles local browser storage, cookies, analytics, future Google AdSense advertising disclosures, and opt-out options.',
              ),
            },
            {
              routePath: 'terms',
              title: 'Terms and Conditions – PLAYZILLA',
              description:
                'Read the Terms and Conditions for using PLAYZILLA, playing browser games, and managing custom game links.',
              ogType: 'website',
              heading: 'Terms and Conditions',
              summary:
                'Terms governing free browser gameplay, user responsibilities, local storage, and third-party embedded links on PLAYZILLA.',
              jsonLd: pageLd(
                'WebPage',
                'Terms and Conditions – PLAYZILLA',
                `${origin}/terms/`,
                'Read the Terms and Conditions for using PLAYZILLA, playing browser games, and managing custom game links.',
              ),
            },
            {
              routePath: 'copyright',
              title: 'Copyright Policy – PLAYZILLA',
              description:
                'Learn how PLAYZILLA protects its original branding, logo, design, and content while respecting third-party copyright ownership.',
              ogType: 'website',
              heading: 'Copyright Policy',
              summary:
                'Ownership and permitted use of original PLAYZILLA materials and third-party content.',
              jsonLd: pageLd(
                'WebPage',
                'Copyright Policy – PLAYZILLA',
                `${origin}/copyright/`,
                'Learn how PLAYZILLA protects its original branding, logo, design, and content while respecting third-party copyright ownership.',
              ),
            },
            {
              routePath: 'disclaimer',
              title: 'Disclaimer – PLAYZILLA',
              description:
                'Read PLAYZILLA’s disclaimer regarding independent platform status, third-party games, availability, compatibility, and gameplay limitations.',
              ogType: 'website',
              heading: 'Disclaimer',
              summary:
                'Independent platform notice, game availability, compatibility, and gameplay limitations.',
              jsonLd: pageLd(
                'WebPage',
                'Disclaimer – PLAYZILLA',
                `${origin}/disclaimer/`,
                'Read PLAYZILLA’s disclaimer regarding independent platform status, third-party games, availability, compatibility, and gameplay limitations.',
              ),
            },
            {
              routePath: 'dmca',
              title: 'Copyright Infringement & DMCA Policy – PLAYZILLA',
              description:
                'Find out how copyright owners can report potentially infringing content on PLAYZILLA by contacting Vaghela Vishnu.',
              ogType: 'website',
              heading: 'Copyright Infringement & DMCA Policy',
              summary: 'Instructions for reporting potentially infringing content to PLAYZILLA.',
              jsonLd: pageLd(
                'WebPage',
                'Copyright Infringement & DMCA Policy – PLAYZILLA',
                `${origin}/dmca/`,
                'Find out how copyright owners can report potentially infringing content on PLAYZILLA by contacting Vaghela Vishnu.',
              ),
            },
            {
              routePath: 'third-party',
              title: 'Third-Party Content Policy – PLAYZILLA',
              description:
                'Read how PLAYZILLA handles third-party games, external services, separate licenses, attribution, and developer credits.',
              ogType: 'website',
              heading: 'Third-Party Content Policy',
              summary:
                'How PLAYZILLA handles third-party games, external services, attribution, and licensing.',
              jsonLd: pageLd(
                'WebPage',
                'Third-Party Content Policy – PLAYZILLA',
                `${origin}/third-party/`,
                'Read how PLAYZILLA handles third-party games, external services, separate licenses, attribution, and developer credits.',
              ),
            },
          ];

          for (const route of routes) {
            const canonical = `${origin}/${route.routePath}/`;
            const image = route.image ?? defaultImage;
            const imageAlt = route.imageAlt ?? defaultAlt;
            let html = baseHtml;

            html = replaceTag(html, /<title>[\s\S]*?<\/title>/, `<title>${escapeAttr(route.title)}</title>`);
            html = replaceTag(
              html,
              /<meta\s+name="description"[\s\S]*?\/>/,
              `<meta name="description" content="${escapeAttr(route.description)}" />`,
            );
            html = replaceTag(
              html,
              /<link\s+rel="canonical"\s+href="[^"]*"\s*\/>/,
              `<link rel="canonical" href="${escapeAttr(canonical)}" />`,
            );
            html = replaceTag(
              html,
              /<meta\s+property="og:type"\s+content="[^"]*"\s*\/>/,
              `<meta property="og:type" content="${route.ogType}" />`,
            );
            html = replaceTag(
              html,
              /<meta\s+property="og:url"\s+content="[^"]*"\s*\/>/,
              `<meta property="og:url" content="${escapeAttr(canonical)}" />`,
            );
            html = replaceTag(
              html,
              /<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/,
              `<meta property="og:title" content="${escapeAttr(route.title)}" />`,
            );
            html = replaceTag(
              html,
              /<meta\s+property="og:description"[\s\S]*?\/>/,
              `<meta property="og:description" content="${escapeAttr(route.description)}" />`,
            );
            html = replaceTag(
              html,
              /<meta\s+property="og:image"[\s\S]*?\/>/,
              `<meta property="og:image" content="${escapeAttr(image)}" />`,
            );
            html = replaceTag(
              html,
              /<meta\s+property="og:image:alt"[\s\S]*?\/>/,
              `<meta property="og:image:alt" content="${escapeAttr(imageAlt)}" />`,
            );
            html = replaceTag(
              html,
              /<meta\s+name="twitter:url"\s+content="[^"]*"\s*\/>/,
              `<meta name="twitter:url" content="${escapeAttr(canonical)}" />`,
            );
            html = replaceTag(
              html,
              /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/>/,
              `<meta name="twitter:title" content="${escapeAttr(route.title)}" />`,
            );
            html = replaceTag(
              html,
              /<meta\s+name="twitter:description"[\s\S]*?\/>/,
              `<meta name="twitter:description" content="${escapeAttr(route.description)}" />`,
            );
            html = replaceTag(
              html,
              /<meta\s+name="twitter:image"[\s\S]*?\/>/,
              `<meta name="twitter:image" content="${escapeAttr(image)}" />`,
            );
            html = replaceTag(
              html,
              /<meta\s+name="twitter:image:alt"[\s\S]*?\/>/,
              `<meta name="twitter:image:alt" content="${escapeAttr(imageAlt)}" />`,
            );
            html = replaceTag(
              html,
              /<script\s+type="application\/ld\+json">[\s\S]*?<\/script>/,
              `<script type="application/ld+json">${JSON.stringify(route.jsonLd)}</script>`,
            );
            html = replaceTag(
              html,
              /<div id="root"><\/div>(?:\s*<noscript>[\s\S]*?<\/noscript>)?/,
              `<div id="root"></div><noscript><h1>${escapeAttr(route.heading)}</h1><p>${escapeAttr(route.summary)}</p><p><a href="/">Home</a> · <a href="/games/">All Games</a> · <a href="/about/">About</a> · <a href="/privacy/">Privacy Policy</a></p></noscript>`,
            );

            const targetDir = path.join(distDir, route.routePath);
            fs.mkdirSync(targetDir, {recursive: true});
            fs.writeFileSync(path.join(targetDir, 'index.html'), html, 'utf-8');
          }
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
