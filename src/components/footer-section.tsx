'use client';

import Image from 'next/image';
import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Calendar,
  Check,
  ChevronDown,
  ChevronRight,
  Layers,
  Mail,
  MapPin,
} from 'lucide-react';
import '@/styles/footer.css';

interface FooterLinkItem {
  label: string;
  href: string;
}

type AccordionKey = 'explore' | 'offerings' | 'quick-links' | 'stay-connected';

const EXPLORE_LINKS: FooterLinkItem[] = [
  { label: 'Home', href: '#home' },
  { label: 'About Shiva Science', href: '#journey' },
  { label: 'About Bhaiyaji', href: '#home' },
  { label: 'Dhamse Ashram', href: '#footer-location' },
  { label: 'Events & Programs', href: '#events' },
  { label: 'Gallery', href: '#kundalini' },
];

const OFFERING_LINKS: FooterLinkItem[] = [
  { label: 'Chakra Meditation Courses', href: '#kundalini' },
  { label: 'Sadhana & Sacred Wisdom', href: '#meditation' },
  { label: 'Healing Sessions', href: '#healing' },
  { label: 'Online Consultation', href: '/consultation' },
  { label: 'Vastu Guidance', href: '/consultation' },
  { label: 'Divine Session', href: '/consultation' },
];

const QUICK_LINKS: FooterLinkItem[] = [
  { label: 'Event Calendar', href: '#events' },
  { label: 'Registration', href: '#events' },
  { label: 'Accommodation', href: '#events' },
  { label: 'Store', href: '#journey' },
  { label: 'Contact & Location', href: '#contact' },
  { label: 'FAQ', href: '#events' },
];

const SOCIAL_LINKS = [
  { id: 'youtube', label: 'YouTube', href: 'https://www.youtube.com/@shiva.science' },
  { id: 'instagram', label: 'Instagram', href: 'https://www.instagram.com/shiva.science/' },
  { id: 'facebook', label: 'Facebook', href: 'https://www.facebook.com/shiva.science/' },
  { id: 'whatsapp', label: 'WhatsApp', href: 'https://wa.me/919359264077' },
] as const;

function FooterLotusMark({
  width = 56,
  height = 34,
  strokeWidth = 1.65,
  className,
}: {
  width?: number;
  height?: number;
  strokeWidth?: number;
  className?: string;
}) {
  return (
    <svg
      className={className}
      viewBox="0 0 64 38"
      width={width}
      height={height}
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M32 3.5 C26.6 11.4, 26.2 21.8, 32 31 C37.8 21.8, 37.4 11.4, 32 3.5 Z"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
      <path
        d="M29.4 30.6 C21 26.8, 17 19.2, 17.6 10.6 C22.8 14.4, 27.2 21.6, 29.4 30.6 Z"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
      <path
        d="M34.6 30.6 C43 26.8, 47 19.2, 46.4 10.6 C41.2 14.4, 36.8 21.6, 34.6 30.6 Z"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
      <path
        d="M26.8 32 C16.6 31.4, 9.2 26.6, 5.6 19 C13.6 20, 21.2 24.4, 26.8 32 Z"
        stroke="currentColor"
        strokeWidth={strokeWidth - 0.1}
        strokeLinejoin="round"
      />
      <path
        d="M37.2 32 C47.4 31.4, 54.8 26.6, 58.4 19 C50.4 20, 42.8 24.4, 37.2 32 Z"
        stroke="currentColor"
        strokeWidth={strokeWidth - 0.1}
        strokeLinejoin="round"
      />
      <path
        d="M21 34.2 C25.2 35.6, 38.8 35.6, 43 34.2"
        stroke="currentColor"
        strokeWidth={strokeWidth - 0.25}
        strokeLinecap="round"
        opacity="0.72"
      />
    </svg>
  );
}

function AccordionIcon({ sectionKey }: { sectionKey: AccordionKey }) {
  if (sectionKey === 'explore') {
    return <FooterLotusMark width={24} height={15} strokeWidth={2.3} />;
  }
  if (sectionKey === 'offerings') {
    return <Layers size={19} strokeWidth={1.85} aria-hidden="true" />;
  }
  if (sectionKey === 'quick-links') {
    return <Calendar size={18} strokeWidth={1.85} aria-hidden="true" />;
  }
  return <Mail size={18} strokeWidth={1.85} aria-hidden="true" />;
}

