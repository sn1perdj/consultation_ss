'use client';

import Image from 'next/image';
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type TouchEvent,
} from 'react';
import { ArrowRight, Check } from 'lucide-react';
import '@/styles/kundalini.css';

export type KundaliniPhaseId = 'activate' | 'align' | 'achieve';

export interface KundaliniLevel {
  id: string;
  phase: KundaliniPhaseId;
  badge: string;
  shortLabel: string;
  shortTitle: string;
  title: string;
  tag: string;
  description: string;
  collapsedBullets: string[];
  expandedBullets: string[];
  image: string;
  imageAlt: string;
  imageFit?: 'portrait' | 'square';
  accent: string;
  accentBg: string;
  ctaLabel: string;
  ctaHref: string;
  isExternal?: boolean;
}

export interface KundaliniPhase {
  id: KundaliniPhaseId;
  label: string;
  range: string;
  subtitle: string;
  startIndex: number;
  span: number;
}

const KUNDALINI_PHASES: KundaliniPhase[] = [
  {
    id: 'activate',
    label: 'Activate',
    range: 'Level 1 – 3',
    subtitle: 'Foundation, Cleansing & Energy Activation',
    startIndex: 0,
    span: 3,
  },
  {
    id: 'align',
    label: 'Align',
    range: 'Level 4 – 6',
    subtitle: 'Deeper Healing, Balance & Shiva–Shakti Union',
    startIndex: 3,
    span: 3,
  },
  {
    id: 'achieve',
    label: 'Achieve',
    range: 'Higher Courses',
    subtitle: 'Advanced Practices for Higher Consciousness',
    startIndex: 6,
    span: 1,
  },
];

