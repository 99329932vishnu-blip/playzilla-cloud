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
      <h1 className="font-display text-4xl font-bold text-[#F8FAFC]">About PLAYZILLA</h1>
      <p className="mt-4 max-w-[68ch] text-base leading-relaxed text-[#CBD5E1]">
        PLAYZILLA is an instant browser gaming portal engineered for speed, accessibility, and zero-friction play. Instead of heavy downloads or bloated ads, every game launches directly in the browser using lightweight HTML5 Canvas and procedural Three.js WebGL graphics.
      </p>

      <div className="mt-10 grid grid-cols-1 gap-8 border-t border-white/10 pt-10 sm:grid-cols-2">
        <div>
          <h2 className="font-display text-xl font-bold text-[#4ADE80]">Performance First</h2>
          <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
            Game bundles and 3D scenes are strictly lazy-loaded only when a player opens a game page. Assets are generated procedurally in code to cut bandwidth usage and keep older laptops and mobile phones running smoothly.
          </p>
        </div>
        <div>
          <h2 className="font-display text-xl font-bold text-[#38BDF8]">Scalable Architecture</h2>
          <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
            Every title shares a unified game player shell with fullscreen support, audio toggles, loading states, error boundaries, and local high-score saving. New built-in or HTML5 embedded titles can be added in minutes via the registry or Game Studio.
          </p>
        </div>
      </div>

      <div className="mt-10 flex flex-wrap gap-3">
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

export function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
      <h1 className="font-display text-4xl font-bold text-[#F8FAFC]">Privacy Policy</h1>
      <p className="text-xs text-[#64748B]">Last updated: December 2026</p>
      <section className="space-y-2 text-sm leading-relaxed text-[#CBD5E1]">
        <h2 className="font-display text-xl font-bold text-[#F8FAFC]">Local Browser Storage</h2>
        <p>
          PLAYZILLA stores your high scores, saved favorite games, mute preference, and any custom games added via Game Studio directly in your browser&apos;s <code className="font-mono text-xs text-[#38BDF8]">localStorage</code>. We do not require accounts or sell personal data.
        </p>
      </section>
      <section className="space-y-2 text-sm leading-relaxed text-[#CBD5E1]">
        <h2 className="font-display text-xl font-bold text-[#F8FAFC]">Third-Party Embedded Games</h2>
        <p>
          If you add or launch an external HTML5 game URL through Game Studio, that external site operates under its own privacy terms. Built-in PLAYZILLA titles run locally without third-party tracking scripts.
        </p>
      </section>
      <section className="space-y-2 text-sm leading-relaxed text-[#CBD5E1]">
        <h2 className="font-display text-xl font-bold text-[#F8FAFC]">Managing Your Data</h2>
        <p>
          You can clear all locally saved scores, favorites, and custom catalog entries at any time by clearing site data in your browser settings.
        </p>
      </section>
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
      <h1 className="font-display text-4xl font-bold text-[#F8FAFC]">Terms of Service</h1>
      <p className="text-xs text-[#64748B]">Last updated: December 2026</p>
      <section className="space-y-2 text-sm leading-relaxed text-[#CBD5E1]">
        <h2 className="font-display text-xl font-bold text-[#F8FAFC]">Acceptable Use</h2>
        <p>
          PLAYZILLA is provided for personal entertainment. When adding custom HTML5 game links through Game Studio, you are responsible for ensuring you have rights to embed that content and that it is safe for players.
        </p>
      </section>
      <section className="space-y-2 text-sm leading-relaxed text-[#CBD5E1]">
        <h2 className="font-display text-xl font-bold text-[#F8FAFC]">Availability</h2>
        <p>
          Games are provided &quot;as is&quot; without warranties of uninterrupted availability. Browser compatibility, especially for WebGL 3D titles, depends on your device hardware and browser settings.
        </p>
      </section>
      <section className="space-y-2 text-sm leading-relaxed text-[#CBD5E1]">
        <h2 className="font-display text-xl font-bold text-[#F8FAFC]">Updates to Terms</h2>
        <p>
          We may update these terms as new features and games are added to PLAYZILLA. Continued use of the portal indicates acceptance of the latest version.
        </p>
      </section>
    </div>
  );
}
