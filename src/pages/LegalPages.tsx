import { Mail } from 'lucide-react';
import type { AppRoute } from '../types/game';
import { buildPath, handleInternalLinkClick } from '../utils/routing';

interface LegalPageProps {
  onNavigate: (next: AppRoute) => void;
}

function LegalFooterLinks({
  current,
  onNavigate,
}: {
  current: AppRoute['page'];
  onNavigate: (next: AppRoute) => void;
}) {
  const links: Array<{ page: AppRoute['page']; label: string }> = [
    { page: 'privacy', label: 'Privacy Policy' },
    { page: 'terms', label: 'Terms and Conditions' },
    { page: 'copyright', label: 'Copyright Policy' },
    { page: 'disclaimer', label: 'Disclaimer' },
    { page: 'dmca', label: 'Copyright Infringement & DMCA Policy' },
    { page: 'third-party', label: 'Third-Party Content Policy' },
    { page: 'about', label: 'About Us' },
    { page: 'contact', label: 'Contact Us' },
  ];

  return (
    <nav
      aria-label="Legal and policy pages"
      className="mt-10 flex flex-wrap gap-x-5 gap-y-2.5 border-t border-white/10 pt-6 text-sm"
    >
      {links
        .filter((link) => link.page !== current)
        .map((link) => {
          const targetRoute = { page: link.page } as AppRoute;
          return (
            <a
              key={link.page}
              href={buildPath(targetRoute)}
              onClick={(e) => handleInternalLinkClick(e, targetRoute, onNavigate)}
              className="text-[#94A3B8] hover:text-[#38BDF8] transition-colors"
            >
              {link.label}
            </a>
          );
        })}
    </nav>
  );
}

function ContactEmailLink() {
  return (
    <a
      href="mailto:vaghelavishnu0124@gmail.com"
      className="inline-flex items-center gap-1.5 break-all font-medium text-[#38BDF8] underline underline-offset-2 hover:text-[#7DD3FC] transition-colors"
    >
      <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>vaghelavishnu0124@gmail.com</span>
    </a>
  );
}

export function CopyrightPolicyPage({ onNavigate }: LegalPageProps) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="font-display text-4xl font-bold tracking-tight text-[#F8FAFC] sm:text-5xl">
        Copyright Policy
      </h1>
      <p className="mt-2 text-xs text-[#64748B]">Last updated: December 2026</p>
      <p className="mt-5 max-w-[68ch] text-sm leading-relaxed text-[#CBD5E1]">
        PLAYZILLA respects intellectual property rights and expects visitors and contributors to do the same. This policy explains ownership and permitted use of original PLAYZILLA materials and third-party content shown or accessed through the website.
      </p>

      <div className="mt-10 space-y-8 border-t border-white/10 pt-8 text-sm leading-relaxed text-[#CBD5E1]">
        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#F8FAFC]">
            1. Original PLAYZILLA Content
          </h2>
          <p>
            Original PLAYZILLA branding, the PLAYZILLA name and logo styling, website design, layout, original written text, and other original website content created for PLAYZILLA are protected by applicable copyright and intellectual property laws.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#F8FAFC]">
            2. Third-Party Games &amp; Assets
          </h2>
          <p>
            Copyright and other intellectual property rights in any third-party games, images, audio, graphics, fonts, software libraries, and other external assets remain solely with their respective owners. PLAYZILLA does not claim ownership of games, media, or assets that it does not own or create.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#F8FAFC]">
            3. Prohibited Use
          </h2>
          <p>
            Unauthorized copying, reproduction, redistribution, mirroring, modification, or commercial use of PLAYZILLA&apos;s original content—including branding, logo, design, and original text—is prohibited without prior written permission from the founder, Vaghela Vishnu.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#F8FAFC]">
            4. Permissions &amp; Questions
          </h2>
          <p>
            If you have questions about this Copyright Policy, wish to request permission to use original PLAYZILLA content, or believe content requires correction, please contact Vaghela Vishnu at{' '}
            <ContactEmailLink />.
          </p>
          <p className="text-[#94A3B8]">
            To report potentially infringing content, please review our{' '}
            <a
              href={buildPath({ page: 'dmca' })}
              onClick={(e) => handleInternalLinkClick(e, { page: 'dmca' }, onNavigate)}
              className="text-[#38BDF8] underline underline-offset-2 hover:text-[#7DD3FC]"
            >
              Copyright Infringement &amp; DMCA Policy
            </a>
            .
          </p>
        </section>
      </div>

      <LegalFooterLinks current="copyright" onNavigate={onNavigate} />
    </div>
  );
}

