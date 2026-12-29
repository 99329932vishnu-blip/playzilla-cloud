import { useState, type FormEvent } from 'react';
import { CheckCircle2, Mail, Send } from 'lucide-react';
import type { AppRoute } from '../types/game';
import { loadContactMessages, saveContactMessage } from '../utils/storage';

interface InfoPageProps {
  onNavigate: (next: AppRoute) => void;
}

export function AboutPage({ onNavigate }: InfoPageProps) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="font-display text-4xl font-bold tracking-tight text-[#F8FAFC] sm:text-5xl">
        About Us
      </h1>
      <p className="mt-4 max-w-[68ch] text-base leading-relaxed text-[#CBD5E1]">
        PLAYZILLA is a free online browser gaming portal built for instant, lightweight play on desktop and mobile devices. Every game launches right in your browser with no downloads, no account sign-ups, and no paid subscriptions.
      </p>

      <section className="mt-10 grid grid-cols-1 gap-8 border-t border-white/10 pt-10 sm:grid-cols-2">
        <div>
          <h2 className="font-display text-xl font-bold text-[#4ADE80]">Performance First</h2>
          <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
            Game bundles and 3D scenes are lazy-loaded only when you open a game page. Built-in titles use lightweight HTML5 Canvas and procedural Three.js WebGL graphics to reduce bandwidth usage and run smoothly on everyday laptops and phones.
          </p>
        </div>
        <div>
          <h2 className="font-display text-xl font-bold text-[#38BDF8]">Built for Players</h2>
          <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
            Every game shares a unified player layout with fullscreen mode, audio mute controls, loading screens, error handling, and automatic local high-score tracking saved directly in your browser.
          </p>
        </div>
      </section>

      <section className="mt-10 border-t border-white/10 pt-10">
        <h2 className="font-display text-2xl font-bold text-[#F8FAFC]">Games &amp; Categories</h2>
        <p className="mt-3 max-w-[68ch] text-sm leading-relaxed text-[#CBD5E1]">
          Our catalog spans five categories—3D, Racing, Adventure, Puzzle, and Arcade—with built-in originals designed for quick sessions and replayability:
        </p>
        <ul className="mt-5 grid grid-cols-1 gap-4 text-sm text-[#CBD5E1] sm:grid-cols-2">
          <li className="rounded-xl border border-white/10 bg-[#10151F] p-4">
            <span className="font-display text-base font-bold text-[#F8FAFC]">Neon Drift 3D</span>
            <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">
              Procedural Three.js 3D endless hover-runner with lane dodging and energy pickups.
            </p>
          </li>
          <li className="rounded-xl border border-white/10 bg-[#10151F] p-4">
            <span className="font-display text-base font-bold text-[#F8FAFC]">Turbo Apex</span>
            <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">
              Top-down HTML5 Canvas highway racer featuring nitro boost and escalating traffic speeds.
            </p>
          </li>
          <li className="rounded-xl border border-white/10 bg-[#10151F] p-4">
            <span className="font-display text-base font-bold text-[#F8FAFC]">Cyber Maze</span>
            <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">
              Grid-based adventure game where you collect data cores and reach the exit portal.
            </p>
          </li>
          <li className="rounded-xl border border-white/10 bg-[#10151F] p-4">
            <span className="font-display text-base font-bold text-[#F8FAFC]">Hexa Flip</span>
            <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">
              Strategic color-flipping logic puzzle with undo, stage progression, and move tracking.
            </p>
          </li>
          <li className="rounded-xl border border-white/10 bg-[#10151F] p-4">
            <span className="font-display text-base font-bold text-[#F8FAFC]">Star Breaker</span>
            <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">
              Classic arcade brick breaker with combo multipliers, lives, and keyboard or pointer control.
            </p>
          </li>
          <li className="rounded-xl border border-white/10 bg-[#10151F] p-4">
            <span className="font-display text-base font-bold text-[#F8FAFC]">Pulse Jump</span>
            <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">
              Precision timing platform jumper with charge-based leaps and procedural gaps.
            </p>
          </li>
        </ul>
      </section>

      <section className="mt-10 border-t border-white/10 pt-10 space-y-3">
        <h2 className="font-display text-2xl font-bold text-[#F8FAFC]">Our Approach</h2>
        <p className="max-w-[68ch] text-sm leading-relaxed text-[#CBD5E1]">
          PLAYZILLA is focused on straightforward browser entertainment. We keep game progress local to your browser via <code className="font-mono text-xs text-[#38BDF8]">localStorage</code>, avoid unnecessary account walls, and do not currently run third-party advertising networks or analytics trackers. Players and organizers can also use Game Studio to organize or test custom HTML5 game links locally in their own browser.
        </p>
      </section>

      <div className="mt-10 flex flex-wrap items-center gap-3 border-t border-white/10 pt-8">
        <button
          type="button"
          onClick={() => onNavigate({ page: 'games', category: 'All' })}
          className="rounded-lg bg-[#22C55E] px-5 py-2.5 text-sm font-bold text-[#052E16] hover:bg-[#4ADE80] transition-colors cursor-pointer"
        >
          Explore Games
        </button>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'contact' })}
          className="rounded-lg border border-white/15 px-5 py-2.5 text-sm font-semibold text-[#F1F5F9] hover:border-[#38BDF8]/50 transition-colors cursor-pointer"
        >
          Contact Us
        </button>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'privacy' })}
          className="px-2 py-2 text-sm text-[#94A3B8] hover:text-[#38BDF8] transition-colors cursor-pointer"
        >
          Privacy Policy
        </button>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'terms' })}
          className="px-2 py-2 text-sm text-[#94A3B8] hover:text-[#38BDF8] transition-colors cursor-pointer"
        >
          Terms and Conditions
        </button>
      </div>
    </div>
  );
}

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Game Suggestion');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [recentCount, setRecentCount] = useState(() => loadContactMessages().length);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    saveContactMessage({
      name: name.trim(),
      email: email.trim(),
      topic,
      message: message.trim(),
    });
    setSubmitted(true);
    setRecentCount((c) => c + 1);
    setName('');
    setEmail('');
    setMessage('');
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="font-display text-4xl font-bold text-[#F8FAFC]">Contact PLAYZILLA</h1>
      <p className="mt-3 text-base text-[#94A3B8]">
        Submit a game idea, report a bug, or share feedback about performance on your device.
      </p>

      <div className="mt-6 flex items-center gap-2 text-sm text-[#38BDF8]">
        <Mail className="h-4 w-4" aria-hidden="true" />
        <span>hello@playzilla.games</span>
      </div>

      {submitted ? (
        <div className="mt-8 rounded-xl border border-[#22C55E]/40 bg-[#10151F] p-8 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-[#22C55E]" aria-hidden="true" />
          <h2 className="mt-3 font-display text-2xl font-bold text-[#F8FAFC]">Message Recorded</h2>
          <p className="mt-2 text-sm text-[#94A3B8]">
            Thanks for reaching out. Your message has been saved locally ({recentCount} total sent in this browser).
          </p>
          <button
            type="button"
            onClick={() => setSubmitted(false)}
            className="mt-5 rounded-lg bg-[#22C55E] px-5 py-2.5 text-sm font-bold text-[#052E16] cursor-pointer"
          >
            Send Another Message
          </button>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="mt-8 space-y-5 rounded-xl border border-white/10 bg-[#10151F] p-6"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="c-name" className="block text-xs font-medium text-[#CBD5E1]">
                Your Name *
              </label>
              <input
                id="c-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Rivera"
                className="mt-1.5 h-11 w-full rounded-lg border border-white/12 bg-[#090C12] px-3 text-sm text-[#F1F5F9] focus:border-[#38BDF8] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="c-email" className="block text-xs font-medium text-[#CBD5E1]">
                Email Address *
              </label>
              <input
                id="c-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="alex@example.com"
                className="mt-1.5 h-11 w-full rounded-lg border border-white/12 bg-[#090C12] px-3 text-sm text-[#F1F5F9] focus:border-[#38BDF8] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="c-topic" className="block text-xs font-medium text-[#CBD5E1]">
              Topic
            </label>
            <select
              id="c-topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-lg border border-white/12 bg-[#090C12] px-3 text-sm text-[#F1F5F9] focus:border-[#38BDF8] focus:outline-none"
            >
              <option>Game Suggestion</option>
              <option>Bug Report</option>
              <option>Submit an HTML5 Game</option>
              <option>General Feedback</option>
            </select>
          </div>

          <div>
            <label htmlFor="c-msg" className="block text-xs font-medium text-[#CBD5E1]">
              Message *
            </label>
            <textarea
              id="c-msg"
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tell us how we can improve PLAYZILLA..."
              className="mt-1.5 w-full rounded-lg border border-white/12 bg-[#090C12] p-3 text-sm text-[#F1F5F9] focus:border-[#38BDF8] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#38BDF8] px-6 text-sm font-bold text-[#082F49] hover:bg-[#7DD3FC] transition-colors cursor-pointer"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span>Send Message</span>
          </button>
        </form>
      )}
    </div>
  );
}