function SocialGlyph({ id }: { id: (typeof SOCIAL_LINKS)[number]['id'] }) {
  if (id === 'youtube') {
    return (
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
        <rect
          x="2.8"
          y="5.6"
          width="18.4"
          height="12.8"
          rx="4"
          fill="currentColor"
        />
        <path d="M10.2 9.4 L15.2 12 L10.2 14.6 Z" fill="#fdf8f0" />
      </svg>
    );
  }
  if (id === 'instagram') {
    return (
      <svg viewBox="0 0 24 24" width="17" height="17" fill="none" aria-hidden="true">
        <rect
          x="3.6"
          y="3.6"
          width="16.8"
          height="16.8"
          rx="5"
          stroke="currentColor"
          strokeWidth="1.9"
        />
        <circle cx="12" cy="12" r="3.9" stroke="currentColor" strokeWidth="1.85" />
        <circle cx="16.9" cy="7.2" r="1.2" fill="currentColor" />
      </svg>
    );
  }
  if (id === 'facebook') {
    return (
      <svg viewBox="0 0 24 24" width="17" height="17" fill="none" aria-hidden="true">
        <path
          d="M14.2 20.5V12.8H16.8L17.2 9.8H14.2V7.9C14.2 7 14.5 6.4 15.8 6.4H17.3V3.7C16.9 3.6 15.9 3.5 14.8 3.5C12.3 3.5 10.6 5 10.6 7.7V9.8H8V12.8H10.6V20.5H14.2Z"
          fill="currentColor"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" width="17" height="17" fill="none" aria-hidden="true">
      <path
        d="M12 3.4C7.25 3.4 3.4 7.2 3.4 11.9C3.4 13.5 3.85 15 4.65 16.3L3.5 20.5L7.85 19.35C9.1 20.02 10.5 20.38 12 20.38C16.75 20.38 20.6 16.58 20.6 11.88C20.6 7.18 16.75 3.4 12 3.4Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M9.35 8.55C9.1 8.55 8.72 8.65 8.42 8.98C8.1 9.32 7.5 10.1 7.5 11.2C7.5 12.3 8.28 13.38 8.4 13.55C8.55 13.72 10.1 16.25 12.62 17.2C14.7 17.98 15.14 17.8 15.6 17.75C16.05 17.7 17.02 17.16 17.22 16.58C17.42 16 17.42 15.52 17.35 15.4C17.28 15.3 17.1 15.22 16.82 15.08C16.55 14.95 15.2 14.28 14.95 14.18C14.7 14.08 14.52 14.04 14.34 14.32C14.15 14.6 13.62 15.2 13.46 15.38C13.3 15.56 13.14 15.58 12.86 15.45C12.58 15.3 11.68 15 10.62 14.06C9.78 13.32 9.22 12.4 9.06 12.12C8.9 11.84 9.04 11.7 9.18 11.55C9.3 11.42 9.46 11.22 9.6 11.05C9.74 10.9 9.78 10.78 9.88 10.6C9.98 10.42 9.93 10.25 9.86 10.12C9.78 9.98 9.25 8.6 9.35 8.55Z"
        fill="currentColor"
      />
    </svg>
  );
}

function FooterColumn({
  sectionKey,
  heading,
  links,
  isOpen,
  onToggle,
}: {
  sectionKey: Exclude<AccordionKey, 'stay-connected'>;
  heading: string;
  links: FooterLinkItem[];
  isOpen: boolean;
  onToggle: () => void;
}) {
  const panelId = `footer-panel-${sectionKey}`;

  return (
    <nav className={`footer-col footer-acc-item${isOpen ? ' is-open' : ''}`} aria-label={heading}>
      {/* Desktop / Tablet heading (unchanged) */}
      <h3 className="footer-col-heading footer-desktop-heading">{heading}</h3>
      <span className="footer-col-rule" aria-hidden="true" />

      {/* Mobile accordion trigger */}
      <button
        type="button"
        className="footer-acc-trigger"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={onToggle}
      >
        <span className="footer-acc-label">
          <span className="footer-acc-icon" aria-hidden="true">
            <AccordionIcon sectionKey={sectionKey} />
          </span>
          <span className="footer-acc-title">{heading}</span>
        </span>
        <ChevronDown
          size={18}
          strokeWidth={2}
          className="footer-acc-chevron"
          aria-hidden="true"
        />
      </button>

      <div id={panelId} className="footer-acc-panel">
        <div className="footer-acc-panel-inner">
          <ul className="footer-link-list">
            {links.map(link => (
              <li key={link.label}>
                <a href={link.href} className="footer-link">
                  <span>{link.label}</span>
                  <ChevronRight
                    size={13}
                    strokeWidth={2.2}
                    className="footer-link-chevron"
                    aria-hidden="true"
                  />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </nav>
  );
}

export default function FooterSection() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'error' | 'subscribed'>('idle');
  const [message, setMessage] = useState('');
  const [openSections, setOpenSections] = useState<Record<AccordionKey, boolean>>({
    explore: false,
    offerings: false,
    'quick-links': false,
    'stay-connected': true,
  });

  const toggleSection = (key: AccordionKey) => {
    setOpenSections(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSubscribe = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = email.trim();
    const isValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);

    if (!isValid) {
      setStatus('error');
      setMessage('Please enter a valid email address.');
      return;
    }

    setStatus('subscribed');
    setMessage('Thank you for connecting with Shiva Science.');
    setEmail('');
  };

  return (
    <footer id="contact" className="site-footer" aria-label="Site footer">
      {/* Top Ethereal Shiva & Himalayan Crest */}
      <div className="footer-crest" aria-hidden="true">
        <div className="footer-crest-art">
          <span className="footer-shiva-glow is-halo" />
          <span className="footer-shiva-glow is-rays" />
          <span className="footer-shiva-glow is-core" />
          <Image
            src="/resources/footer-shiva-crest.jpg"
            alt=""
            fill
            sizes="100vw"
            className="footer-crest-img"
          />
          <span className="footer-crest-top-fade" />
        </div>

        {/* Desktop / Tablet sweeping curved golden horizon divider (unchanged) */}
        <svg
          className="footer-wave-svg footer-wave-desktop"
          viewBox="0 0 1440 120"
          preserveAspectRatio="none"
          fill="none"
        >
          <defs>
            <linearGradient id="footerWaveGold" x1="0" y1="60" x2="1440" y2="60" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#c4943e" stopOpacity="0.65" />
              <stop offset="28%" stopColor="#c99638" stopOpacity="0.95" />
              <stop offset="50%" stopColor="#f0ca75" stopOpacity="1" />
              <stop offset="72%" stopColor="#c99638" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#c4943e" stopOpacity="0.65" />
            </linearGradient>
          </defs>
          <path
            d="M0 90 C140 24, 340 50, 720 82 C1100 50, 1300 24, 1440 90 L1440 120 L0 120 Z"
            fill="#fdf9f2"
          />
          <path
            d="M0 90 C140 24, 340 50, 720 82 C1100 50, 1300 24, 1440 90"
            stroke="url(#footerWaveGold)"
            strokeWidth="1.65"
          />
        </svg>

        {/* Mobile gentle rising dome crest beneath Shiva */}
        <svg
          className="footer-wave-svg footer-wave-mobile"
          viewBox="0 0 390 58"
          preserveAspectRatio="none"
          fill="none"
        >
          <defs>
            <linearGradient id="footerWaveGoldMobile" x1="0" y1="28" x2="390" y2="28" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#c4943e" stopOpacity="0.55" />
              <stop offset="30%" stopColor="#cfa044" stopOpacity="0.92" />
              <stop offset="50%" stopColor="#f2cf7e" stopOpacity="1" />
              <stop offset="70%" stopColor="#cfa044" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#c4943e" stopOpacity="0.55" />
            </linearGradient>
          </defs>
          <path
            d="M0 44 C26 26, 62 24, 96 28 C128 31, 162 4, 195 4 C228 4, 262 31, 294 28 C328 24, 364 26, 390 44 L390 58 L0 58 Z"
            fill="#fdf9f2"
          />
          <path
            d="M0 44 C26 26, 62 24, 96 28 C128 31, 162 4, 195 4 C228 4, 262 31, 294 28 C328 24, 364 26, 390 44"
            stroke="url(#footerWaveGoldMobile)"
            strokeWidth="1.35"
          />
        </svg>

        {/* Central Radiant Lotus Resting Beneath the Horizon Dip (Desktop/Tablet) */}
        <div className="footer-crest-lotus">
          <span className="footer-crest-flare" />
          <FooterLotusMark width={64} height={36} strokeWidth={2} />
        </div>
      </div>

      {/* Main Footer Canvas */}
      <div className="footer-body">
        {/* Bottom Misty Mountain Range */}
        <div className="footer-mountains" aria-hidden="true">
          <Image
            src="/resources/footer-mountains-bottom.jpg"
            alt=""
            fill
            sizes="100vw"
            className="footer-mountains-img"
          />
          <span className="footer-mountains-top-fade" />
          <span className="footer-mountains-glow" />
        </div>

        <div className="footer-inner">
          <div className="footer-grid">
            {/* Brand Column */}
            <div className="footer-brand">
              <a href="#home" className="footer-brand-link" aria-label="Shiva Science Home">
                <span className="footer-brand-lotus" aria-hidden="true">
                  <FooterLotusMark width={68} height={40} strokeWidth={1.8} />
                </span>
                <span className="footer-brand-name">
                  Shiva Science<sup className="footer-reg">&reg;</sup>
                </span>
                <span className="footer-brand-sub-wrap">
                  <span className="footer-brand-sub-line" aria-hidden="true" />
                  <span className="footer-brand-sub">DHAMSE ASHRAM, GOA</span>
                  <span className="footer-brand-sub-line" aria-hidden="true" />
                </span>
              </a>

              <p className="footer-brand-desc">
                A spiritual and holistic learning center dedicated to chakra meditation,
                healing, and inner transformation under the guidance of P.P. Bhaiyaji.
              </p>

              <div className="footer-socials is-desktop" aria-label="Follow Shiva Science">
                {SOCIAL_LINKS.map(social => (
                  <a
                    key={social.id}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="footer-social-btn"
                    aria-label={social.label}
                  >
                    <SocialGlyph id={social.id} />
                  </a>
                ))}
              </div>
            </div>

            {/* Mobile-only Sacred Om Divider above accordion rows */}
            <div className="footer-om-divider is-mobile" aria-hidden="true">
              <span className="footer-om-line is-left" />
              <span className="footer-om-glyph">ॐ</span>
              <span className="footer-om-line is-right" />
            </div>

            {/* Navigation Columns */}
            <FooterColumn
              sectionKey="explore"
              heading="Explore"
              links={EXPLORE_LINKS}
              isOpen={openSections.explore}
              onToggle={() => toggleSection('explore')}
            />
            <FooterColumn
              sectionKey="offerings"
              heading="Our Offerings"
              links={OFFERING_LINKS}
              isOpen={openSections.offerings}
              onToggle={() => toggleSection('offerings')}
            />
            <FooterColumn
              sectionKey="quick-links"
              heading="Quick Links"
              links={QUICK_LINKS}
              isOpen={openSections['quick-links']}
              onToggle={() => toggleSection('quick-links')}
            />

            {/* Newsletter Column */}
            <div
              className={`footer-col footer-newsletter footer-acc-item${openSections['stay-connected'] ? ' is-open' : ''}`}
            >
              {/* Desktop / Tablet heading (unchanged) */}
              <h3 className="footer-col-heading footer-desktop-heading">Stay Connected</h3>
              <span className="footer-col-rule" aria-hidden="true" />

              {/* Mobile accordion trigger */}
              <button
                type="button"
                className="footer-acc-trigger"
                aria-expanded={openSections['stay-connected']}
                aria-controls="footer-panel-stay-connected"
                onClick={() => toggleSection('stay-connected')}
              >
                <span className="footer-acc-label">
                  <span className="footer-acc-icon" aria-hidden="true">
                    <AccordionIcon sectionKey="stay-connected" />
                  </span>
                  <span className="footer-acc-title">Stay Connected</span>
                </span>
                <ChevronDown
                  size={18}
                  strokeWidth={2}
                  className="footer-acc-chevron"
                  aria-hidden="true"
                />
              </button>

              <div id="footer-panel-stay-connected" className="footer-acc-panel">
                <div className="footer-acc-panel-inner">
                  <p className="footer-newsletter-desc">
                    Get updates on upcoming courses, events and spiritual insights.
                  </p>

                  <form className="footer-form" onSubmit={handleSubscribe} noValidate>
                    <label htmlFor="footer-email-input" className="footer-sr-only">
                      Email address
                    </label>
                    <div className={`footer-input-pill${status === 'error' ? ' is-error' : ''}`}>
                      <Mail
                        size={16}
                        strokeWidth={1.8}
                        className="footer-input-icon"
                        aria-hidden="true"
                      />
                      <input
                        id="footer-email-input"
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        value={email}
                        onChange={e => {
                          setEmail(e.target.value);
                          if (status !== 'idle') {
                            setStatus('idle');
                            setMessage('');
                          }
                        }}
                        placeholder="Enter your email"
                        className="footer-input"
                      />
                      <button
                        type="submit"
                        className="footer-submit-btn"
                        aria-label="Subscribe to newsletter"
                      >
                        {status === 'subscribed' ? (
                          <Check size={16} strokeWidth={2.4} aria-hidden="true" />
                        ) : (
                          <ArrowRight size={16} strokeWidth={2.2} aria-hidden="true" />
                        )}
                      </button>
                    </div>

                    {message && (
                      <p
                        className={`footer-form-msg${status === 'error' ? ' is-error' : ' is-success'}`}
                        role={status === 'error' ? 'alert' : 'status'}
                      >
                        {message}
                      </p>
                    )}
                  </form>
                </div>
              </div>
            </div>

            {/* Mobile-only social icons placed below the email input */}
            <div className="footer-socials is-mobile" aria-label="Follow Shiva Science">
              {SOCIAL_LINKS.map(social => (
                <a
                  key={social.id}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-social-btn"
                  aria-label={social.label}
                >
                  <SocialGlyph id={social.id} />
                </a>
              ))}
            </div>
          </div>

          {/* Centered Sacred Om Divider (Desktop/Tablet) */}
          <div className="footer-om-divider is-desktop" aria-hidden="true">
            <span className="footer-om-line is-left" />
            <span className="footer-om-glyph">ॐ</span>
            <span className="footer-om-line is-right" />
          </div>
        </div>
      </div>

      {/* Bottom Espresso-Bronze Legal Bar */}
      <div className="footer-bottom-bar">
        <span className="footer-bottom-glow-rule" aria-hidden="true" />
        <div className="footer-bottom-inner">
          <p className="footer-copyright">
            &copy; 2026 Shiva Science. All Rights Reserved.
          </p>

          <span className="footer-bottom-sep" aria-hidden="true" />

          <nav className="footer-legal-links" aria-label="Legal">
            <a href="/consultation#privacy-policy" className="footer-legal-link">Privacy Policy</a>
            <span className="footer-legal-pipe" aria-hidden="true">|</span>
            <a href="/consultation#terms" className="footer-legal-link">Terms &amp; Conditions</a>
            <span className="footer-legal-pipe" aria-hidden="true">|</span>
            <a href="/consultation#consultation-policy" className="footer-legal-link">Consultation Policy</a>
            <span className="footer-legal-pipe" aria-hidden="true">|</span>
            <a href="/consultation#refund-policy" className="footer-legal-link">Refund Policy</a>
          </nav>

          <span className="footer-bottom-sep" aria-hidden="true" />

          <div id="footer-location" className="footer-location">
            <FooterLotusMark
              width={32}
              height={19}
              strokeWidth={1.7}
              className="footer-location-lotus"
            />
            <span className="footer-location-pin">
              <MapPin size={15} strokeWidth={2.2} aria-hidden="true" />
              <span>Dhamse Ashram, Goa, India</span>
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
