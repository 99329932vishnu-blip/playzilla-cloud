import { DEFAULT_GAMES } from '../data/defaultGames';
import { GAME_CATEGORIES, type AppRoute } from '../types/game';
import { buildPath, handleInternalLinkClick } from '../utils/routing';

interface FooterProps {
  onNavigate: (next: AppRoute) => void;
}

export default function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="mt-20 border-t border-white/10 bg-[#0B0F18]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-5">
          <div className="sm:col-span-2 lg:col-span-1">
            <a
              href="/"
              onClick={(e) => handleInternalLinkClick(e, { page: 'home' }, onNavigate)}
              className="font-display text-xl font-bold tracking-wider text-[#F8FAFC]"
            >
              PLAY<span className="text-[#22C55E]">ZILLA</span>
            </a>
            <p className="mt-3 text-sm leading-relaxed text-[#94A3B8]">
              Fast, zero-download browser games powered by WebGL and lightweight HTML5 engines for desktop and mobile play.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#F1F5F9]">Games</h3>
            <ul className="mt-3 space-y-2 text-sm text-[#94A3B8]">
              {DEFAULT_GAMES.map((game) => {
                const route: AppRoute = { page: 'game', slug: game.slug };
                return (
                  <li key={game.id}>
                    <a
                      href={buildPath(route)}
                      onClick={(e) => handleInternalLinkClick(e, route, onNavigate)}
                      className="hover:text-[#4ADE80] transition-colors"
                    >
                      {game.title}
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#F1F5F9]">Categories</h3>
            <ul className="mt-3 space-y-2 text-sm text-[#94A3B8]">
              {GAME_CATEGORIES.map((category) => {
                const route: AppRoute = { page: 'games', category };
                return (
                  <li key={category}>
                    <a
                      href={buildPath(route)}
                      onClick={(e) => handleInternalLinkClick(e, route, onNavigate)}
                      className="hover:text-[#38BDF8] transition-colors"
                    >
                      {category} Games
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#F1F5F9]">Portal</h3>
            <ul className="mt-3 space-y-2 text-sm text-[#94A3B8]">
              <li>
                <a
                  href="/games/"
                  onClick={(e) => handleInternalLinkClick(e, { page: 'games', category: 'All' }, onNavigate)}
                  className="hover:text-[#F8FAFC] transition-colors"
                >
                  All Games
                </a>
              </li>
              <li>
                <a
                  href="/about/"
                  onClick={(e) => handleInternalLinkClick(e, { page: 'about' }, onNavigate)}
                  className="hover:text-[#F8FAFC] transition-colors"
                >
                  About Us
                </a>
              </li>
              <li>
                <a
                  href="/contact/"
                  onClick={(e) => handleInternalLinkClick(e, { page: 'contact' }, onNavigate)}
                  className="hover:text-[#F8FAFC] transition-colors"
                >
                  Contact
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#F1F5F9]">Legal</h3>
            <ul className="mt-3 space-y-2 text-sm text-[#94A3B8]">
              <li>
                <a
                  href="/privacy/"
                  onClick={(e) => handleInternalLinkClick(e, { page: 'privacy' }, onNavigate)}
                  className="hover:text-[#F8FAFC] transition-colors"
                >
                  Privacy Policy
                </a>
              </li>
              <li>
                <a
                  href="/terms/"
                  onClick={(e) => handleInternalLinkClick(e, { page: 'terms' }, onNavigate)}
                  className="hover:text-[#F8FAFC] transition-colors"
                >
                  Terms and Conditions
                </a>
              </li>
              <li>
                <a
                  href="/copyright/"
                  onClick={(e) => handleInternalLinkClick(e, { page: 'copyright' }, onNavigate)}
                  className="hover:text-[#F8FAFC] transition-colors"
                >
                  Copyright Policy
                </a>
              </li>
              <li>
                <a
                  href="/disclaimer/"
                  onClick={(e) => handleInternalLinkClick(e, { page: 'disclaimer' }, onNavigate)}
                  className="hover:text-[#F8FAFC] transition-colors"
                >
                  Disclaimer
                </a>
              </li>
              <li>
                <a
                  href="/dmca/"
                  onClick={(e) => handleInternalLinkClick(e, { page: 'dmca' }, onNavigate)}
                  className="hover:text-[#F8FAFC] transition-colors"
                >
                  Copyright Infringement &amp; DMCA Policy
                </a>
              </li>
              <li>
                <a
                  href="/third-party/"
                  onClick={(e) => handleInternalLinkClick(e, { page: 'third-party' }, onNavigate)}
                  className="hover:text-[#F8FAFC] transition-colors"
                >
                  Third-Party Content Policy
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-white/10 pt-6 text-xs text-[#64748B] sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 PLAYZILLA · Created by Vaghela Vishnu.</p>
          <p>Instant browser gaming · Built for desktop and mobile</p>
        </div>
      </div>
    </footer>
  );
}