// Content aligned from Shiva Science posters + https://shivascience.com/kundalini-awakening/
const KUNDALINI_LEVELS: KundaliniLevel[] = [
  {
    id: 'level-1',
    phase: 'activate',
    badge: 'Level 1',
    shortLabel: 'L1',
    shortTitle: 'Muladhara Chakra',
    title: 'Foundation of Mooladhar Chakra',
    tag: 'Root · Grounding',
    description:
      'In-depth knowledge of Mooladhar Chakra and its four petals, where kundalini rests.',
    collapsedBullets: [
      'Sanjeevani Shakti',
      'Beej Mantra Diksha',
      'Self-healing methods',
    ],
    expandedBullets: [
      'Mooladhar Chakra & its four petals',
      'Sanjeevani Shakti activation',
      'Beej Mantra Diksha',
      'Techniques for self-healing',
    ],
    image: '/resources/kundalini-level-1.jpg',
    imageAlt:
      'Meditating yogi seated in lotus pose before a glowing crimson Muladhara root chakra mandala',
    imageFit: 'portrait',
    accent: 'rgba(196, 68, 42, 0.36)',
    accentBg: '#3d120c',
    ctaLabel: 'Register for Level 1',
    ctaHref: 'https://session.shivascience.com/chakra-meditation',
    isExternal: true,
  },
  {
    id: 'level-2',
    phase: 'activate',
    badge: 'Level 2',
    shortLabel: 'L2',
    shortTitle: 'Energy & Tools',
    title: 'Advanced Energy Practices & Tools',
    tag: 'Graha, Vastu · Clearing',
    description:
      'Advanced Mooladhar Chakra knowledge with Beejakshar Meditation, dowsing, planetary healing, and Vaastu Sadhana.',
    collapsedBullets: [
      'Beejakshar Meditation',
      'Subtle energy dowsing',
      'Planetary & Vaastu',
    ],
    expandedBullets: [
      'Beejakshar Meditation (Mooladhar)',
      'Dowsing for subtle energy sensing',
      'Planetary healing & Vaastu Sadhana',
      'Siddha Sanjeevani activation',
    ],
    image: '/resources/kundalini-level-2-hd.jpg',
    imageAlt:
      'Sacred golden dowsing pendulum, sunlit Vastu home, and harmonious glowing planets',
    imageFit: 'portrait',
    accent: 'rgba(202, 134, 48, 0.38)',
    accentBg: '#1e1b2c',
    ctaLabel: 'Register for Level 2',
    ctaHref: 'https://session.shivascience.com/chakra-meditation',
    isExternal: true,
  },
  {
    id: 'level-3',
    phase: 'activate',
    badge: 'Level 3',
    shortLabel: 'L3',
    shortTitle: 'Deep Sadhanas',
    title: 'Deep Transformational Sadhanas',
    tag: 'Protection · Ascension',
    description:
      'Deeper Mooladhar insights including Pitru Dosh Nivaran, family healing, deity activation, and energetic protection.',
    collapsedBullets: [
      'Pitru Dosh Nivaran',
      'Family healing',
      'Aura & protection',
    ],
    expandedBullets: [
      'Pitru Dosh Nivaran (Ascension Process)',
      'Healing techniques for your family',
      'Activation of Mooladhar deities',
      'Aura strengthening & protection',
    ],
    image: '/resources/kundalini-level-3-hd.jpg',
    imageAlt:
      'Meditating yogi surrounded by radiant golden, blue, and violet protective aura shields',
    imageFit: 'portrait',
    accent: 'rgba(116, 86, 204, 0.36)',
    accentBg: '#1b1d35',
    ctaLabel: 'Register for Level 3',
    ctaHref: 'https://session.shivascience.com/chakra-meditation',
    isExternal: true,
  },
  {
    id: 'level-4',
    phase: 'align',
    badge: 'Level 4',
    shortLabel: 'L4',
    shortTitle: 'Energy Growth',
    title: 'Energy Growth & Deeper Practices',
    tag: 'Higher Bodies · Stability',
    description:
      'Strengthen and expand your energy with Shiva–Shakti awareness, body purification, and higher-body practices.',
    collapsedBullets: [
      'Work with higher bodies',
      'Inner stability',
      'Sharir Shuddhi',
    ],
    expandedBullets: [
      'Strengthen and expand your energy',
      'Practices to work with higher bodies',
      'Inner stability & deeper connection',
      'Shiva–Shakti, Sharir Shuddhi & Mrityunjaya',
    ],
    image: '/resources/kundalini-level-4-hd.jpg',
    imageAlt:
      'Divine profiles of Lord Shiva with crescent moon and Goddess Shakti in serene cosmic harmony',
    imageFit: 'portrait',
    accent: 'rgba(72, 126, 208, 0.36)',
    accentBg: '#141d34',
    ctaLabel: 'Continue to Level 4',
    ctaHref: 'https://session.shivascience.com/divine-session/',
    isExternal: true,
  },
  {
    id: 'level-5',
    phase: 'align',
    badge: 'Level 5',
    shortLabel: 'L5',
    shortTitle: 'Unify Your Bodies',
    title: 'Unification of Your Bodies',
    tag: '5 Bodies · Vital Energy',
    description:
      'Unify Physical, Energy, Mind, Wisdom, and Bliss bodies, bringing the soul’s energy deeper into the physical body.',
    collapsedBullets: [
      'Unify all five bodies',
      'Soul energy alignment',
      'Saptadhatus & Pranas',
    ],
    expandedBullets: [
      'Meditations to unify all five bodies',
      'Bring soul’s energy into the body',
      'Methods for energy & alignment',
      'Saptadhatus & Panchapranas balancing',
    ],
    image: '/resources/kundalini-level-5-hd.jpg',
    imageAlt:
      'Translucent golden meditating figure illuminated by glowing nadis and five unified energy bodies',
    imageFit: 'portrait',
    accent: 'rgba(218, 150, 42, 0.42)',
    accentBg: '#2c1e0c',
    ctaLabel: 'Book Divine Session',
    ctaHref: 'https://session.shivascience.com/divine-session/',
    isExternal: true,
  },
  {
    id: 'level-6',
    phase: 'align',
    badge: 'Level 6',
    shortLabel: 'L6',
    shortTitle: 'Specialisation & Mastery',
    title: 'Specialisation & Mastery',
    tag: 'Organs · Tattva Shuddhi',
    description:
      'Work on specific organs, tissues, and systems alongside Tattva Shuddhi, specialised meditations, and Shiva Tattva Jagriti.',
    collapsedBullets: [
      'Organs & systems',
      'Tattva Shuddhi',
      'Specific deities',
    ],
    expandedBullets: [
      'Organs, tissues & systems (blood, bones, liver, kidneys)',
      'Specialised knowledge & meditations',
      'Mastery & work with specific deities',
      'Tattva Shuddhi & Shiva Tattva Jagriti',
    ],
    image: '/resources/kundalini-level-6-hd.jpg',
    imageAlt:
      'Meditating yogi inside a radiant blooming lotus with golden light ascending toward a starlit sky',
    imageFit: 'portrait',
    accent: 'rgba(168, 96, 178, 0.36)',
    accentBg: '#251a30',
    ctaLabel: 'Explore Level 6',
    ctaHref: 'https://wa.me/919359264077',
    isExternal: true,
  },
  {
    id: 'higher-courses',
    phase: 'achieve',
    badge: 'Higher Courses',
    shortLabel: 'Higher',
    shortTitle: 'Higher Courses',
    title: 'Higher Courses Guided by Bhaiyaji',
    tag: 'Achieve · By Eligibility',
    description:
      'Unlocked individually once P.P. Bhaiyaji has personally assessed your readiness — never on a fixed timeline.',
    collapsedBullets: ['Rakt Series', 'Rakt A, B & C', 'Senior Sadhaka'],
    expandedBullets: [
      'Rakt Series (Rakt A, Rakt B & Rakt C)',
      'Senior Sadhaka',
      'Readiness assessed by P.P. Bhaiyaji',
    ],
    image: '/resources/kundalini-higher-hd.jpg',
    imageAlt:
      'Radiant golden Trishul rising before misty Himalayan mountain peaks and a luminous dawn halo',
    imageFit: 'portrait',
    accent: 'rgba(214, 156, 52, 0.42)',
    accentBg: '#2a1d26',
    ctaLabel: 'Contact For Details',
    ctaHref: 'https://wa.me/919359264077',
    isExternal: true,
  },
];

