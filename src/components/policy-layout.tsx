'use client';

import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import {
  FileText,
  MessageCircle,
  Phone,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import FooterSection from '@/components/footer-section';
import '@/styles/header.css';
import '@/styles/policy-page.css';

export type PolicyKey =
  | 'privacy'
  | 'terms'
  | 'consultation'
  | 'refund'
  | 'contact';

const POLICY_NAV = [
  { key: 'privacy', label: 'Privacy Policy', href: '/privacy-policy', icon: ShieldCheck },
  { key: 'terms', label: 'Terms & Conditions', href: '/terms', icon: FileText },
  { key: 'consultation', label: 'Consultation Policy', href: '/consultation-policy', icon: Sparkles },
  { key: 'refund', label: 'Refund Policy', href: '/refund-policy', icon: RotateCcw },
  { key: 'contact', label: 'Contact Us', href: '/contact', icon: Phone },
] as const;

interface PolicyLayoutProps {
  active: PolicyKey;
  eyebrow: string;
  title: string;
  subtitle: string;
  updatedAt?: string;
  children: ReactNode;
}

export default function PolicyLayout({
  active,
  eyebrow,
  title,
  subtitle,
  updatedAt,
  children,
}: PolicyLayoutProps) {
  return (
    <div className="pol-shell">
      <div className="pol-header-wrap">
        <header className="top-brand-bar" aria-label="Shiva Science">
          <Link className="brand-logo-link" href="/" aria-label="Shiva Science Home">
            <Image
              src="/resources/logo.png"
              alt="Shiva Science Meditation"
              width={150}
              height={150}
              className="official-header-logo"
              priority
            />
          </Link>
          <nav className="top-nav" aria-label="Main Navigation">
            <Link href="/" className="top-nav-link">Home</Link>
            <Link href="/#meditation" className="top-nav-link">Meditation</Link>
            <Link href="/#healing" className="top-nav-link">Healing</Link>
            <Link href="/#contact" className="top-nav-link">About</Link>
            <Link href="/contact" className={`top-nav-link${active === 'contact' ? ' is-active' : ''}`}>Contact</Link>
            <span className="top-nav-divider" aria-hidden="true" />
            <Link
              href="/consultation#track"
              className="header-track-btn"
              aria-label="Track Consultation"
              title="Track Consultation"
            >
              <Search size={15} strokeWidth={2} aria-hidden="true" />
            </Link>
          </nav>
          <div className="header-actions">
            <Link href="/registration" className="header-register-btn">Registration</Link>
            <Link href="/consultation" className="consult-btn">Consultation</Link>
          </div>
        </header>
      </div>

      <main className="pol-main">
        <aside className="pol-aside">
          <nav className="pol-nav" aria-label="Policies and Contact">
            <div className="pol-nav-label">Shiva Science</div>
            {POLICY_NAV.map(item => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  className={`pol-nav-link${active === item.key ? ' is-active' : ''}`}
                >
                  <Icon size={16} strokeWidth={1.8} aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="pol-support-card">
            <h3 className="pol-support-title">Need Assistance?</h3>
            <p className="pol-support-desc">
              Questions about policies, bookings, or payments? Our Goa ashram team is happy to help.
            </p>
            <a
              href="https://wa.me/919359264077"
              target="_blank"
              rel="noopener noreferrer"
              className="pol-support-btn"
            >
              <MessageCircle size={14} /> WhatsApp Support
            </a>
          </div>
        </aside>

        <article className="pol-article">
          <header className="pol-article-head">
            <div className="pol-eyebrow-row">
              <span className="pol-eyebrow-line" aria-hidden="true" />
              <span>{eyebrow}</span>
            </div>
            <h1 className="pol-article-title">{title}</h1>
            <p className="pol-article-subtitle">{subtitle}</p>
            {updatedAt && <div className="pol-article-meta">{updatedAt}</div>}
          </header>
          {children}
        </article>
      </main>

      <FooterSection />
    </div>
  );
}
