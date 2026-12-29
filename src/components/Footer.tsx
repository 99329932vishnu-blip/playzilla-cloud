import { GAME_CATEGORIES, type AppRoute } from '../types/game';

interface FooterProps {
  onNavigate: (next: AppRoute) => void;
}

export default function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="border-t border-white/10 bg-[#0B0F18] mt-20">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-1">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'home' })}
              className="font-display text-xl font-bold tracking-wider text-[#F8FAFC] cursor-pointer"
            >
              PLAY<span className="text-[#22C55E]">ZILLA</span>
            </button>
            <p className="mt-3 text-sm leading-relaxed text-[#94A3B8]">
              Fast, zero-download browser games powered by WebGL and lightweight HTML5 engines for desktop and mobile play.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#F1F5F9]">Categories</h3>
            <ul className="mt-3 space-y-2 text-sm text-[#94A3B8]">
              {GAME_CATEGORIES.map((category) => (
                <li key={category}>
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'games', category })}
                    className="hover:text-[#38BDF8] transition-colors cursor-pointer"
                  >
                    {category} Games
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#F1F5F9]">Portal</h3>
            <ul className="mt-3 space-y-2 text-sm text-[#94A3B8]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'games', category: 'All' })}
                  className="hover:text-[#F8FAFC] transition-colors cursor-pointer"
                >
                  All Games
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'admin' })}
                  className="hover:text-[#F8FAFC] transition-colors cursor-pointer"
                >
                  Game Studio (Admin)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'about' })}
                  className="hover:text-[#F8FAFC] transition-colors cursor-pointer"
                >
                  About Us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'contact' })}
                  className="hover:text-[#F8FAFC] transition-colors cursor-pointer"
                >
                  Contact
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#F1F5F9]">Legal</h3>
            <ul className="mt-3 space-y-2 text-sm text-[#94A3B8]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'privacy' })}
                  className="hover:text-[#F8FAFC] transition-colors cursor-pointer"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'terms' })}
                  className="hover:text-[#F8FAFC] transition-colors cursor-pointer"
                >
                  Terms and Conditions
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'copyright' })}
                  className="hover:text-[#F8FAFC] transition-colors cursor-pointer"
                >
                  Copyright Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'disclaimer' })}
                  className="hover:text-[#F8FAFC] transition-colors cursor-pointer"
                >
                  Disclaimer
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'dmca' })}
                  className="hover:text-[#F8FAFC] transition-colors cursor-pointer"
                >
                  Copyright Infringement &amp; DMCA Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'third-party' })}
                  className="hover:text-[#F8FAFC] transition-colors cursor-pointer"
                >
                  Third-Party Content Policy
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-white/10 pt-6 text-xs text-[#64748B] sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 PLAYZILLA. All rights reserved.</p>
          <p>Instant browser gaming · Built for desktop and mobile</p>
        </div>
      </div>
    </footer>
  );
}