export function DisclaimerPage({ onNavigate }: LegalPageProps) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="font-display text-4xl font-bold tracking-tight text-[#F8FAFC] sm:text-5xl">
        Disclaimer
      </h1>
      <p className="mt-2 text-xs text-[#64748B]">Last updated: December 2026</p>
      <p className="mt-5 max-w-[68ch] text-sm leading-relaxed text-[#CBD5E1]">
        Please read this Disclaimer carefully before using PLAYZILLA. It explains the scope of the platform, how games are provided, and important limitations regarding availability and third-party content.
      </p>

      <div className="mt-10 space-y-8 border-t border-white/10 pt-8 text-sm leading-relaxed text-[#CBD5E1]">
        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#F8FAFC]">
            1. Independent Gaming Platform
          </h2>
          <p>
            PLAYZILLA is an independent browser gaming platform created and maintained by Vaghela Vishnu. The website is operated as a personal project and is not represented as a registered corporation or endorsed by any external gaming company.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#F8FAFC]">
            2. Game Ownership &amp; Sources
          </h2>
          <p>
            Depending on the individual title, games available or added on PLAYZILLA may be created for PLAYZILLA or provided by third-party developers. PLAYZILLA does not claim that every game, external link, or embedded experience is developed, owned, or controlled by PLAYZILLA.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#F8FAFC]">
            3. Availability, Performance &amp; Compatibility
          </h2>
          <p>
            Game availability, features, controls, and visual performance may change, be updated, or be removed at any time without notice. Browser and device compatibility—especially for 3D WebGL games—depends on your hardware, operating system, browser version, and internet connection.
          </p>
          <p className="text-[#94A3B8]">
            PLAYZILLA does not guarantee uninterrupted, error-free, or defect-free gameplay, nor does it guarantee that every game or external link is safe, virus-free, or suitable for every device.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#F8FAFC]">
            4. Third-Party Rules &amp; Terms
          </h2>
          <p>
            When accessing third-party games, external websites, or links added through Game Studio, you are responsible for following the applicable rules, terms, and privacy policies of those third-party games and services.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#F8FAFC]">
            5. General Use &amp; Contact
          </h2>
          <p>
            Use of PLAYZILLA is at your own discretion and risk. If you notice a broken game, technical issue, or inaccurate listing, please let Vaghela Vishnu know at <ContactEmailLink />.
          </p>
        </section>
      </div>

      <LegalFooterLinks current="disclaimer" onNavigate={onNavigate} />
    </div>
  );
}

