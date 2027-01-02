'use client';

import Image from 'next/image';
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { Menu, Search, X } from 'lucide-react';
import { devis, type DeviInfo } from '@/lib/devis';
import JourneySection from '@/components/journey-section';
import KundaliniSection from '@/components/kundalini-section';
import UpcomingEventsSection from '@/components/upcoming-events-section';
import GoogleReviewsSection from '@/components/google-reviews-section';
import YouTubeSection from '@/components/youtube-section';
import AshramSection from '@/components/ashram-section';
import EnquirySection from '@/components/enquiry-section';
import FooterSection from '@/components/footer-section';
import GoldenSparkles from '@/components/golden-sparkles';
import '@/styles/header.css';
import '@/styles/hero.css';
import '@/styles/sacred-stage.css';
import '@/styles/lotus-halo.css';
import '@/styles/shivling-water.css';
import '@/styles/devi-modal.css';

// Full 360° circle of all 16 Devis around P.P. Bhaiyaji & the Shivling.
// Stage aspect ratio is ~1.12, so rx=38% and ry=42.5% creates a true geometric circle.
const ARCH_CX = 50;
const ARCH_CY = 46;
const ARCH_RX = 38;
const ARCH_RY = 42.5;
const STEP = (Math.PI * 2) / 16;
const AUTO_SPEED = 0.065; // radians per second, gentle clockwise drift

// Full 360° circle on mobile too — calibrated for the 1:1 mobile stage so it stays a true geometric circle
// with clean clearance around the Shivling, P.P. Bhaiyaji, and screen edges.
const MOBILE_ARCH_CX = 50;
const MOBILE_ARCH_CY = 48;
const MOBILE_ARCH_RX = 42.5;
const MOBILE_ARCH_RY = 43;

// Deterministic organic variation for natural, non-repetitive water movement on the Shivling
const LING_DROPS = [
  { left: 45, delay: 0.0, dur: 4.1, size: 4.0, drift: 'a' },
  { left: 53, delay: 1.5, dur: 4.8, size: 3.4, drift: 'b' },
  { left: 38, delay: 2.4, dur: 4.3, size: 4.4, drift: 'c' },
  { left: 60, delay: 0.8, dur: 5.1, size: 3.2, drift: 'd' },
  { left: 32, delay: 3.2, dur: 4.6, size: 3.8, drift: 'a' },
  { left: 66, delay: 2.0, dur: 5.3, size: 3.1, drift: 'c' },
  { left: 49, delay: 3.7, dur: 3.9, size: 4.2, drift: 'b' },
  { left: 42, delay: 2.8, dur: 4.9, size: 3.5, drift: 'd' },
  { left: 57, delay: 0.4, dur: 5.4, size: 3.6, drift: 'a' },
  { left: 26, delay: 1.8, dur: 4.7, size: 3.0, drift: 'b' },
] as const;

const BASIN_DROPS = [
  { left: 16, top: 44, size: 3.2, delay: 0.3, dur: 3.9 },
  { left: 25, top: 64, size: 2.6, delay: 1.6, dur: 4.5 },
  { left: 35, top: 76, size: 3.0, delay: 2.7, dur: 4.1 },
  { left: 64, top: 74, size: 3.4, delay: 0.9, dur: 4.8 },
  { left: 74, top: 58, size: 2.8, delay: 2.2, dur: 3.8 },
  { left: 84, top: 42, size: 3.1, delay: 3.3, dur: 4.6 },
  { left: 70, top: 28, size: 2.5, delay: 1.2, dur: 5.0 },
  { left: 28, top: 26, size: 2.7, delay: 2.5, dur: 4.2 },
] as const;

const CHANNEL_BEADS = [
  { delay: 0.0, dur: 3.8, y: 0, size: 3.6 },
  { delay: 1.1, dur: 4.5, y: 1.5, size: 3.0 },
  { delay: 2.2, dur: 4.0, y: -1, size: 3.8 },
  { delay: 3.1, dur: 4.8, y: 1, size: 2.9 },
] as const;

