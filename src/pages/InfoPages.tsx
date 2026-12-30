import { useState, type FormEvent } from 'react';
import { Info, Mail, Send, User } from 'lucide-react';
import type { AppRoute } from '../types/game';
import { buildPath, handleInternalLinkClick } from '../utils/routing';

interface InfoPageProps {
  onNavigate: (next: AppRoute) => void;
}

export function AboutPage({ onNavigate }: InfoPageProps) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="font-display text-4xl font-bold tracking-tight text-[#F8FAFC] sm:text-5xl">
        About PLAYZILLA
      </h1>
      <p className="mt-4 font-display text-xl font-semibold text-[#4ADE80]">
        Welcome to PLAYZILLA – Your World of Browser Gaming!
      </p>
      <div className="mt-4 max-w-[68ch] space-y-3 text-base leading-relaxed text-[#CBD5E1]">
        <p>
          PLAYZILLA was created with a simple idea: gaming should be easy to access, enjoyable, and available to everyone.
        </p>
        <p>
          The goal is to build a place where people can discover and enjoy fun browser games directly from their devices without complicated installations or unnecessary steps.
        </p>
      </div>

      <section className="mt-10 border-t border-white/10 pt-10">
        <h2 className="font-display text-2xl font-bold text-[#F8FAFC]">What We Focus On</h2>
        <p className="mt-2 max-w-[68ch] text-sm leading-relaxed text-[#94A3B8]">
          PLAYZILLA is being developed with a focus on:
        </p>
        <ul className="mt-4 max-w-[68ch] space-y-2.5 text-sm leading-relaxed text-[#CBD5E1]">
          <li className="flex items-start gap-2.5">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#22C55E]" aria-hidden="true" />
            <span>Simple and enjoyable browser gaming.</span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#38BDF8]" aria-hidden="true" />
            <span>Easy access across desktop, tablet, and mobile devices.</span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#FACC15]" aria-hidden="true" />
            <span>A growing collection of different game genres.</span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#22C55E]" aria-hidden="true" />
            <span>A clean, user-friendly gaming experience.</span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#38BDF8]" aria-hidden="true" />
            <span>Continuous improvements based on player feedback.</span>
          </li>
        </ul>
      </section>

      <section className="mt-10 grid grid-cols-1 gap-8 border-t border-white/10 pt-10 md:grid-cols-3">
        <div className="space-y-3 md:col-span-2">
          <h2 className="font-display text-2xl font-bold text-[#F8FAFC]">
            A Personal Project with a Vision
          </h2>
          <p className="max-w-[65ch] text-sm leading-relaxed text-[#CBD5E1]">
            PLAYZILLA is an independent gaming project created by Vaghela Vishnu.
          </p>
          <p className="max-w-[65ch] text-sm leading-relaxed text-[#CBD5E1]">
            The vision is to gradually grow PLAYZILLA into a reliable and enjoyable online gaming destination where players can discover new games, enjoy their free time, and return for more fun.
          </p>
          <p className="max-w-[65ch] text-sm leading-relaxed text-[#94A3B8]">
            This project is being built step by step with a focus on quality, creativity, and continuous improvement.
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#10151F] p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#38BDF8]">
            <User className="h-4 w-4" aria-hidden="true" />
            <span>Founder &amp; Creator</span>
          </div>
          <p className="mt-3 font-display text-2xl font-bold text-[#F8FAFC]">Vaghela Vishnu</p>
          <p className="mt-1.5 text-xs leading-relaxed text-[#94A3B8]">
            Independent creator building PLAYZILLA one update at a time.
          </p>
          <a
            href="mailto:vaghelavishnu0124@gmail.com"
            className="mt-4 inline-flex items-center gap-2 break-all text-xs font-medium text-[#4ADE80] hover:text-[#86EFAC] transition-colors"
          >
            <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>vaghelavishnu0124@gmail.com</span>
          </a>
        </div>
      </section>

      <div className="mt-10 flex flex-wrap items-center gap-3 border-t border-white/10 pt-8">
        <a
          href={buildPath({ page: 'games', category: 'All' })}
          onClick={(e) => handleInternalLinkClick(e, { page: 'games', category: 'All' }, onNavigate)}
          className="rounded-lg bg-[#22C55E] px-5 py-2.5 text-sm font-bold text-[#052E16] hover:bg-[#4ADE80] transition-colors"
        >
          Explore Games
        </a>
        <a
          href={buildPath({ page: 'contact' })}
          onClick={(e) => handleInternalLinkClick(e, { page: 'contact' }, onNavigate)}
          className="rounded-lg border border-white/15 px-5 py-2.5 text-sm font-semibold text-[#F1F5F9] hover:border-[#38BDF8]/50 transition-colors"
        >
          Contact Us
        </a>
        <a
          href={buildPath({ page: 'privacy' })}
          onClick={(e) => handleInternalLinkClick(e, { page: 'privacy' }, onNavigate)}
          className="px-2 py-2 text-sm text-[#94A3B8] hover:text-[#38BDF8] transition-colors"
        >
          Privacy Policy
        </a>
        <a
          href={buildPath({ page: 'terms' })}
          onClick={(e) => handleInternalLinkClick(e, { page: 'terms' }, onNavigate)}
          className="px-2 py-2 text-sm text-[#94A3B8] hover:text-[#38BDF8] transition-colors"
        >
          Terms and Conditions
        </a>
      </div>
    </div>
  );
}

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Game Suggestion');
  const [message, setMessage] = useState('');
  const [notConnectedNotice, setNotConnectedNotice] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setNotConnectedNotice(true);
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="font-display text-4xl font-bold tracking-tight text-[#F8FAFC] sm:text-5xl">
        Contact PLAYZILLA
      </h1>
      <p className="mt-4 font-display text-xl font-semibold text-[#38BDF8]">
        We&apos;d Love to Hear From You!
      </p>
      <p className="mt-2 max-w-[65ch] text-base leading-relaxed text-[#CBD5E1]">
        Your feedback helps PLAYZILLA improve.
      </p>

      <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div className="rounded-xl border border-white/10 bg-[#10151F] p-5">
          <h2 className="font-display text-base font-bold text-[#F8FAFC]">Contact us for:</h2>
          <ul className="mt-3 space-y-2 text-sm text-[#CBD5E1]">
            <li className="flex items-start gap-2.5">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#22C55E]" aria-hidden="true" />
              <span>Game suggestions.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#38BDF8]" aria-hidden="true" />
              <span>Bug reports.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#FACC15]" aria-hidden="true" />
              <span>Website performance issues.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#22C55E]" aria-hidden="true" />
              <span>HTML5 game submissions.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#38BDF8]" aria-hidden="true" />
              <span>General feedback and questions.</span>
            </li>
          </ul>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#10151F] p-5">
          <div className="space-y-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                Founder &amp; Creator
              </p>
              <p className="mt-1 flex items-center gap-2 font-display text-lg font-bold text-[#F8FAFC]">
                <User className="h-4 w-4 text-[#4ADE80]" aria-hidden="true" />
                <span>Vaghela Vishnu</span>
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                Email
              </p>
              <a
                href="mailto:vaghelavishnu0124@gmail.com"
                className="mt-1 inline-flex items-center gap-2 break-all text-sm font-medium text-[#38BDF8] hover:text-[#7DD3FC] transition-colors"
              >
                <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>vaghelavishnu0124@gmail.com</span>
              </a>
            </div>
          </div>
          <p className="mt-5 text-xs leading-relaxed text-[#94A3B8]">
            Clicking the email address opens your default email app directly.
          </p>
        </div>
      </div>

      <div
        role="note"
        className="mt-8 flex items-start gap-3 rounded-xl border border-[#FACC15]/30 bg-[#10151F] p-4 text-sm leading-relaxed text-[#CBD5E1]"
      >
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#FACC15]" aria-hidden="true" />
        <p>
          This contact form is not currently connected to a backend or email delivery service, so it cannot send or receive messages yet. To get in touch right now, please email{' '}
          <a
            href="mailto:vaghelavishnu0124@gmail.com"
            className="font-medium text-[#38BDF8] underline underline-offset-2 hover:text-[#7DD3FC] break-all"
          >
            vaghelavishnu0124@gmail.com
          </a>{' '}
          directly.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-6 space-y-5 rounded-xl border border-white/10 bg-[#10151F] p-6"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="c-name" className="block text-xs font-medium text-[#CBD5E1]">
              Name *
            </label>
            <input
              id="c-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              className="mt-1.5 h-11 w-full rounded-lg border border-white/12 bg-[#090C12] px-3 text-sm text-[#F1F5F9] placeholder:text-[#64748B] focus:border-[#38BDF8] focus:outline-none"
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
              placeholder="you@example.com"
              className="mt-1.5 h-11 w-full rounded-lg border border-white/12 bg-[#090C12] px-3 text-sm text-[#F1F5F9] placeholder:text-[#64748B] focus:border-[#38BDF8] focus:outline-none"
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
            <option>Website Performance Issue</option>
            <option>HTML5 Game Submission</option>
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
            placeholder="Share your feedback, bug report, or game idea..."
            className="mt-1.5 w-full rounded-lg border border-white/12 bg-[#090C12] p-3 text-sm text-[#F1F5F9] placeholder:text-[#64748B] focus:border-[#38BDF8] focus:outline-none"
          />
        </div>

        {notConnectedNotice && (
          <div
            role="alert"
            className="rounded-lg border border-[#FACC15]/40 bg-[#090C12] px-4 py-3 text-sm leading-relaxed text-[#E2E8F0]"
          >
            Your message was not sent because this form is not yet connected to an email or backend service. Please send your message directly to{' '}
            <a
              href="mailto:vaghelavishnu0124@gmail.com"
              className="font-medium text-[#38BDF8] underline underline-offset-2 hover:text-[#7DD3FC] break-all"
            >
              vaghelavishnu0124@gmail.com
            </a>
            .
          </div>
        )}

        <button
          type="submit"
          className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#38BDF8] px-6 text-sm font-bold text-[#082F49] hover:bg-[#7DD3FC] transition-colors cursor-pointer"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          <span>Send Message</span>
        </button>
      </form>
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
              <strong className="text-[#E2E8F0]">3D graphics &amp; audio settings</strong> (<code className="font-mono text-xs text-[#38BDF8]">playzilla_graphics_quality_v1</code>, <code className="font-mono text-xs text-[#38BDF8]">playzilla_audio_volume_v1</code>, <code className="font-mono text-xs text-[#38BDF8]">playzilla_motion_blur_v1</code>)
            </li>
            <li>
              <strong className="text-[#E2E8F0]">Custom and hidden Game Studio catalog entries</strong> (<code className="font-mono text-xs text-[#38BDF8]">playzilla_custom_games_v1</code>, <code className="font-mono text-xs text-[#38BDF8]">playzilla_hidden_games_v1</code>)
            </li>
          </ul>
          <p className="pt-2 text-[#94A3B8]">
            The on-site contact form is not currently connected to a backend or email delivery service, so it does not transmit or save submitted messages. Inquiries sent via the clickable email address are handled directly by your email provider.
          </p>
          <p className="pt-1 text-[#94A3B8]">
            This data stays on your device and is not transmitted to PLAYZILLA servers or sold to third parties.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#F8FAFC]">2. Cookies &amp; Consent Status</h2>
          <p>
            PLAYZILLA itself does not currently set first-party tracking, advertising, or preference cookies. Gameplay settings and saved progress rely on browser <code className="font-mono text-xs text-[#38BDF8]">localStorage</code> instead of cookies. Standard web hosting infrastructure or any external website you choose to open through a custom embedded game may use cookies independently under its own policies.
          </p>
          <p className="text-[#94A3B8]">
            <strong className="text-[#E2E8F0]">Cookie consent banner status:</strong> PLAYZILLA does <strong className="text-[#E2E8F0]">not currently have a cookie consent management banner (CMP)</strong> implemented because no first-party or third-party advertising or analytics cookies are currently active on the site.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#F8FAFC]">3. Analytics</h2>
          <p>
            Third-party analytics and visitor tracking scripts (such as Google Analytics or behavioral trackers) are <strong className="text-[#F8FAFC]">not currently configured or active</strong> on PLAYZILLA. If analytics tools are ever added in the future to understand site performance or game popularity, this Privacy Policy will be updated before they are enabled.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[#F8FAFC]">
            4. Advertising &amp; Future Google AdSense Disclosures
          </h2>
          <p>
            Advertising networks and Google AdSense ad-serving scripts are <strong className="text-[#F8FAFC]">not currently installed or active</strong> on PLAYZILLA, and no personalized or non-personalized ads are displayed on the site at this time.
          </p>
          <p>
            If PLAYZILLA is approved for and later enables <strong className="text-[#F8FAFC]">Google AdSense</strong> to help keep browser games free, the following practices would apply:
          </p>
          <ul className="mt-2 list-disc space-y-2 pl-5 text-[#94A3B8]">
            <li>
              <strong className="text-[#E2E8F0]">Third-Party Vendors &amp; Cookies:</strong> Third-party vendors, including Google, use cookies (including advertising cookies) to serve ads based on a user&apos;s prior visits to PLAYZILLA or other websites on the internet.
            </li>
            <li>
              <strong className="text-[#E2E8F0]">Ad Personalization &amp; Data Use:</strong> Google&apos;s use of advertising cookies enables Google and its partners to serve ads to users based on their visit to this site and/or other sites. Learn how Google uses information from sites that use its services at{' '}
              <a
                href="https://policies.google.com/technologies/partner-sites"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#38BDF8] underline underline-offset-2 hover:text-[#7DD3FC]"
              >
                policies.google.com/technologies/partner-sites
              </a>
              .
            </li>
            <li>
              <strong className="text-[#E2E8F0]">Opting Out of Personalized Advertising:</strong> Users may opt out of personalized advertising by visiting{' '}
              <a
                href="https://myadcenter.google.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#38BDF8] underline underline-offset-2 hover:text-[#7DD3FC]"
              >
                Google My Ad Center
              </a>{' '}
              or{' '}
              <a
                href="https://adssettings.google.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#38BDF8] underline underline-offset-2 hover:text-[#7DD3FC]"
              >
                Google Ads Settings
              </a>
              . You can also opt out of some third-party vendors&apos; uses of cookies for personalized advertising by visiting{' '}
              <a
                href="https://www.aboutads.info/choices/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#38BDF8] underline underline-offset-2 hover:text-[#7DD3FC]"
              >
                www.aboutads.info/choices
              </a>
              .
            </li>
          </ul>

          <div className="mt-3 rounded-xl border border-[#38BDF8]/25 bg-[#10151F] p-4 space-y-2">
            <h3 className="font-display text-base font-bold text-[#F8FAFC]">
              EEA, UK, and Switzerland Consent Requirements
            </h3>
            <p className="text-xs leading-relaxed text-[#CBD5E1]">
              Before serving Google AdSense ads to visitors in the European Economic Area (EEA), the United Kingdom (UK), or Switzerland, PLAYZILLA must implement a <strong className="text-[#F8FAFC]">Google-certified Consent Management Platform (CMP)</strong> that supports the IAB Europe Transparency &amp; Consent Framework (TCF v2.2) — for example, Google&apos;s built-in Privacy &amp; Messaging CMP available inside Google AdSense — to collect and manage valid user consent for cookies and ad personalization.
            </p>
            <p className="text-xs leading-relaxed text-[#94A3B8]">
              This policy will be updated with the active CMP details, vendor list, and consent withdrawal instructions before advertising is enabled.
            </p>
          </div>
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
              <strong className="text-[#E2E8F0]">Hosting Infrastructure:</strong> The site is delivered through standard web hosting infrastructure (Cloudflare Workers static hosting), which may process routine technical request logs (such as IP address, browser user-agent, requested URL, and timestamp) to serve pages reliably and protect against abuse.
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
            Because all PLAYZILLA game data is stored locally in your browser, you remain in full control. You can view, clear, or permanently delete all saved high scores, favorites, recently played entries, preferences, and custom catalog items at any time by clearing site data or <code className="font-mono text-xs text-[#38BDF8]">localStorage</code> in your browser settings.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#F8FAFC]">8. Contact &amp; Changes to This Policy</h2>
          <p>
            This Privacy Policy may be updated when new games, technical features, advertising partners, or consent tools are added to PLAYZILLA. Any revisions will be posted on this page with an updated &quot;Last updated&quot; date.
          </p>
          <p className="text-[#94A3B8]">
            For privacy questions, contact founder <strong className="text-[#E2E8F0]">Vaghela Vishnu</strong> at{' '}
            <a
              href="mailto:vaghelavishnu0124@gmail.com"
              className="font-medium text-[#38BDF8] underline underline-offset-2 hover:text-[#7DD3FC] break-all"
            >
              vaghelavishnu0124@gmail.com
            </a>
            .
          </p>
        </section>
      </div>

      <div className="mt-10 flex flex-wrap gap-4 border-t border-white/10 pt-6 text-sm">
        <a
          href={buildPath({ page: 'terms' })}
          onClick={(e) => handleInternalLinkClick(e, { page: 'terms' }, onNavigate)}
          className="text-[#38BDF8] hover:text-[#7DD3FC] transition-colors"
        >
          Terms and Conditions
        </a>
        <a
          href={buildPath({ page: 'disclaimer' })}
          onClick={(e) => handleInternalLinkClick(e, { page: 'disclaimer' }, onNavigate)}
          className="text-[#94A3B8] hover:text-[#F8FAFC] transition-colors"
        >
          Disclaimer
        </a>
        <a
          href={buildPath({ page: 'about' })}
          onClick={(e) => handleInternalLinkClick(e, { page: 'about' }, onNavigate)}
          className="text-[#94A3B8] hover:text-[#F8FAFC] transition-colors"
        >
          About Us
        </a>
        <a
          href={buildPath({ page: 'contact' })}
          onClick={(e) => handleInternalLinkClick(e, { page: 'contact' }, onNavigate)}
          className="text-[#94A3B8] hover:text-[#F8FAFC] transition-colors"
        >
          Contact
        </a>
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
        <a
          href={buildPath({ page: 'privacy' })}
          onClick={(e) => handleInternalLinkClick(e, { page: 'privacy' }, onNavigate)}
          className="text-[#38BDF8] hover:text-[#7DD3FC] transition-colors"
        >
          Privacy Policy
        </a>
        <a
          href={buildPath({ page: 'about' })}
          onClick={(e) => handleInternalLinkClick(e, { page: 'about' }, onNavigate)}
          className="text-[#94A3B8] hover:text-[#F8FAFC] transition-colors"
        >
          About Us
        </a>
        <a
          href={buildPath({ page: 'contact' })}
          onClick={(e) => handleInternalLinkClick(e, { page: 'contact' }, onNavigate)}
          className="text-[#94A3B8] hover:text-[#F8FAFC] transition-colors"
        >
          Contact
        </a>
      </div>
    </div>
  );
}