export function DmcaPolicyPage({ onNavigate }: LegalPageProps) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="font-display text-4xl font-bold tracking-tight text-[#F8FAFC] sm:text-5xl">
        Copyright Infringement &amp; DMCA Policy
      </h1>
      <p className="mt-2 text-xs text-[#64748B]">Last updated: December 2026</p>
      <p className="mt-5 max-w-[68ch] text-sm leading-relaxed text-[#CBD5E1]">
        PLAYZILLA takes copyright concerns seriously. If you are a copyright owner—or authorized to act on behalf of one—and believe that content displayed on PLAYZILLA infringes your copyright, you can submit a report using the process below.
      </p>

      <div className="mt-10 space-y-8 border-t border-white/10 pt-8 text-sm leading-relaxed text-[#CBD5E1]">
        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#F8FAFC]">
            1. How to Report Potentially Infringing Content
          </h2>
          <p>
            To help us review your request quickly and accurately, please include all of the following details in your email:
          </p>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[#94A3B8]">
            <li>
              <strong className="text-[#E2E8F0]">Your Name:</strong> Your full name (and the copyright owner&apos;s name if you are acting on someone else&apos;s behalf).
            </li>
            <li>
              <strong className="text-[#E2E8F0]">Contact Email:</strong> A valid email address where we can follow up with you.
            </li>
            <li>
              <strong className="text-[#E2E8F0]">Identification of the Copyrighted Work:</strong> A clear description or link to the original work you believe is infringed.
            </li>
            <li>
              <strong className="text-[#E2E8F0]">Allegedly Infringing URL:</strong> The exact page URL or game link on PLAYZILLA where the material appears.
            </li>
            <li>
              <strong className="text-[#E2E8F0]">Description of the Issue:</strong> An explanation of why you believe the content is unauthorized or infringing, along with any helpful supporting details.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#F8FAFC]">
            2. Where to Send Reports
          </h2>
          <p>Please send copyright infringement reports directly to the founder, Vaghela Vishnu:</p>
          <div className="mt-3 rounded-xl border border-white/10 bg-[#10151F] p-5 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
              Copyright Report Contact
            </p>
            <p className="font-display text-lg font-bold text-[#F8FAFC]">Vaghela Vishnu</p>
            <div>
              <ContactEmailLink />
            </div>
            <p className="pt-1 text-xs text-[#94A3B8]">
              Please include &quot;Copyright Report&quot; or &quot;DMCA Notice&quot; in the email subject line.
            </p>
          </div>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#F8FAFC]">
            3. Review &amp; Action
          </h2>
          <p>
            Upon receiving a complete and valid complaint, PLAYZILLA will review the reported content and take appropriate action where necessary. Depending on the situation, this may include requesting clarification, correcting attribution, disabling access, or removing the material.
          </p>
          <p className="text-[#94A3B8]">
            Please note that Game Studio allows individual visitors to add external links solely inside their own browser&apos;s local storage, which PLAYZILLA cannot view or control remotely.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#F8FAFC]">
            4. Transparency Notice
          </h2>
          <p>
            PLAYZILLA provides this reporting policy in good faith to respect creators&apos; rights. PLAYZILLA does not claim official DMCA agent registration, government endorsement, or formal legal compliance certification.
          </p>
        </section>
      </div>

      <LegalFooterLinks current="dmca" onNavigate={onNavigate} />
    </div>
  );
}

export function ThirdPartyPolicyPage({ onNavigate }: LegalPageProps) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="font-display text-4xl font-bold tracking-tight text-[#F8FAFC] sm:text-5xl">
        Third-Party Content Policy
      </h1>
      <p className="mt-2 text-xs text-[#64748B]">Last updated: December 2026</p>
      <p className="mt-5 max-w-[68ch] text-sm leading-relaxed text-[#CBD5E1]">
        This policy explains how PLAYZILLA handles games, open-source components, fonts, external websites, and other content that originates from third parties.
      </p>

      <div className="mt-10 space-y-8 border-t border-white/10 pt-8 text-sm leading-relaxed text-[#CBD5E1]">
        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#F8FAFC]">
            1. Separate Ownership &amp; Policies
          </h2>
          <p>
            Third-party games, embedded links, libraries, and external services (such as web font providers or externally hosted HTML5 games) may have separate owners, licenses, terms of service, and privacy policies. When you interact with a third-party game or service, that provider&apos;s own terms and policies apply.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#F8FAFC]">
            2. Developer &amp; Ownership Clarity
          </h2>
          <p>
            PLAYZILLA is not automatically the developer, publisher, or copyright owner of every game, link, or asset displayed on the platform. Ownership depends on the individual game or resource. Where a game is added from an external URL via Game Studio, it remains hosted and controlled by its third-party provider.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#F8FAFC]">
            3. Attribution &amp; Source Credits
          </h2>
          <p>
            PLAYZILLA aims to provide appropriate developer, creator, or source credits for third-party content wherever that information is available. If you notice missing or inaccurate attribution for a game or asset, please reach out so we can review and update it.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#F8FAFC]">
            4. Permission &amp; Licensing Standards
          </h2>
          <p>
            PLAYZILLA does not intend to publish or host third-party content without appropriate permission, licensing, or lawful basis. Users who choose to add external game links using Game Studio are responsible for ensuring they have the rights to embed and use those links.
          </p>
          <p className="text-[#94A3B8]">
            For credit corrections, licensing questions, or permission requests, please contact Vaghela Vishnu at <ContactEmailLink />.
          </p>
        </section>
      </div>

      <LegalFooterLinks current="third-party" onNavigate={onNavigate} />
    </div>
  );
}
