import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { AppRoute } from '../types/game';
import { buildPath, handleInternalLinkClick } from '../utils/routing';

interface NavbarProps {
  route: AppRoute;
  onNavigate: (next: AppRoute) => void;
}

const NAV_ITEMS: { label: string; route: AppRoute; matchPage: string }[] = [
  { label: 'Home', route: { page: 'home' }, matchPage: 'home' },
  { label: 'Games', route: { page: 'games', category: 'All' }, matchPage: 'games' },
  { label: 'Categories', route: { page: 'games', category: '3D' }, matchPage: 'categories' },
  { label: 'About', route: { page: 'about' }, matchPage: 'about' },
];

export default function Navbar({ route, onNavigate }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navigateAndClose = (next: AppRoute) => {
    setMobileOpen(false);
    onNavigate(next);
  };

  const featuredRoute: AppRoute = { page: 'game', slug: 'neon-drift-3d' };

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#090C12]/95">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line brand wordmark */}
        <a
          href="/"
          onClick={(e) => handleInternalLinkClick(e, { page: 'home' }, navigateAndClose)}
          className="font-display text-xl font-bold tracking-wider text-[#F8FAFC] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#38BDF8]"
          aria-label="PLAYZILLA Home"
        >
          PLAY<span className="text-[#22C55E]">ZILLA</span>
        </a>

        {/* Zone 2: Clean single-line crawlable anchor nav links */}
        <nav className="hidden items-center gap-7 text-sm font-medium text-[#94A3B8] md:flex" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const isActive =
              item.matchPage === 'categories'
                ? route.page === 'games' && route.category && route.category !== 'All'
                : route.page === item.matchPage &&
                  !(item.matchPage === 'games' && route.page === 'games' && route.category && route.category !== 'All');
            return (
              <a
                key={item.label}
                href={buildPath(item.route)}
                onClick={(e) => handleInternalLinkClick(e, item.route, navigateAndClose)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors ${
                  isActive ? 'text-[#F8FAFC]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    className="absolute inset-x-0 -bottom-1 h-0.5 bg-[#22C55E]"
                    aria-hidden="true"
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action button + mobile toggle */}
        <div className="flex shrink-0 items-center gap-3">
          <a
            href={buildPath(featuredRoute)}
            onClick={(e) => handleInternalLinkClick(e, featuredRoute, navigateAndClose)}
            className="hidden items-center justify-center rounded-lg bg-[#22C55E] px-4 py-2 text-sm font-bold text-[#052E16] hover:bg-[#4ADE80] transition-colors whitespace-nowrap shrink-0 sm:inline-flex"
          >
            Play Now
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/12 text-[#E2E8F0] hover:border-[#38BDF8]/50 md:hidden cursor-pointer"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-white/10 bg-[#0D131F] px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.label}
                href={buildPath(item.route)}
                onClick={(e) => handleInternalLinkClick(e, item.route, navigateAndClose)}
                className="flex h-11 items-center rounded-lg px-3 text-left text-sm font-medium text-[#E2E8F0] hover:bg-white/5"
              >
                {item.label}
              </a>
            ))}
            <a
              href="/contact/"
              onClick={(e) => handleInternalLinkClick(e, { page: 'contact' }, navigateAndClose)}
              className="flex h-11 items-center rounded-lg px-3 text-left text-sm font-medium text-[#94A3B8] hover:bg-white/5"
            >
              Contact
            </a>
            <a
              href={buildPath(featuredRoute)}
              onClick={(e) => handleInternalLinkClick(e, featuredRoute, navigateAndClose)}
              className="mt-2 flex h-11 items-center justify-center rounded-lg bg-[#22C55E] px-4 text-sm font-bold text-[#052E16]"
            >
              Play Now
            </a>
          </nav>
        </div>
      )}
    </header>
  );
}