export function PrivacyPage({ onNavigate }: InfoPageProps) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="font-display text-4xl font-bold tracking-tight text-[#F8FAFC] sm:text-5xl">
        Privacy Policy
      </h1>
      <p className="mt-2 text-xs text-[#64748B]">Last updated: December 2026</p>
      <p className="mt-5 max-w-[68ch] text-sm leading-relaxed text-[#CBD5E1]">
        This Privacy Policy explains how PLAYZILLA handles information when you visit this free online browser gaming portal. PLAYZILLA does not require account registration, login credentials, or payment details to play games.
      </p>

      <div className="mt-10 space-y-8 border-t border-white/10 pt-8 text-sm leading-relaxed text-[#CBD5E1]">
        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#F8FAFC]">
            1. Information We Collect &amp; Local Browser Storage
          </h2>
          <p>
            PLAYZILLA does not maintain a user database or collect personal profiles on a remote server. To remember your preferences and gameplay progress on your own device, the site stores data locally in your browser&apos;s <code className="font-mono text-xs text-[#38BDF8]">localStorage</code>:
          </p>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[#94A3B8]">
            <li>
              <strong className="text-[#E2E8F0]">High scores</strong> (<code className="font-mono text-xs text-[#38BDF8]">playzilla_high_scores_v1</code>)
            </li>
            <li>
              <strong className="text-[#E2E8F0]">Favorite games</strong> (<code className="font-mono text-xs text-[#38BDF8]">playzilla_favorites_v1</code>)
            </li>
            <li>
              <strong className="text-[#E2E8F0]">Recently played games</strong> (<code className="font-mono text-xs text-[#38BDF8]">playzilla_recent_v1</code>)
            </li>
            <li>
              <strong className="text-[#E2E8F0]">Audio mute preference</strong> (<code className="font-mono text-xs text-[#38BDF8]">playzilla_muted_v1</code>)
            </li>
            <li>
              <strong className="text-[#E2E8F0]">Custom and hidden Game Studio catalog entries</strong> (<code className="font-mono text-xs text-[#38BDF8]">playzilla_custom_games_v1</code>, <code className="font-mono text-xs text-[#38BDF8]">playzilla_hidden_games_v1</code>)
            </li>
            <li>
              <strong className="text-[#E2E8F0]">Contact form submissions</strong> (<code className="font-mono text-xs text-[#38BDF8]">playzilla_contact_messages_v1</code>) — saved only inside your browser; no backend email service is currently connected.
            </li>
          </ul>
          <p className="pt-1 text-[#94A3B8]">
            This data stays on your device and is not transmitted to PLAYZILLA servers or sold to third parties.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#F8FAFC]">2. Cookies</h2>
          <p>
            PLAYZILLA itself does not set first-party tracking, advertising, or preference cookies. Gameplay settings and saved progress rely on browser <code className="font-mono text-xs text-[#38BDF8]">localStorage</code> instead of cookies. Standard web hosting infrastructure or any external website you choose to open through a custom embedded game may use cookies independently under its own policies.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#F8FAFC]">3. Analytics</h2>
          <p>
            Third-party analytics and visitor tracking scripts (such as Google Analytics or behavioral trackers) are <strong className="text-[#F8FAFC]">not currently configured or active</strong> on PLAYZILLA. If analytics tools are ever added in the future to understand site performance or game popularity, this Privacy Policy will be updated before they are enabled.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#F8FAFC]">4. Advertising</h2>
          <p>
            Third-party advertising networks and ad-serving scripts are <strong className="text-[#F8FAFC]">not currently active</strong> on PLAYZILLA. No targeted or personalized ads are displayed by the portal at this time. If advertising is introduced in the future, this Privacy Policy will be updated to clearly disclose any ad partners and cookie practices.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#F8FAFC]">
            5. Third-Party Services &amp; Embedded Games
          </h2>
          <p>
            While built-in PLAYZILLA games run locally in your browser without third-party tracking scripts, a few external network interactions may occur:
          </p>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[#94A3B8]">
            <li>
              <strong className="text-[#E2E8F0]">Google Fonts:</strong> PLAYZILLA loads display and body typefaces (<span className="text-[#CBD5E1]">Chakra Petch</span>, <span className="text-[#CBD5E1]">Plus Jakarta Sans</span>, and <span className="text-[#CBD5E1]">JetBrains Mono</span>) from Google Fonts (<code className="font-mono text-xs text-[#38BDF8]">fonts.googleapis.com</code> and <code className="font-mono text-xs text-[#38BDF8]">fonts.gstatic.com</code>). Standard request metadata such as your IP address and browser type may be received by Google when fetching these files.
            </li>
            <li>
              <strong className="text-[#E2E8F0]">Hosting Infrastructure:</strong> The site is delivered through standard web hosting infrastructure, which may process routine technical request logs (such as IP address, browser user-agent, requested URL, and timestamp) to serve pages reliably and protect against abuse.
            </li>
            <li>
              <strong className="text-[#E2E8F0]">Optional External Embedded Games:</strong> If you manually add and launch an external HTML5 game URL using Game Studio, that external page loads inside a sandboxed <code className="font-mono text-xs text-[#38BDF8]">&lt;iframe&gt;</code> and is governed exclusively by the third-party host&apos;s own privacy policy, cookies, and terms.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#F8FAFC]">6. Children&apos;s Privacy</h2>
          <p>
            PLAYZILLA does not offer user accounts, public chat, or social profiles, and does not knowingly collect personal information from children or other visitors on any server. If you are a parent or guardian and have questions about local browser data, clearing the browser&apos;s site data removes all locally stored items immediately.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#F8FAFC]">
            7. Managing &amp; Deleting Your Data
          </h2>
          <p>
            Because all PLAYZILLA game data is stored locally in your browser, you remain in full control. You can view, clear, or permanently delete all saved high scores, favorites, recently played entries, preferences, contact entries, and custom catalog items at any time by clearing site data or <code className="font-mono text-xs text-[#38BDF8]">localStorage</code> in your browser settings.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#F8FAFC]">8. Changes to This Policy</h2>
          <p>
            This Privacy Policy may be updated when new games, technical features, or optional services are added to PLAYZILLA. Any revisions will be posted on this page with an updated &quot;Last updated&quot; date.
          </p>
        </section>
      </div>

      <div className="mt-10 flex flex-wrap gap-4 border-t border-white/10 pt-6 text-sm">
        <button
          type="button"
          onClick={() => onNavigate({ page: 'terms' })}
          className="text-[#38BDF8] hover:text-[#7DD3FC] transition-colors cursor-pointer"
        >
          Terms and Conditions
        </button>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'about' })}
          className="text-[#94A3B8] hover:text-[#F8FAFC] transition-colors cursor-pointer"
        >
          About Us
        </button>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'contact' })}
          className="text-[#94A3B8] hover:text-[#F8FAFC] transition-colors cursor-pointer"
        >
          Contact
        </button>
      </div>
    </div>
  );
}