function KundaliniLotusMark() {
  return (
    <svg viewBox="0 0 64 36" width="54" height="30" fill="none" aria-hidden="true">
      <path
        d="M32 3 C26.6 11.4, 26.2 21, 32 29.6 C37.8 21, 37.4 11.4, 32 3 Z"
        stroke="url(#kundaliniGold)"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      <path
        d="M29.4 29 C21.2 25.2, 17.6 17.8, 17.6 9.8 C23 13.8, 27.2 20.2, 29.4 29 Z"
        stroke="url(#kundaliniGold)"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path
        d="M34.6 29 C42.8 25.2, 46.4 17.8, 46.4 9.8 C41 13.8, 36.8 20.2, 34.6 29 Z"
        stroke="url(#kundaliniGold)"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path
        d="M27.2 30.4 C17.6 29.8, 10 25, 6 17.6 C14 18.8, 21.2 23, 27.2 30.4 Z"
        stroke="url(#kundaliniGold)"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M36.8 30.4 C46.4 29.8, 54 25, 58 17.6 C50 18.8, 42.8 23, 36.8 30.4 Z"
        stroke="url(#kundaliniGold)"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <defs>
        <linearGradient id="kundaliniGold" x1="32" y1="3" x2="32" y2="31" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#e2be70" />
          <stop offset="100%" stopColor="#9f6c1c" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function CornerLotusWatermark({ side }: { side: 'left' | 'right' }) {
  return (
    <svg
      className={`kundalini-corner-lotus is-${side}`}
      viewBox="0 0 360 300"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M-20 260 C34 190, 96 98, 178 18 C176 112, 134 214, -20 260 Z"
        fill="rgba(255,255,255,0.22)"
        stroke="rgba(181, 136, 53, 0.2)"
        strokeWidth="1.3"
      />
      <path
        d="M-10 266 C66 208, 162 156, 266 126 C206 204, 118 258, -10 266 Z"
        fill="rgba(255,255,255,0.18)"
        stroke="rgba(181, 136, 53, 0.16)"
        strokeWidth="1.2"
      />
      <path
        d="M-30 246 C-12 154, 24 64, 88 -8 C108 72, 82 174, -30 246 Z"
        fill="rgba(255,255,255,0.16)"
        stroke="rgba(181, 136, 53, 0.16)"
        strokeWidth="1.2"
      />
      <path
        d="M0 282 C96 254, 198 242, 314 252 C228 292, 118 302, 0 282 Z"
        fill="rgba(255,255,255,0.14)"
        stroke="rgba(181, 136, 53, 0.14)"
        strokeWidth="1.1"
      />
    </svg>
  );
}

export default function KundaliniSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [poppedIndex, setPoppedIndex] = useState<number | null>(null);
  const activeIndexRef = useRef(0);
  const hoverTimerRef = useRef<number | null>(null);
  const popTimerRef = useRef<number | null>(null);
  const popRafRef = useRef<number | null>(null);
  const mobileSwipeRef = useRef<{
    startX: number;
    startY: number;
    lastStepX: number;
    axis: 'x' | 'y' | null;
    didSwipe: boolean;
  } | null>(null);
  const activeLevel = KUNDALINI_LEVELS[activeIndex];
  const activePhase = activeLevel.phase;

  useEffect(() => {
    activeIndexRef.current = activeIndex;
  }, [activeIndex]);

  useEffect(() => {
    return () => {
      if (hoverTimerRef.current !== null) {
        window.clearTimeout(hoverTimerRef.current);
      }
      if (popTimerRef.current !== null) {
        window.clearTimeout(popTimerRef.current);
      }
      if (popRafRef.current !== null) {
        window.cancelAnimationFrame(popRafRef.current);
      }
    };
  }, []);

  const triggerMobilePop = (index: number) => {
    if (popTimerRef.current !== null) {
      window.clearTimeout(popTimerRef.current);
      popTimerRef.current = null;
    }
    if (popRafRef.current !== null) {
      window.cancelAnimationFrame(popRafRef.current);
      popRafRef.current = null;
    }
    setPoppedIndex(null);
    popRafRef.current = window.requestAnimationFrame(() => {
      popRafRef.current = null;
      setPoppedIndex(index);
      popTimerRef.current = window.setTimeout(() => {
        setPoppedIndex(null);
        popTimerRef.current = null;
      }, 480);
    });
  };

  const selectMobileCard = (index: number) => {
    const clamped = Math.max(0, Math.min(index, KUNDALINI_LEVELS.length - 1));
    activeIndexRef.current = clamped;
    setActiveIndex(clamped);
    triggerMobilePop(clamped);
  };

  const clearHoverTimer = () => {
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
  };

  const handleCardPointerEnter = (index: number, pointerType: string) => {
    if (pointerType !== 'mouse' || index === activeIndex) return;
    clearHoverTimer();
    hoverTimerRef.current = window.setTimeout(() => {
      setActiveIndex(index);
      hoverTimerRef.current = null;
    }, 90);
  };

  const handleCardActivate = (index: number) => {
    clearHoverTimer();
    setActiveIndex(index);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      setActiveIndex(prev => (prev + 1) % KUNDALINI_LEVELS.length);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      setActiveIndex(prev => (prev - 1 + KUNDALINI_LEVELS.length) % KUNDALINI_LEVELS.length);
    } else if (event.key === 'Home') {
      event.preventDefault();
      setActiveIndex(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      setActiveIndex(KUNDALINI_LEVELS.length - 1);
    }
  };

  const handleMobileCardPointerEnter = (index: number, pointerType: string) => {
    if (pointerType !== 'mouse' || index === activeIndex) return;
    clearHoverTimer();
    hoverTimerRef.current = window.setTimeout(() => {
      selectMobileCard(index);
      hoverTimerRef.current = null;
    }, 90);
  };

  const handleMobileSwipeStart = (clientX: number, clientY: number) => {
    mobileSwipeRef.current = {
      startX: clientX,
      startY: clientY,
      lastStepX: clientX,
      axis: null,
      didSwipe: false,
    };
  };

  const handleMobileSwipeMove = (clientX: number, clientY: number) => {
    const swipe = mobileSwipeRef.current;
    if (!swipe) return;

    const dxFromStart = clientX - swipe.startX;
    const dyFromStart = clientY - swipe.startY;

    if (!swipe.axis) {
      if (Math.abs(dxFromStart) < 8 && Math.abs(dyFromStart) < 8) return;
      swipe.axis = Math.abs(dxFromStart) >= Math.abs(dyFromStart) ? 'x' : 'y';
    }

    if (swipe.axis !== 'x') return;

    const stepDelta = clientX - swipe.lastStepX;
    const threshold = 40;
    if (Math.abs(stepDelta) >= threshold) {
      const direction = stepDelta < 0 ? -1 : 1;
      swipe.lastStepX = clientX;
      swipe.didSwipe = true;
      const current = activeIndexRef.current;
      const next = Math.max(0, Math.min(current + direction, KUNDALINI_LEVELS.length - 1));
      if (next !== current) {
        selectMobileCard(next);
      }
    }
  };

  const handleMobileSwipeEnd = () => {
    if (mobileSwipeRef.current?.didSwipe) {
      window.setTimeout(() => {
        mobileSwipeRef.current = null;
      }, 40);
      return;
    }
    mobileSwipeRef.current = null;
  };

  const handleMobileTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    const touch = event.touches[0];
    if (!touch) return;
    handleMobileSwipeStart(touch.clientX, touch.clientY);
  };

  const handleMobileTouchMove = (event: TouchEvent<HTMLDivElement>) => {
    const touch = event.touches[0];
    if (!touch) return;
    handleMobileSwipeMove(touch.clientX, touch.clientY);
  };

  const handleMobilePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse') return;
    if (event.target instanceof Element && event.target.closest('a')) return;
    handleMobileSwipeStart(event.clientX, event.clientY);
  };

  const handleMobilePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse') return;
    handleMobileSwipeMove(event.clientX, event.clientY);
  };

  const handleMobileCardClick = (index: number) => {
    if (mobileSwipeRef.current?.didSwipe) {
      mobileSwipeRef.current = null;
      return;
    }
    clearHoverTimer();
    selectMobileCard(index);
  };

  return (
    <section
      id="kundalini"
      className="kundalini-section"
      aria-labelledby="kundalini-heading"
    >
      {/* Hidden anchor hooks matching shivascience.com/kundalini-awakening/ */}
      <span id="awake" className="kundalini-anchor" aria-hidden="true" />
      <span id="align" className="kundalini-anchor" aria-hidden="true" />
      <span id="achieve" className="kundalini-anchor" aria-hidden="true" />

      <CornerLotusWatermark side="left" />
      <CornerLotusWatermark side="right" />
      <div className="kundalini-mountains" aria-hidden="true">
        <svg viewBox="0 0 1440 220" preserveAspectRatio="none" fill="none">
          <path
            d="M0 164 L96 138 L178 156 L292 108 L402 150 L534 118 L662 154 L796 112 L922 146 L1056 102 L1178 140 L1304 94 L1440 138 L1440 220 L0 220 Z"
            fill="url(#mountainFar)"
          />
          <path
            d="M0 184 L128 158 L242 178 L368 140 L488 176 L632 146 L760 180 L908 148 L1042 182 L1192 144 L1338 174 L1440 154 L1440 220 L0 220 Z"
            fill="url(#mountainNear)"
          />
          <defs>
            <linearGradient id="mountainFar" x1="720" y1="90" x2="720" y2="220" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="rgba(222, 198, 170, 0.28)" />
              <stop offset="100%" stopColor="rgba(241, 224, 204, 0.04)" />
            </linearGradient>
            <linearGradient id="mountainNear" x1="720" y1="140" x2="720" y2="220" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="rgba(204, 174, 138, 0.24)" />
              <stop offset="100%" stopColor="rgba(238, 220, 198, 0.08)" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      <div className="kundalini-inner">
        <header className="kundalini-header">
          <div className="kundalini-ornament" aria-hidden="true">
            <span className="kundalini-ornament-line" />
            <KundaliniLotusMark />
            <span className="kundalini-ornament-line" />
          </div>

          <h2 id="kundalini-heading" className="kundalini-title">
            Kundalini Awakening
          </h2>

          <p className="kundalini-tagline">
            <span className="kundalini-tagline-line" aria-hidden="true" />
            <span>Awaken Your Inner Power</span>
            <span className="kundalini-tagline-line" aria-hidden="true" />
          </p>

          <p className="kundalini-subtitle">
            A structured journey of chakra meditation, healing and higher energy
            practices for inner growth and transformation.
          </p>
        </header>

        {/* Desktop / Wide Screen: Smooth Expanding Accordion Card Deck (hover or click) */}
        <div
          className="kundalini-deck"
          role="tablist"
          aria-label="Kundalini Awakening levels"
          onKeyDown={handleKeyDown}
          onPointerLeave={clearHoverTimer}
        >
          {KUNDALINI_LEVELS.map((level, index) => {
            const isActive = index === activeIndex;
            const distance = Math.abs(index - activeIndex);
            const zIndex = isActive ? 24 : Math.max(1, 14 - distance);
            const side = index < activeIndex ? 'left' : index > activeIndex ? 'right' : 'center';

            const style = {
              '--card-z': zIndex,
              '--card-accent': level.accent,
              '--card-media-bg': level.accentBg,
            } as CSSProperties;

            return (
              <div
                key={level.id}
                role="tab"
                tabIndex={isActive ? 0 : -1}
                aria-selected={isActive}
                aria-label={`${level.badge}: ${level.title}`}
                className={`kundalini-card${isActive ? ' is-active' : ' is-collapsed'} is-${side}`}
                style={style}
                onPointerEnter={e => handleCardPointerEnter(index, e.pointerType)}
                onClick={() => handleCardActivate(index)}
                onKeyDown={e => {
                  if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) {
                    e.preventDefault();
                    handleCardActivate(index);
                  }
                }}
              >
                {/* Expanded Full Card Layer */}
                <div className="kundalini-layer-expanded" aria-hidden={!isActive}>
                  <div className="kundalini-active-media">
                    <Image
                      src={level.image}
                      alt={isActive ? level.imageAlt : ''}
                      fill
                      sizes="(max-width: 1240px) 480px, 380px"
                      className="kundalini-active-img"
                    />
                    <span className="kundalini-active-fade" aria-hidden="true" />
                  </div>

                  <div className="kundalini-active-body">
                    <span className="kundalini-badge is-active">{level.badge}</span>
                    <h3 className="kundalini-active-title">{level.title}</h3>
                    <span className="kundalini-tag">{level.tag}</span>

                    <ul className="kundalini-checks is-expanded">
                      {level.expandedBullets.map(item => (
                        <li key={item}>
                          <Check size={14} strokeWidth={2.8} aria-hidden="true" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>

                    <a
                      href={level.ctaHref}
                      className="kundalini-cta"
                      tabIndex={isActive ? 0 : -1}
                      target={level.isExternal ? '_blank' : undefined}
                      rel={level.isExternal ? 'noopener noreferrer' : undefined}
                      onClick={e => e.stopPropagation()}
                    >
                      <span>{level.ctaLabel}</span>
                      <ArrowRight size={15} strokeWidth={2} aria-hidden="true" />
                    </a>
                  </div>
                </div>

                {/* Collapsed Vertical Fan Layer */}
                <div className="kundalini-layer-collapsed" aria-hidden={isActive}>
                  <span className="kundalini-badge">{level.badge}</span>

                  <span className="kundalini-thumb">
                    <Image
                      src={level.image}
                      alt={isActive ? '' : level.imageAlt}
                      fill
                      sizes="280px"
                      className="kundalini-thumb-img"
                    />
                  </span>

                  <span className="kundalini-collapsed-title">{level.shortTitle}</span>

                  <span className="kundalini-checks is-compact">
                    {level.collapsedBullets.map(item => (
                      <span key={item} className="kundalini-check-row">
                        <Check size={12} strokeWidth={2.8} aria-hidden="true" />
                        <span>{item}</span>
                      </span>
                    ))}
                  </span>
                </div>

                <span className="kundalini-card-sheen" aria-hidden="true" />
              </div>
            );
          })}
        </div>

        {/* Tablet & Mobile: Clean Level Selector + Featured Active Card */}
        <div className="kundalini-mobile-shell">
          <div className="kundalini-mobile-tabs" role="tablist" aria-label="Select Kundalini level">
            {KUNDALINI_LEVELS.map((level, index) => (
              <button
                key={level.id}
                type="button"
                role="tab"
                aria-selected={index === activeIndex}
                className={`kundalini-mobile-tab${index === activeIndex ? ' is-active' : ''}`}
                onClick={() => setActiveIndex(index)}
              >
                {level.shortLabel}
              </button>
            ))}
          </div>

          <article
            className="kundalini-mobile-card"
            aria-label={`${activeLevel.badge}: ${activeLevel.title}`}
          >
            <div className={`kundalini-mobile-media${activeLevel.imageFit === 'portrait' ? ' is-portrait' : ''}`}>
              <Image
                src={activeLevel.image}
                alt={activeLevel.imageAlt}
                fill
                sizes="(max-width: 767px) 100vw, 480px"
                className="kundalini-mobile-img"
              />
              <span className="kundalini-badge is-floating">{activeLevel.badge}</span>
            </div>

            <div className="kundalini-mobile-body">
              <span className="kundalini-tag">{activeLevel.tag}</span>
              <h3 className="kundalini-mobile-title">{activeLevel.title}</h3>
              <p className="kundalini-mobile-desc">{activeLevel.description}</p>

              <ul className="kundalini-checks is-expanded">
                {activeLevel.expandedBullets.map(item => (
                  <li key={item}>
                    <Check size={14} strokeWidth={2.8} aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <a
                href={activeLevel.ctaHref}
                className="kundalini-cta"
                target={activeLevel.isExternal ? '_blank' : undefined}
                rel={activeLevel.isExternal ? 'noopener noreferrer' : undefined}
              >
                <span>{activeLevel.ctaLabel}</span>
                <ArrowRight size={15} strokeWidth={2} aria-hidden="true" />
              </a>
            </div>
          </article>

          {/* Mobile-only (<= 767px): Vertical stacked card deck matching desktop */}
          <div
            className="kundalini-mobile-deck"
            role="tablist"
            aria-label="Kundalini Awakening stacked cards"
            onKeyDown={handleKeyDown}
            onPointerLeave={clearHoverTimer}
            onTouchStart={handleMobileTouchStart}
            onTouchMove={handleMobileTouchMove}
            onTouchEnd={handleMobileSwipeEnd}
            onTouchCancel={handleMobileSwipeEnd}
            onPointerDown={handleMobilePointerDown}
            onPointerMove={handleMobilePointerMove}
            onPointerUp={handleMobileSwipeEnd}
            onPointerCancel={handleMobileSwipeEnd}
          >
            {KUNDALINI_LEVELS.map((level, index) => {
              const isActive = index === activeIndex;
              const isPopped = isActive && poppedIndex === index;
              const distance = Math.abs(index - activeIndex);
              const zIndex = isActive ? 30 : Math.max(1, 22 - distance * 3);
              const side = index < activeIndex ? 'left' : index > activeIndex ? 'right' : 'center';

              const style = {
                '--mcard-z': zIndex,
                '--mcard-dist': distance,
                '--card-accent': level.accent,
                '--card-media-bg': level.accentBg,
              } as CSSProperties;

              return (
                <div
                  key={level.id}
                  role="tab"
                  tabIndex={isActive ? 0 : -1}
                  aria-selected={isActive}
                  aria-label={`${level.badge}: ${level.title}`}
                  className={`kundalini-mcard${isActive ? ' is-active' : ' is-collapsed'}${isPopped ? ' is-popped' : ''} is-${side}`}
                  style={style}
                  onPointerEnter={e => handleMobileCardPointerEnter(index, e.pointerType)}
                  onClick={() => handleMobileCardClick(index)}
                  onKeyDown={e => {
                    if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) {
                      e.preventDefault();
                      selectMobileCard(index);
                    }
                  }}
                >
                  <div className="kundalini-mcard-expanded" aria-hidden={!isActive}>
                    <div className="kundalini-mcard-media">
                      <Image
                        src={level.image}
                        alt={isActive ? level.imageAlt : ''}
                        fill
                        sizes="260px"
                        className="kundalini-mcard-img"
                      />
                      <span className="kundalini-badge is-floating">{level.badge}</span>
                      <span className="kundalini-mcard-fade" aria-hidden="true" />
                    </div>

                    <div className="kundalini-mcard-body">
                      <h3 className="kundalini-mcard-title">{level.title}</h3>
                      <span className="kundalini-tag kundalini-mcard-tag">{level.tag}</span>

                      <ul className="kundalini-checks kundalini-mcard-checks">
                        {level.expandedBullets.map(item => (
                          <li key={item}>
                            <Check size={12} strokeWidth={2.7} aria-hidden="true" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>

                      <a
                        href={level.ctaHref}
                        className="kundalini-cta kundalini-mcard-cta"
                        tabIndex={isActive ? 0 : -1}
                        target={level.isExternal ? '_blank' : undefined}
                        rel={level.isExternal ? 'noopener noreferrer' : undefined}
                        onClick={e => e.stopPropagation()}
                      >
                        <span>{level.phase !== 'achieve' ? `Register for ${level.badge}` : level.ctaLabel}</span>
                        <ArrowRight size={13} strokeWidth={2.1} aria-hidden="true" />
                      </a>
                    </div>
                  </div>

                  <div className="kundalini-mcard-spine" aria-hidden={isActive}>
                    <Image
                      src={level.image}
                      alt=""
                      fill
                      sizes="60px"
                      className="kundalini-mcard-spine-img"
                    />
                    <span className="kundalini-mcard-spine-scrim" aria-hidden="true" />
                    <span className="kundalini-mcard-spine-inner">
                      <span className="kundalini-mcard-spine-label">{level.badge}</span>
                    </span>
                  </div>

                  <span className="kundalini-card-sheen" aria-hidden="true" />
                </div>
              );
            })}
          </div>
        </div>

        {/* 3-Phase Grouped Bracket Track: Activate · Align · Achieve */}
        <div className="kundalini-phases" aria-label="Course progression stages">
          {KUNDALINI_PHASES.map(phase => {
            const isPhaseActive = activePhase === phase.id;
            return (
              <div
                key={phase.id}
                className={`kundalini-phase is-span-${phase.span}${isPhaseActive ? ' is-active' : ''}`}
              >
                <div className="kundalini-bracket">
                  <span className="kundalini-bracket-arm is-left" aria-hidden="true" />
                  <button
                    type="button"
                    className={`kundalini-phase-pill${isPhaseActive ? ' is-active' : ''}`}
                    aria-pressed={isPhaseActive}
                    onClick={() => setActiveIndex(phase.startIndex)}
                  >
                    {phase.label}
                  </button>
                  <span className="kundalini-bracket-arm is-right" aria-hidden="true" />
                </div>

                <div className="kundalini-phase-meta">
                  <strong className="kundalini-phase-range">{phase.range}</strong>
                  <span className="kundalini-phase-sub">{phase.subtitle}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