export default function Sanctuary() {
  const [introDone, setIntroDone] = useState(false);
  const [selectedDevi, setSelectedDevi] = useState<DeviInfo | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const stageRef = useRef<HTMLElement>(null);
  const deviRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const targetRef = useRef(0);
  const currentRef = useRef(0);
  const hoverPauseRef = useRef(false);
  const modalOpenRef = useRef(false);
  const reducedMotionRef = useRef(false);
  const isMobileRef = useRef(false);
  const stageSizeRef = useRef({ w: 800, h: 714 });
  const dragRef = useRef<{
    id: number;
    startX: number;
    startY: number;
    startAngle: number;
    startTarget: number;
    moved: boolean;
  } | null>(null);

  useEffect(() => {
    modalOpenRef.current = selectedDevi !== null;
  }, [selectedDevi]);

  // Keep pixel stage dimensions synced so GPU translate3d positions are crisp and jitter-free
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const applyPositions = (rot: number) => {
      const { w, h } = stageSizeRef.current;
      const mobile = isMobileRef.current;
      const cx = mobile ? MOBILE_ARCH_CX : ARCH_CX;
      const cy = mobile ? MOBILE_ARCH_CY : ARCH_CY;
      const rxPx = ((mobile ? MOBILE_ARCH_RX : ARCH_RX) / 100) * w;
      const ryPx = ((mobile ? MOBILE_ARCH_RY : ARCH_RY) / 100) * h;

      for (let i = 0; i < devis.length; i++) {
        const el = deviRefs.current[i];
        if (!el) continue;
        const rad = -Math.PI / 2 + i * STEP + rot;
        const sinVal = Math.sin(rad);
        const cosVal = Math.cos(rad);
        const dx = cosVal * rxPx;
        const dy = sinVal * ryPx;
        const behindCenter = mobile
          ? sinVal < -0.74 || sinVal > 0.62
          : sinVal < -0.78 || sinVal > 0.65;

        el.style.left = mobile ? `${cx}%` : '';
        el.style.top = mobile ? `${cy}%` : '';
        el.style.transform = `translate3d(calc(-50% + ${dx}px), calc(-50% + ${dy}px), 0)`;
        el.classList.toggle('is-behind', behindCenter);
      }
    };

    const mobileQuery = window.matchMedia('(max-width: 767px)');
    isMobileRef.current = mobileQuery.matches;
    const onMobileChange = () => {
      isMobileRef.current = mobileQuery.matches;
      if (!isMobileRef.current) setMobileMenuOpen(false);
      measure();
    };
    mobileQuery.addEventListener('change', onMobileChange);

    const measure = () => {
      const rect = stage.getBoundingClientRect();
      stageSizeRef.current = { w: rect.width, h: rect.height };
      applyPositions(currentRef.current);
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(stage);

    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotionRef.current = media.matches;
    const onMotionChange = () => { reducedMotionRef.current = media.matches; };
    media.addEventListener('change', onMotionChange);

    const introTimer = window.setTimeout(() => setIntroDone(true), media.matches ? 0 : 2500);

    let frame = 0;
    let lastTime = performance.now();

    const animate = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (
        !reducedMotionRef.current &&
        !hoverPauseRef.current &&
        !modalOpenRef.current &&
        !dragRef.current?.moved
      ) {
        targetRef.current += AUTO_SPEED * dt;
      }

      const diff = targetRef.current - currentRef.current;
      if (Math.abs(diff) > 0.00001) {
        currentRef.current += reducedMotionRef.current ? diff : diff * 0.14;
        applyPositions(currentRef.current);
      }

      frame = requestAnimationFrame(animate);
    };

    frame = requestAnimationFrame(animate);

    return () => {
      window.clearTimeout(introTimer);
      cancelAnimationFrame(frame);
      ro.disconnect();
      media.removeEventListener('change', onMotionChange);
      mobileQuery.removeEventListener('change', onMobileChange);
    };
  }, []);

  useEffect(() => {
    if (!selectedDevi && !mobileMenuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelectedDevi(null);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedDevi, mobileMenuOpen]);

  function pointerAngle(clientX: number, clientY: number): number {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return 0;
    const cxPct = isMobileRef.current ? MOBILE_ARCH_CX : ARCH_CX;
    const cyPct = isMobileRef.current ? MOBILE_ARCH_CY : ARCH_CY;
    const cx = rect.left + rect.width * (cxPct / 100);
    const cy = rect.top + rect.height * (cyPct / 100);
    return Math.atan2(clientY - cy, clientX - cx);
  }

  function handlePointerDown(event: PointerEvent<HTMLElement>) {
    if (event.button !== 0 || selectedDevi) return;
    dragRef.current = {
      id: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startAngle: pointerAngle(event.clientX, event.clientY),
      startTarget: targetRef.current,
      moved: false,
    };
  }

  function handlePointerMove(event: PointerEvent<HTMLElement>) {
    const drag = dragRef.current;
    if (!drag || drag.id !== event.pointerId) return;
    if (!drag.moved && Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) > 6) {
      drag.moved = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    if (drag.moved) {
      const currentAngle = pointerAngle(event.clientX, event.clientY);
      let delta = currentAngle - drag.startAngle;
      while (delta > Math.PI) delta -= Math.PI * 2;
      while (delta < -Math.PI) delta += Math.PI * 2;
      targetRef.current = drag.startTarget + delta;
    }
  }

  function handlePointerUp(event: PointerEvent<HTMLElement>) {
    const drag = dragRef.current;
    if (!drag || drag.id !== event.pointerId) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    window.setTimeout(() => {
      dragRef.current = null;
    }, 0);
  }

  return (
    <div id="home" className="page-shell">
      <header className="top-brand-bar" aria-label="Shiva Science">
        <a className="brand-logo-link" href="#home" aria-label="Shiva Science Home">
          <Image
            src="/resources/logo.png"
            alt="Shiva Science Meditation"
            width={150}
            height={150}
            className="official-header-logo"
            preload
          />
        </a>
        <nav className="top-nav" aria-label="Main Navigation">
          <a href="#home" className="top-nav-link is-active">Home</a>
          <a href="#meditation" className="top-nav-link">Meditation</a>
          <a href="#healing" className="top-nav-link">Healing</a>
          <a href="#contact" className="top-nav-link">About</a>
          <a href="/contact" className="top-nav-link">Contact</a>
          <span className="top-nav-divider" aria-hidden="true" />
          <a
            href="/consultation#track"
            className="header-track-btn"
            aria-label="Track Consultation"
            title="Track Consultation"
          >
            <Search size={15} strokeWidth={2} aria-hidden="true" />
          </a>
        </nav>
        <div className="header-actions">
          <a href="/registration" className="header-register-btn">Registration</a>
          <a href="/consultation" className="consult-btn">Consultation</a>
          <button
            type="button"
            className="mobile-menu-btn"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-drawer"
            onClick={() => setMobileMenuOpen(open => !open)}
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </header>

      {mobileMenuOpen && (
        <div
          className="mobile-nav-backdrop"
          onClick={() => setMobileMenuOpen(false)}
        >
          <nav
            id="mobile-nav-drawer"
            className="mobile-nav-drawer"
            aria-label="Mobile Navigation"
            onClick={e => e.stopPropagation()}
          >
            <div className="mobile-nav-header">
              <span className="mobile-nav-title">Menu</span>
              <button
                type="button"
                className="mobile-nav-close"
                aria-label="Close navigation menu"
                onClick={() => setMobileMenuOpen(false)}
              >
                <X size={18} />
              </button>
            </div>
            <a href="#home" className="mobile-nav-link is-active" onClick={() => setMobileMenuOpen(false)}>Home</a>
            <a href="#meditation" className="mobile-nav-link" onClick={() => setMobileMenuOpen(false)}>Meditation</a>
            <a href="#healing" className="mobile-nav-link" onClick={() => setMobileMenuOpen(false)}>Healing</a>
            <a href="#contact" className="mobile-nav-link" onClick={() => setMobileMenuOpen(false)}>About</a>
            <a href="/contact" className="mobile-nav-link" onClick={() => setMobileMenuOpen(false)}>Contact</a>
            <a href="/consultation#track" className="mobile-nav-link" onClick={() => setMobileMenuOpen(false)}>Track Consultation</a>
            <a href="/registration" className="mobile-nav-register" onClick={() => setMobileMenuOpen(false)}>Registration</a>
            <a href="/consultation" className="mobile-nav-consult" onClick={() => setMobileMenuOpen(false)}>Consultation</a>
          </nav>
        </div>
      )}

      <main className={`hero-sanctuary${introDone ? ' intro-done' : ' intro-active'}`}>
        {/* Left Editorial Column */}
        <section className="guru-copy" aria-labelledby="guru-heading">
          <div className="guru-eyebrow">
            <span className="eyebrow-line" aria-hidden="true" />
            <span>Meet P.P. Bhaiyaji</span>
            <span className="eyebrow-line" aria-hidden="true" />
          </div>

          <h1 id="guru-heading" className="guru-title">
            A Guide for
            <br />
            Modern
            <br />
            Seekers
          </h1>

          {/* Delicate Golden Lotus Divider */}
          <div className="lotus-divider" aria-hidden="true">
            <svg viewBox="0 0 48 26" width="46" height="25" fill="none">
              <path
                d="M24 3 C20 9, 19.5 16, 24 22 C28.5 16, 28 9, 24 3 Z"
                fill="url(#lotusGold)"
              />
              <path
                d="M22.5 21.5 C16.5 18.5, 13.5 13, 13.5 7 C17.5 10, 21 15, 22.5 21.5 Z"
                fill="url(#lotusGold)"
                opacity="0.88"
              />
              <path
                d="M25.5 21.5 C31.5 18.5, 34.5 13, 34.5 7 C30.5 10, 27 15, 25.5 21.5 Z"
                fill="url(#lotusGold)"
                opacity="0.88"
              />
              <path
                d="M21 22 C13.5 21.5, 8 18, 5 12.5 C11 13.5, 16.5 16.5, 21 22 Z"
                fill="url(#lotusGold)"
                opacity="0.65"
              />
              <path
                d="M27 22 C34.5 21.5, 40 18, 43 12.5 C37 13.5, 31.5 16.5, 27 22 Z"
                fill="url(#lotusGold)"
                opacity="0.65"
              />
              <defs>
                <linearGradient id="lotusGold" x1="24" y1="3" x2="24" y2="22" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#e2c27a" />
                  <stop offset="100%" stopColor="#b88936" />
                </linearGradient>
              </defs>
            </svg>
          </div>

          <p className="guru-text">
            P.P. Bhaiyaji brings the depth of ancient spiritual wisdom with
            contemporary understanding, making meditation, sadhana and healing
            accessible to all.
          </p>
          <p className="guru-text">
            Through practical guidance and lived experience, he helps seekers
            awaken their inner potential and live a more conscious, fulfilling
            life.
          </p>

          {/* Mobile-only 3 Practice Pillars */}
          <div className="mobile-pillars" aria-label="Core practices">
            <span className="mobile-pillar">
              <svg viewBox="0 0 28 20" width="22" height="16" fill="none" aria-hidden="true">
                <path d="M14 2.5C11.4 6.5 11 11.4 14 16C17 11.4 16.6 6.5 14 2.5Z" stroke="#b8862d" strokeWidth="1.35" strokeLinejoin="round" />
                <path d="M12.6 15.8C8.6 14.2 6.8 10.6 7.4 6.6C10.2 8.2 12.1 11.5 12.6 15.8Z" stroke="#b8862d" strokeWidth="1.35" strokeLinejoin="round" />
                <path d="M15.4 15.8C19.4 14.2 21.2 10.6 20.6 6.6C17.8 8.2 15.9 11.5 15.4 15.8Z" stroke="#b8862d" strokeWidth="1.35" strokeLinejoin="round" />
                <path d="M11.6 16.5C7 16.6 3.8 14.6 2.5 11.2C6 11.4 9.1 13.4 11.6 16.5Z" stroke="#b8862d" strokeWidth="1.25" strokeLinejoin="round" />
                <path d="M16.4 16.5C21 16.6 24.2 14.6 25.5 11.2C22 11.4 18.9 13.4 16.4 16.5Z" stroke="#b8862d" strokeWidth="1.25" strokeLinejoin="round" />
              </svg>
              <span>Meditation</span>
            </span>
            <span className="mobile-pillar-sep" aria-hidden="true" />
            <span className="mobile-pillar">
              <svg viewBox="0 0 22 22" width="17" height="17" fill="none" aria-hidden="true">
                <path d="M11 2V20" stroke="#b8862d" strokeWidth="1.45" strokeLinecap="round" />
                <path d="M11 2L9.2 5.4H12.8L11 2Z" fill="#b8862d" />
                <path d="M5.5 5.2C4.8 8.4 6.2 11.2 11 11.8C15.8 11.2 17.2 8.4 16.5 5.2" stroke="#b8862d" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M8.5 15.6H13.5" stroke="#b8862d" strokeWidth="1.25" strokeLinecap="round" />
              </svg>
              <span>Sadhana</span>
            </span>
            <span className="mobile-pillar-sep" aria-hidden="true" />
            <span className="mobile-pillar">
              <svg viewBox="0 0 24 22" width="19" height="17" fill="none" aria-hidden="true">
                <path d="M12 18.6C12 18.6 3.5 13.6 3.5 7.9C3.5 5 5.7 3 8.2 3C9.9 3 11.3 3.9 12 5.2C12.7 3.9 14.1 3 15.8 3C18.3 3 20.5 5 20.5 7.9C20.5 13.6 12 18.6 12 18.6Z" stroke="#b8862d" strokeWidth="1.35" strokeLinejoin="round" />
                <path d="M7.6 12.2C9.5 10.6 12 9.2 12 6.8C12 9.2 14.5 10.6 16.4 12.2" stroke="#b8862d" strokeWidth="1.2" strokeLinecap="round" />
              </svg>
              <span>Healing</span>
            </span>
          </div>

          <blockquote className="guru-quote">
            <span className="quote-mark" aria-hidden="true">&ldquo;</span>
            <p>
              &ldquo;Real transformation happens when knowledge becomes
              experience.&rdquo;
            </p>
            <cite>&mdash; P.P. Bhaiyaji</cite>
          </blockquote>
        </section>

        {/* Right / Center Sacred Composition */}
        <section
          ref={stageRef}
          className="sacred-stage is-interactive"
          aria-label="P.P. Bhaiyaji beneath the Shivling and sixteen Chandra Devis. Drag or swipe to rotate; click any Devi for details."
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => { dragRef.current = null; }}
        >
          {/* Exact Layered Luminous Lotus Halo Behind Bhaiyaji's Head */}
          <div className="lotus-halo" aria-hidden="true">
            <svg viewBox="0 0 1000 560" fill="none">
              <defs>
                <radialGradient id="lotusCoreGlow" cx="500" cy="305" r="445" gradientUnits="userSpaceOnUse" gradientTransform="translate(500 305) scale(1 0.46) translate(-500 -305)">
                  <stop offset="0%" stopColor="#fffef9" stopOpacity="1" />
                  <stop offset="30%" stopColor="#faebd0" stopOpacity="0.82" />
                  <stop offset="58%" stopColor="#f5e0b8" stopOpacity="0.34" />
                  <stop offset="100%" stopColor="#f5e0b8" stopOpacity="0" />
                </radialGradient>
                <radialGradient id="shivBaseBurst" cx="500" cy="148" r="135" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.98" />
                  <stop offset="35%" stopColor="#fff8e6" stopOpacity="0.72" />
                  <stop offset="72%" stopColor="#f6e2b7" stopOpacity="0.18" />
                  <stop offset="100%" stopColor="#f6e2b7" stopOpacity="0" />
                </radialGradient>
                <radialGradient id="petalLightFill" cx="500" cy="360" r="360" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#fffdf8" stopOpacity="0.72" />
                  <stop offset="42%" stopColor="#f9e6c1" stopOpacity="0.46" />
                  <stop offset="76%" stopColor="#fffcf5" stopOpacity="0.18" />
                  <stop offset="100%" stopColor="#ffffff" stopOpacity="0.06" />
                </radialGradient>
                <linearGradient id="wingFill" x1="500" y1="220" x2="500" y2="395" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.26" />
                  <stop offset="52%" stopColor="#faebd1" stopOpacity="0.38" />
                  <stop offset="100%" stopColor="#f4dfb7" stopOpacity="0.12" />
                </linearGradient>
                <linearGradient id="innerPetalFill" x1="500" y1="115" x2="500" y2="390" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.16" />
                  <stop offset="42%" stopColor="#fffaf0" stopOpacity="0.32" />
                  <stop offset="78%" stopColor="#f7e2b9" stopOpacity="0.44" />
                  <stop offset="100%" stopColor="#f4dba8" stopOpacity="0.2" />
                </linearGradient>
                <linearGradient id="petalEdgeWhite" x1="500" y1="90" x2="500" y2="390" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.96" />
                  <stop offset="60%" stopColor="#ffffff" stopOpacity="0.88" />
                  <stop offset="100%" stopColor="#f9ebd0" stopOpacity="0.15" />
                </linearGradient>
                <linearGradient id="beamFadeL" x1="500" y1="145" x2="120" y2="275" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
                  <stop offset="55%" stopColor="#fff7e2" stopOpacity="0.42" />
                  <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="beamFadeR" x1="500" y1="145" x2="880" y2="275" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
                  <stop offset="55%" stopColor="#fff7e2" stopOpacity="0.42" />
                  <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                </linearGradient>
                <filter id="whiteEdgeGlow" x="-10%" y="-10%" width="120%" height="120%">
                  <feGaussianBlur stdDeviation="3.4" result="soft" />
                  <feMerge>
                    <feMergeNode in="soft" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
                <filter id="softBeamBlur" x="-10%" y="-10%" width="120%" height="120%">
                  <feGaussianBlur stdDeviation="1.6" />
                </filter>
              </defs>

              <ellipse cx="500" cy="305" rx="445" ry="205" fill="url(#lotusCoreGlow)" />
              <circle cx="500" cy="148" r="135" fill="url(#shivBaseBurst)" />

              <g filter="url(#softBeamBlur)" opacity="0.82">
                <polygon points="498,146 115,248 128,266" fill="url(#beamFadeL)" />
                <polygon points="498,146 196,178 202,190" fill="url(#beamFadeL)" opacity="0.7" />
                <polygon points="498,146 270,84 282,92" fill="url(#beamFadeL)" opacity="0.55" />
                <polygon points="502,146 885,248 872,266" fill="url(#beamFadeR)" />
                <polygon points="502,146 804,178 798,190" fill="url(#beamFadeR)" opacity="0.7" />
                <polygon points="502,146 730,84 718,92" fill="url(#beamFadeR)" opacity="0.55" />
                <line x1="500" y1="145" x2="108" y2="210" stroke="#ffffff" strokeWidth="1.2" opacity="0.55" />
                <line x1="500" y1="145" x2="892" y2="210" stroke="#ffffff" strokeWidth="1.2" opacity="0.55" />
                <line x1="500" y1="145" x2="210" y2="108" stroke="#ffffff" strokeWidth="1" opacity="0.4" />
                <line x1="500" y1="145" x2="790" y2="108" stroke="#ffffff" strokeWidth="1" opacity="0.4" />
              </g>

              <g filter="url(#whiteEdgeGlow)">
                <path
                  className="petal-breathe petal-back-l"
                  d="M476 356 C392 316, 344 236, 356 144 C361 116, 376 96, 396 86 C428 112, 466 178, 492 346 Z"
                  fill="url(#wingFill)"
                  stroke="url(#petalEdgeWhite)"
                  strokeWidth="1.6"
                  opacity="0.58"
                />
                <path
                  className="petal-breathe petal-back-r"
                  d="M524 356 C608 316, 656 236, 644 144 C639 116, 624 96, 604 86 C572 112, 534 178, 508 346 Z"
                  fill="url(#wingFill)"
                  stroke="url(#petalEdgeWhite)"
                  strokeWidth="1.6"
                  opacity="0.58"
                />
                <path
                  className="petal-breathe petal-wing-l"
                  d="M312 372 C222 368, 152 342, 114 300 C102 287, 94 277, 86 270 C142 268, 222 288, 304 342 Z"
                  fill="url(#wingFill)"
                  stroke="url(#petalEdgeWhite)"
                  strokeWidth="2.1"
                />
                <path
                  className="petal-breathe petal-wing-r"
                  d="M688 372 C778 368, 848 342, 886 300 C898 287, 906 277, 914 270 C858 268, 778 288, 696 342 Z"
                  fill="url(#wingFill)"
                  stroke="url(#petalEdgeWhite)"
                  strokeWidth="2.1"
                />
                <g className="petal-breathe petal-mid-l">
                  <path
                    d="M332 374 C248 348, 182 296, 154 226 C147 210, 141 198, 134 190 C196 196, 266 232, 338 308 C356 328, 366 350, 368 370 Z"
                    fill="url(#petalLightFill)"
                    stroke="url(#petalEdgeWhite)"
                    strokeWidth="2.3"
                  />
                  <path d="M152 204 C216 248, 274 300, 326 358" stroke="#fffcf4" strokeWidth="1.1" opacity="0.38" />
                </g>
                <g className="petal-breathe petal-mid-r">
                  <path
                    d="M668 374 C752 348, 818 296, 846 226 C853 210, 859 198, 866 190 C804 196, 734 232, 662 308 C644 328, 634 350, 632 370 Z"
                    fill="url(#petalLightFill)"
                    stroke="url(#petalEdgeWhite)"
                    strokeWidth="2.3"
                  />
                  <path d="M848 204 C784 248, 726 300, 674 358" stroke="#fffcf4" strokeWidth="1.1" opacity="0.38" />
                </g>
                <g className="petal-breathe petal-inner-l">
                  <path
                    d="M446 376 C348 358, 286 302, 268 214 C262 178, 266 146, 280 124 C284 118, 288 112, 290 106 C342 126, 408 182, 446 276 C462 316, 466 350, 462 374 Z"
                    fill="url(#innerPetalFill)"
                    stroke="url(#petalEdgeWhite)"
                    strokeWidth="2.4"
                  />
                  <path d="M292 124 C328 192, 368 268, 412 354" stroke="#fffcf4" strokeWidth="1.2" opacity="0.46" />
                </g>
                <g className="petal-breathe petal-inner-r">
                  <path
                    d="M554 376 C652 358, 714 302, 732 214 C738 178, 734 146, 720 124 C716 118, 712 112, 710 106 C658 126, 592 182, 554 276 C538 316, 534 350, 538 374 Z"
                    fill="url(#innerPetalFill)"
                    stroke="url(#petalEdgeWhite)"
                    strokeWidth="2.4"
                  />
                  <path d="M708 124 C672 192, 632 268, 588 354" stroke="#fffcf4" strokeWidth="1.2" opacity="0.46" />
                </g>
              </g>

              <g filter="url(#whiteEdgeGlow)" opacity="0.52">
                <path
                  className="petal-breathe petal-ear-l"
                  d="M366 376 C332 328, 322 264, 344 218 C368 242, 396 292, 412 368 Z"
                  fill="url(#petalLightFill)"
                  stroke="#fffaf0"
                  strokeWidth="1.4"
                />
                <path
                  className="petal-breathe petal-ear-r"
                  d="M634 376 C668 328, 678 264, 656 218 C632 242, 604 292, 588 368 Z"
                  fill="url(#petalLightFill)"
                  stroke="#fffaf0"
                  strokeWidth="1.4"
                />
              </g>

              <g fill="#ffffff" opacity="0.72">
                <circle cx="318" cy="112" r="1.4" />
                <circle cx="682" cy="112" r="1.4" />
                <circle cx="222" cy="176" r="1.1" />
                <circle cx="778" cy="176" r="1.1" />
                <circle cx="408" cy="86" r="1.2" />
                <circle cx="592" cy="86" r="1.2" />
                <circle cx="172" cy="242" r="1" />
                <circle cx="828" cy="242" r="1" />
              </g>
            </svg>
          </div>

          {/* Golden Mandala Floor Rug beneath Chair */}
          <div className="mandala-floor" aria-hidden="true">
            <svg viewBox="0 0 400 400" fill="none">
              <circle cx="200" cy="200" r="192" stroke="#c79c4c" strokeWidth="1.4" opacity="0.55" />
              <circle cx="200" cy="200" r="178" stroke="#c79c4c" strokeWidth="0.9" strokeDasharray="4 4" opacity="0.45" />
              <circle cx="200" cy="200" r="158" stroke="#c79c4c" strokeWidth="1.2" opacity="0.5" />
              <circle cx="200" cy="200" r="126" stroke="#c79c4c" strokeWidth="1" opacity="0.42" />
              <circle cx="200" cy="200" r="92" stroke="#c79c4c" strokeWidth="1.1" opacity="0.4" />
              <circle cx="200" cy="200" r="56" stroke="#c79c4c" strokeWidth="1" opacity="0.38" />
              {Array.from({ length: 16 }, (_, i) => {
                const rot = i * 22.5;
                return (
                  <g key={i} transform={`rotate(${rot} 200 200)`}>
                    <path
                      d="M200 10 C212 34, 212 52, 200 72 C188 52, 188 34, 200 10 Z"
                      stroke="#c79c4c"
                      strokeWidth="1"
                      fill="rgba(218, 184, 114, 0.12)"
                      opacity="0.58"
                    />
                    <path
                      d="M200 44 C208 62, 208 82, 200 106 C192 82, 192 62, 200 44 Z"
                      stroke="#c79c4c"
                      strokeWidth="0.85"
                      opacity="0.42"
                    />
                    <circle cx="200" cy="28" r="2.2" fill="#c79c4c" opacity="0.48" />
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Sacred Shivling with Organic Water Dripping & Spreading */}
          <div className="stage-shivling">
            <div className="shivling-glow" aria-hidden="true" />
            <div className="crown-rain" aria-hidden="true"><i /><i /><i /></div>
            <Image
              src="/resources/shiv_ling.png"
              alt="Sacred Shivling behind P.P. Bhaiyaji"
              width={1312}
              height={1199}
              sizes="(max-width: 640px) 190px, (max-width: 1024px) 270px, 350px"
              preload
              draggable={false}
            />
            <div className="ling-droplets" aria-hidden="true">
              {LING_DROPS.map((drop, i) => (
                <span
                  key={i}
                  className={`ling-drop drift-${drop.drift}`}
                  style={{
                    '--left': `${drop.left}%`,
                    '--delay': `${drop.delay}s`,
                    '--dur': `${drop.dur}s`,
                    '--size': `${drop.size}px`,
                  } as CSSProperties}
                />
              ))}
            </div>
            <div className="basin-water" aria-hidden="true">
              <span className="basin-ripple r1" />
              <span className="basin-ripple r2" />
              <span className="basin-ripple r3" />
              {BASIN_DROPS.map((drop, i) => (
                <span
                  key={i}
                  className="basin-drop"
                  style={{
                    '--left': `${drop.left}%`,
                    '--top': `${drop.top}%`,
                    '--size': `${drop.size}px`,
                    '--delay': `${drop.delay}s`,
                    '--dur': `${drop.dur}s`,
                  } as CSSProperties}
                />
              ))}
            </div>
            <div className="channel-droplets" aria-hidden="true">
              {CHANNEL_BEADS.map((bead, i) => (
                <span
                  key={i}
                  className="channel-bead"
                  style={{
                    '--delay': `${bead.delay}s`,
                    '--dur': `${bead.dur}s`,
                    '--y': `${bead.y}px`,
                    '--size': `${bead.size}px`,
                  } as CSSProperties}
                />
              ))}
            </div>
            <div className="spout-drops" aria-hidden="true"><i /><i /><i /></div>
          </div>

          {/* Full-Length Seated Portrait of P.P. Bhaiyaji */}
          <div className="bhaiyaji-wrap">
            <Image
              className="bhaiyaji-img"
              src="/resources/bhaiyaji-full.png"
              alt="Guru P.P. Bhaiyaji seated peacefully"
              width={1059}
              height={1485}
              sizes="(max-width: 640px) 250px, (max-width: 1024px) 310px, 395px"
              preload
              draggable={false}
            />
          </div>

          {/* GPU-Accelerated Rotating 360° Circle of All 16 Chandra Devis */}
          {devis.map((devi, index) => {
            const rad = -Math.PI / 2 + index * STEP;
            const sinVal = Math.sin(rad);
            const behindCenter = sinVal < -0.78 || sinVal > 0.65;
            const delay = 0.72 + (index % 8) * 0.055;
            const isSelected = selectedDevi?.number === devi.number;

            return (
              <button
                key={devi.number}
                ref={el => { deviRefs.current[index] = el; }}
                type="button"
                className={`arch-devi${behindCenter ? ' is-behind' : ''}${isSelected ? ' is-active' : ''}`}
                style={{
                  '--entry-delay': `${delay.toFixed(2)}s`,
                } as CSSProperties}
                aria-label={`${devi.name} (${devi.hindiName}) — view details`}
                aria-pressed={isSelected}
                onPointerEnter={() => { hoverPauseRef.current = true; }}
                onPointerLeave={() => { hoverPauseRef.current = false; }}
                onClick={() => {
                  if (dragRef.current?.moved) return;
                  setSelectedDevi(devi);
                }}
              >
                <span className="arch-devi-inner">
                  <span className="arch-devi-halo" aria-hidden="true" />
                  <Image
                    src={devi.image}
                    alt={devi.name}
                    width={1199}
                    height={1312}
                    sizes="(max-width: 640px) 36px, (max-width: 1024px) 48px, 56px"
                    draggable={false}
                  />
                </span>
                <span className="arch-devi-tooltip" aria-hidden="true">
                  <strong>{devi.hindiName}</strong>
                  <i>&middot;</i>
                  <span>{devi.name}</span>
                </span>
              </button>
            );
          })}
        </section>

        {/* Mobile-only Framed Quote Card below the Sacred Stage */}
        <blockquote className="mobile-quote-card">
          <p>
            <span className="mobile-quote-mark" aria-hidden="true">&ldquo;</span>
            Real transformation happens
            <br />
            when knowledge becomes experience.&rdquo;
          </p>
          <cite className="mobile-quote-cite">
            <span>&mdash; P.P. Bhaiyaji</span>
          </cite>
        </blockquote>
      </main>

      <JourneySection />

      <KundaliniSection />

      <UpcomingEventsSection />

      <GoogleReviewsSection />

      <YouTubeSection />

      <AshramSection />

      <EnquirySection />

      <FooterSection />

      <GoldenSparkles />

      {/* Devi Detail Modal */}
      {selectedDevi && (
        <div
          className="devi-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="devi-modal-title"
          onClick={() => setSelectedDevi(null)}
        >
          <div className="devi-modal" onClick={e => e.stopPropagation()}>
            <button
              type="button"
              className="devi-modal-close"
              aria-label="Close details"
              onClick={() => setSelectedDevi(null)}
            >
              <X size={18} />
            </button>
            <div className="devi-modal-media">
              <div className="devi-modal-halo" aria-hidden="true" />
              <Image
                src={selectedDevi.image}
                alt={`Devi ${selectedDevi.name}`}
                width={1199}
                height={1312}
                sizes="180px"
                draggable={false}
              />
            </div>
            <div className="devi-modal-body">
              <p className="devi-modal-kicker">Chandra Kala {String(selectedDevi.number).padStart(2, '0')}</p>
              <h2 id="devi-modal-title" className="devi-modal-title">
                {selectedDevi.hindiName} <span>{selectedDevi.name}</span>
              </h2>
              <p className="devi-modal-essence">{selectedDevi.essence}</p>
              <p className="devi-modal-desc">{selectedDevi.description}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