export function TermsPage({ onNavigate }: InfoPageProps) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="font-display text-4xl font-bold tracking-tight text-[#F8FAFC] sm:text-5xl">
        Terms and Conditions
      </h1>
      <p className="mt-2 text-xs text-[#64748B]">Last updated: December 2026</p>
      <p className="mt-5 max-w-[68ch] text-sm leading-relaxed text-[#CBD5E1]">
        Welcome to PLAYZILLA, a free online browser gaming portal. By accessing or using this website and its games, you agree to these Terms and Conditions. If you do not agree with any part of these terms, please stop using the website.
      </p>

      <div className="mt-10 space-y-8 border-t border-white/10 pt-8 text-sm leading-relaxed text-[#CBD5E1]">
        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#F8FAFC]">
            1. Free Access &amp; Permitted Use
          </h2>
          <p>
            PLAYZILLA is provided free of charge for personal, non-commercial browser entertainment. You may browse the catalog, play built-in HTML5 and Three.js games, and manage your local preferences. You may not copy, resell, redistribute, or republish PLAYZILLA&apos;s original branding, artwork, layout, or source code as your own without permission.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#F8FAFC]">
            2. User Responsibilities &amp; Acceptable Use
          </h2>
          <p>When using PLAYZILLA, you agree not to:</p>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[#94A3B8]">
            <li>Attempt to disrupt, overload, interfere with, or exploit the website or its hosting infrastructure.</li>
            <li>Use the website for unlawful, fraudulent, abusive, or harmful activities.</li>
            <li>Bypass security measures, including iframe sandboxing used for external embedded games.</li>
            <li>Add or share external game URLs through Game Studio that contain malware, deceptive content, or material you do not have the right to use.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#F8FAFC]">
            3. Custom &amp; Third-Party Embedded Games
          </h2>
          <p>
            PLAYZILLA includes a local Game Studio feature that allows you to add external HTML5 game links to your own browser view. External websites load independently and are not controlled, endorsed, or moderated by PLAYZILLA. You are responsible for reviewing the safety, legality, and licensing of any external link you choose to add or open, and third-party sites are governed by their own terms and privacy policies.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#F8FAFC]">
            4. Local Data &amp; Saved Progress
          </h2>
          <p>
            High scores, favorites, recently played history, audio preferences, and Game Studio catalog edits are stored locally in your browser&apos;s <code className="font-mono text-xs text-[#38BDF8]">localStorage</code>. Because no cloud accounts are used, progress does not sync across devices and may be lost if you clear browser data, switch browsers, or use private browsing mode.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#F8FAFC]">
            5. Availability &amp; Disclaimer of Warranties
          </h2>
          <p>
            PLAYZILLA and all built-in games are provided on an &quot;as is&quot; and &quot;as available&quot; basis without warranties of any kind, whether express or implied, including uninterrupted access, accuracy, or error-free gameplay. Graphics and gameplay performance—especially for WebGL 3D titles such as Neon Drift 3D—depend on your device hardware, browser version, and graphics settings.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#F8FAFC]">
            6. Limitation of Liability
          </h2>
          <p>
            To the fullest extent permitted by applicable law, PLAYZILLA and its maintainers will not be liable for any indirect, incidental, or consequential damages arising from your use of (or inability to use) this website, loss of locally saved scores or browser data, or interactions with third-party embedded websites.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#F8FAFC]">
            7. Changes to Games &amp; Terms
          </h2>
          <p>
            Games, features, and site content may be added, modified, or removed at any time without prior notice. These Terms and Conditions may also be updated periodically. Continuing to use PLAYZILLA after updates are published indicates your acceptance of the revised terms.
          </p>
        </section>
      </div>

      <div className="mt-10 flex flex-wrap gap-4 border-t border-white/10 pt-6 text-sm">
        <button
          type="button"
          onClick={() => onNavigate({ page: 'privacy' })}
          className="text-[#38BDF8] hover:text-[#7DD3FC] transition-colors cursor-pointer"
        >
          Privacy Policy
        </button>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'about' })}
          className="text-[#94A3B8] hover:text-[#F8FAFC] transition-colors cursor-pointer"
        >
          About Us
        </button>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'contact' })}
          className="text-[#94A3B8] hover:text-[#F8FAFC] transition-colors cursor-pointer"
        >
          Contact
        </button>
      </div>
    </div>
  );
}
