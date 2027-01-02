'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Brain,
  Compass,
  Droplet,
  Flame,
  HeartPulse,
  Layers,
  Puzzle,
  ScanEye,
  Sparkles,
  Stethoscope,
  Sun,
  Users,
  Wind,
  type LucideIcon,
} from 'lucide-react';
import '@/styles/journey.css';

interface JourneyOption {
  label: string;
  icon: LucideIcon;
  muted?: boolean;
}

interface JourneyCardData {
  id: string;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
  emblem: 'lotus' | 'healing' | 'divine';
  options: JourneyOption[];
  ctaLabel: string;
  ctaHref: string;
}

const JOURNEY_CARDS: JourneyCardData[] = [
  {
    id: 'meditation',
    title: 'Chakra Meditation',
    description:
      'Structured Vedic learning, Tattva Shuddhi, and guided Kundalini awakening.',
    image: '/resources/journey-meditation.jpg',
    imageAlt:
      'Meditating yogi seated in lotus posture with glowing chakras against a warm golden sunrise',
    emblem: 'lotus',
    options: [
      { label: 'Level 1–3', icon: Layers },
      { label: 'Level 4–6', icon: Layers },
      { label: 'Tattva Shuddhi', icon: Wind },
      { label: 'Kundalini', icon: Flame },
      { label: 'Sadhana', icon: Sun },
    ],
    ctaLabel: 'Explore Courses',
    ctaHref: '#kundalini',
  },
  {
    id: 'healing',
    title: 'Healing',
    description:
      'Address physical, emotional, and ancestral imbalances through sacred energy healing.',
    image: '/resources/journey-healing.jpg',
    imageAlt:
      'Graceful cupped hands cradling a radiant golden-ivory lotus flower emitting healing light',
    emblem: 'healing',
    options: [
      { label: 'Diabetes', icon: Droplet },
      { label: 'Autism', icon: Puzzle },
      { label: 'Stress & Anxiety', icon: Brain },
      { label: 'Pain Relief', icon: HeartPulse },
      { label: 'Pitru Dosha', icon: Users },
    ],
    ctaLabel: 'Explore Healing',
    ctaHref: '#events',
  },
  {
    id: 'consultation',
    title: 'Consultation',
    description:
      'Personal guidance, aura diagnostics, and higher insights for key areas of life.',
    image: '/resources/journey-consultation.jpg',
    imageAlt:
      'Antique brass diya lamp, crystal aura sphere, sacred geometric scroll, and rudraksha mala',
    emblem: 'divine',
    options: [
      { label: 'Divine Session', icon: Sparkles },
      { label: 'Aura Scanning', icon: ScanEye },
      { label: 'Doctor Consult', icon: Stethoscope },
      { label: 'Vastu Guidance', icon: Compass },
    ],
    ctaLabel: 'Book a Session',
    ctaHref: '/consultation',
  },
];

function LotusHeaderMark() {
  return (
    <svg viewBox="0 0 48 28" width="42" height="24" fill="none" aria-hidden="true">
      <path
        d="M24 3 C20.2 9.2, 19.8 16.4, 24 22.8 C28.2 16.4, 27.8 9.2, 24 3 Z"
        stroke="url(#journeyGold)"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M22.2 22.4 C16.2 19.4, 13.4 13.8, 13.4 7.8 C17.4 10.6, 20.6 15.6, 22.2 22.4 Z"
        stroke="url(#journeyGold)"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M25.8 22.4 C31.8 19.4, 34.6 13.8, 34.6 7.8 C30.6 10.6, 27.4 15.6, 25.8 22.4 Z"
        stroke="url(#journeyGold)"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M20.6 23.2 C13.2 22.6, 7.6 19, 4.8 13.6 C10.6 14.4, 16 17.6, 20.6 23.2 Z"
        stroke="url(#journeyGold)"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M27.4 23.2 C34.8 22.6, 40.4 19, 43.2 13.6 C37.4 14.4, 32 17.6, 27.4 23.2 Z"
        stroke="url(#journeyGold)"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <defs>
        <linearGradient id="journeyGold" x1="24" y1="3" x2="24" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#d7b670" />
          <stop offset="100%" stopColor="#a87523" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function CardEmblem({ type }: { type: JourneyCardData['emblem'] }) {
  if (type === 'lotus') {
    return (
      <svg viewBox="0 0 52 34" width="44" height="29" fill="none" aria-hidden="true">
        <path
          d="M26 4 C21.8 11, 21.4 19, 26 26.5 C30.6 19, 30.2 11, 26 4 Z"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        <path
          d="M23.8 26 C17 22.8, 13.8 16.5, 13.8 9.8 C18.2 13, 22 18.6, 23.8 26 Z"
          stroke="currentColor"
          strokeWidth="1.65"
          strokeLinejoin="round"
        />
        <path
          d="M28.2 26 C35 22.8, 38.2 16.5, 38.2 9.8 C33.8 13, 30 18.6, 28.2 26 Z"
          stroke="currentColor"
          strokeWidth="1.65"
          strokeLinejoin="round"
        />
        <path
          d="M22 27.2 C13.5 26.8, 7.6 22.8, 4.4 16.8 C10.8 17.6, 16.8 21, 22 27.2 Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M30 27.2 C38.5 26.8, 44.4 22.8, 47.6 16.8 C41.2 17.6, 35.2 21, 30 27.2 Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (type === 'healing') {
    return (
      <svg viewBox="0 0 52 38" width="44" height="32" fill="none" aria-hidden="true">
        <path
          d="M26 4 C23.2 8.8, 23 14, 26 19 C29 14, 28.8 8.8, 26 4 Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M24.2 18.8 C19.8 16.8, 17.8 12.6, 18 8.2 C21 10.2, 23.2 13.8, 24.2 18.8 Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M27.8 18.8 C32.2 16.8, 34.2 12.6, 34 8.2 C31 10.2, 28.8 13.8, 27.8 18.8 Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M24 27.5 C16.8 26.2, 11.4 22, 10.6 15.6 C14.6 18.4, 17.4 21.8, 19.6 24.5"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M28 27.5 C35.2 26.2, 40.6 22, 41.4 15.6 C37.4 18.4, 34.6 21.8, 32.4 24.5"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M15.6 33 C17.6 30, 21.4 29, 24 29.8 M36.4 33 C34.4 30, 30.6 29, 28 29.8"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M12.5 24 L10.2 33.5 M39.5 24 L41.8 33.5"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <circle cx="26" cy="23.5" r="1.4" fill="currentColor" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 52 36" width="44" height="30" fill="none" aria-hidden="true">
      <circle cx="26" cy="7" r="2.6" fill="currentColor" opacity="0.9" />
      <path
        d="M26 11.5 C21.8 16.8, 21.6 23, 26 28.5 C30.4 23, 30.2 16.8, 26 11.5 Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d="M23.5 28 C16.6 25.2, 13.4 19.6, 13.8 13.2 C18 15.6, 21.5 20.6, 23.5 28 Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M28.5 28 C35.4 25.2, 38.6 19.6, 38.2 13.2 C34 15.6, 30.5 20.6, 28.5 28 Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M21 29 C13.5 29, 8.5 26, 6 21 C11.8 21.4, 16.8 24, 21 29 Z"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinejoin="round"
      />
      <path
        d="M31 29 C38.5 29, 43.5 26, 46 21 C40.2 21.4, 35.2 24, 31 29 Z"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function AmbientLotusBackdrop({ side }: { side: 'left' | 'right' }) {
  return (
    <svg
      className={`journey-bg-lotus is-${side}`}
      viewBox="0 0 260 280"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M40 240 C48 160, 100 84, 178 36 C164 114, 128 190, 40 240 Z"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <path
        d="M30 244 C78 184, 152 140, 232 118 C186 178, 122 224, 30 244 Z"
        stroke="currentColor"
        strokeWidth="1.3"
      />
      <path
        d="M22 232 C10 156, 38 78, 92 24 C104 92, 86 168, 22 232 Z"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      <path
        d="M42 252 C104 222, 178 210, 246 220 C190 252, 118 264, 42 252 Z"
        stroke="currentColor"
        strokeWidth="1.2"
      />
    </svg>
  );
}

const AUTO_SCROLL_INTERVAL_MS = 2000;
const SLIDE_DURATION_MS = 680;
const TOTAL_CARDS = JOURNEY_CARDS.length;

function easeInOutSine(t: number): number {
  return -(Math.cos(Math.PI * t) - 1) / 2;
}

export default function JourneySection() {
  const gridRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;

    const mobileMq = window.matchMedia('(max-width: 767px)');
    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');

    let rafId = 0;
    let wrapRafId = 0;
    let timerId = 0;
    let scrollEndTimer = 0;
    let paused = false;
    let isAnimating = false;
    let destroyed = false;
    let lastNearestSlot = 0;
    let cachedMetrics = { step: 0, loopWidth: 0, baseCenter: 0 };

    const getCardElements = () => Array.from(grid.querySelectorAll<HTMLElement>('.journey-card'));

    const clearCardStyles = () => {
      const cards = getCardElements();
      for (const card of cards) {
        card.style.removeProperty('transform');
        card.style.removeProperty('opacity');
        card.style.removeProperty('--card-focus');
        card.style.removeProperty('--card-scale');
      }
    };

    const measure = () => {
      const prevFirst = grid.querySelector<HTMLElement>('[data-set="prev"][data-card-index="0"]');
      const mainFirst = grid.querySelector<HTMLElement>('[data-set="main"][data-card-index="0"]');
      const mainSecond = grid.querySelector<HTMLElement>('[data-set="main"][data-card-index="1"]');
      if (!prevFirst || !mainFirst || !mainSecond) {
        cachedMetrics = { step: 0, loopWidth: 0, baseCenter: 0 };
        return cachedMetrics;
      }
      // Subpixel centers via getBoundingClientRect() are invariant to transform: scale()
      const gridRect = grid.getBoundingClientRect();
      const centerOf = (el: HTMLElement) => {
        const rect = el.getBoundingClientRect();
        return rect.left + rect.width / 2 - gridRect.left + grid.scrollLeft;
      };
      const prevCenter = centerOf(prevFirst);
      const mainCenter = centerOf(mainFirst);
      const secondCenter = centerOf(mainSecond);
      const step = secondCenter - mainCenter;
      const loopWidth = mainCenter - prevCenter;
      const baseCenter = mainCenter - gridRect.width / 2;
      cachedMetrics = { step, loopWidth, baseCenter };
      return cachedMetrics;
    };

    const applyCardDepth = (
      scrollLeft: number,
      metrics: { step: number; baseCenter: number },
      syncReact = true,
    ) => {
      if (metrics.step <= 0) return;
      const cards = getCardElements();
      const floatSlot = (scrollLeft - metrics.baseCenter) / metrics.step;

      for (let i = 0; i < cards.length; i++) {
        // prev = 0..2 (slots -3..-1), main = 3..5 (slots 0..2), next = 6..8 (slots 3..5)
        const cardSlot = i - TOTAL_CARDS;
        const dist = Math.min(1, Math.abs(cardSlot - floatSlot));
        const rawFocus = 1 - dist;
        // Smoothstep gives zero slope at both ends so scale/opacity settle without a stop-time jerk
        const focus = rawFocus * rawFocus * (3 - 2 * rawFocus);
        const scale = 0.92 + 0.08 * focus;
        const opacity = 0.78 + 0.22 * focus;

        const card = cards[i];
        card.style.transform = `translate3d(0, 0, 0) scale(${scale.toFixed(4)})`;
        card.style.opacity = opacity.toFixed(4);
        card.style.setProperty('--card-focus', focus.toFixed(4));
        card.style.setProperty('--card-scale', scale.toFixed(4));
      }

      const nearestSlot = Math.round(floatSlot);
      if (nearestSlot !== lastNearestSlot) {
        lastNearestSlot = nearestSlot;
        const nearestPos = nearestSlot + TOTAL_CARDS;
        for (let i = 0; i < cards.length; i++) {
          cards[i].classList.toggle('is-centered', i === nearestPos);
        }
        if (syncReact) {
          const idx = ((nearestSlot % TOTAL_CARDS) + TOTAL_CARDS) % TOTAL_CARDS;
          setActiveIndex(prev => (prev === idx ? prev : idx));
        }
      }
    };

    const syncCenteredCard = (known?: { step: number; baseCenter: number }, syncReact = true) => {
      if (!mobileMq.matches) return;
      const metrics = known ?? (cachedMetrics.step > 0 ? cachedMetrics : measure());
      if (metrics.step <= 0) return;
      applyCardDepth(grid.scrollLeft, metrics, syncReact);
    };

    const jumpSilently = (newLeft: number, metrics: { step: number; baseCenter: number }) => {
      cancelAnimationFrame(wrapRafId);
      grid.classList.add('is-auto-scrolling', 'is-wrapping');
      grid.scrollLeft = newLeft;
      lastNearestSlot = NaN;
      applyCardDepth(newLeft, metrics, true);
      void grid.offsetWidth;
      wrapRafId = requestAnimationFrame(() => {
        grid.classList.remove('is-wrapping');
      });
    };

    const recenterToStart = () => {
      if (!mobileMq.matches) return;
      const metrics = measure();
      if (metrics.step <= 0 || metrics.baseCenter <= 0) return;
      jumpSilently(metrics.baseCenter, metrics);
    };

    const wrapIfNeeded = (known?: { step: number; loopWidth: number; baseCenter: number }) => {
      const metrics = known ?? measure();
      const { step, loopWidth, baseCenter } = metrics;
      if (step <= 0 || loopWidth <= 0) return false;

      if (grid.scrollLeft >= baseCenter + loopWidth - 0.5) {
        jumpSilently(grid.scrollLeft - loopWidth, metrics);
        return true;
      }
      if (grid.scrollLeft <= baseCenter - loopWidth + 0.5) {
        jumpSilently(grid.scrollLeft + loopWidth, metrics);
        return true;
      }
      return false;
    };

    const animateTo = (
      targetLeft: number,
      duration: number,
      metrics: { step: number; loopWidth: number; baseCenter: number },
      onDone?: () => void,
    ) => {
      cancelAnimationFrame(rafId);
      isAnimating = true;
      grid.classList.add('is-auto-scrolling');

      const startLeft = grid.scrollLeft;
      const distance = targetLeft - startLeft;
      const startTime = performance.now();

      const tick = (now: number) => {
        if (destroyed) return;
        const progress = Math.min(1, (now - startTime) / duration);
        const nextLeft = startLeft + distance * easeInOutSine(progress);
        grid.scrollLeft = nextLeft;
        // Frame-locked scale/opacity/elevation with zero CSS transition and no mid-slide React re-render
        applyCardDepth(nextLeft, metrics, false);

        if (progress < 1) {
          rafId = requestAnimationFrame(tick);
        } else {
          isAnimating = false;
          if (!wrapIfNeeded(metrics)) {
            const finalSlot = Math.round((grid.scrollLeft - metrics.baseCenter) / metrics.step);
            const idx = ((finalSlot % TOTAL_CARDS) + TOTAL_CARDS) % TOTAL_CARDS;
            setActiveIndex(prev => (prev === idx ? prev : idx));
          }
          onDone?.();
        }
      };

      rafId = requestAnimationFrame(tick);
    };

    const scheduleNext = (delay = AUTO_SCROLL_INTERVAL_MS) => {
      window.clearTimeout(timerId);
      if (destroyed || !mobileMq.matches || motionMq.matches || paused) return;

      timerId = window.setTimeout(() => {
        if (destroyed || !mobileMq.matches || motionMq.matches || paused || isAnimating) {
          scheduleNext();
          return;
        }
        grid.classList.add('is-auto-scrolling');
        const metrics = measure();
        if (metrics.step <= 0 || metrics.loopWidth <= 0) {
          scheduleNext();
          return;
        }

        wrapIfNeeded(metrics);

        const currentSlot = Math.round((grid.scrollLeft - metrics.baseCenter) / metrics.step);
        const targetLeft = metrics.baseCenter + (currentSlot + 1) * metrics.step;

        animateTo(targetLeft, SLIDE_DURATION_MS, metrics, () => {
          scheduleNext(AUTO_SCROLL_INTERVAL_MS);
        });
      }, delay);
    };

    const onScroll = () => {
      if (!mobileMq.matches || isAnimating || grid.classList.contains('is-wrapping')) return;
      syncCenteredCard();

      // Defer auto-scroll until user swipe/momentum settles
      window.clearTimeout(timerId);
      window.clearTimeout(scrollEndTimer);
      scrollEndTimer = window.setTimeout(() => {
        const metrics = measure();
        if (!wrapIfNeeded(metrics)) {
          syncCenteredCard(metrics, true);
        }
        scheduleNext(AUTO_SCROLL_INTERVAL_MS);
      }, 160);
    };

    const onPointerEnter = () => {
      paused = true;
      window.clearTimeout(timerId);
    };

    const onPointerDown = () => {
      paused = true;
      isAnimating = false;
      cancelAnimationFrame(rafId);
      cancelAnimationFrame(wrapRafId);
      grid.classList.remove('is-auto-scrolling', 'is-wrapping');
      window.clearTimeout(timerId);
      window.clearTimeout(scrollEndTimer);
    };

    const onPointerEnd = () => {
      paused = false;
      scheduleNext(AUTO_SCROLL_INTERVAL_MS);
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        window.clearTimeout(timerId);
      } else {
        scheduleNext(AUTO_SCROLL_INTERVAL_MS);
      }
    };

    const onMediaChange = () => {
      cancelAnimationFrame(rafId);
      cancelAnimationFrame(wrapRafId);
      window.clearTimeout(timerId);
      window.clearTimeout(scrollEndTimer);
      isAnimating = false;
      grid.classList.remove('is-auto-scrolling', 'is-wrapping');
      if (mobileMq.matches) {
        recenterToStart();
        if (!motionMq.matches) scheduleNext(AUTO_SCROLL_INTERVAL_MS);
      } else {
        clearCardStyles();
      }
    };

    const ro = new ResizeObserver(() => {
      if (mobileMq.matches && !isAnimating) {
        const metrics = measure();
        if (!wrapIfNeeded(metrics)) {
          syncCenteredCard(metrics, true);
        }
      }
    });
    ro.observe(grid);

    grid.addEventListener('scroll', onScroll, { passive: true });
    grid.addEventListener('pointerdown', onPointerDown, { passive: true });
    grid.addEventListener('pointerup', onPointerEnd, { passive: true });
    grid.addEventListener('pointercancel', onPointerEnd, { passive: true });
    grid.addEventListener('touchstart', onPointerDown, { passive: true });
    grid.addEventListener('touchend', onPointerEnd, { passive: true });
    grid.addEventListener('mouseenter', onPointerEnter);
    grid.addEventListener('mouseleave', onPointerEnd);
    grid.addEventListener('focusin', onPointerEnter);
    grid.addEventListener('focusout', onPointerEnd);
    document.addEventListener('visibilitychange', onVisibilityChange);
    mobileMq.addEventListener('change', onMediaChange);
    motionMq.addEventListener('change', onMediaChange);

    if (mobileMq.matches) {
      recenterToStart();
      if (!motionMq.matches) {
        scheduleNext(AUTO_SCROLL_INTERVAL_MS);
      }
    }

    return () => {
      destroyed = true;
      ro.disconnect();
      cancelAnimationFrame(rafId);
      cancelAnimationFrame(wrapRafId);
      window.clearTimeout(timerId);
      window.clearTimeout(scrollEndTimer);
      grid.removeEventListener('scroll', onScroll);
      grid.removeEventListener('pointerdown', onPointerDown);
      grid.removeEventListener('pointerup', onPointerEnd);
      grid.removeEventListener('pointercancel', onPointerEnd);
      grid.removeEventListener('touchstart', onPointerDown);
      grid.removeEventListener('touchend', onPointerEnd);
      grid.removeEventListener('mouseenter', onPointerEnter);
      grid.removeEventListener('mouseleave', onPointerEnd);
      grid.removeEventListener('focusin', onPointerEnter);
      grid.removeEventListener('focusout', onPointerEnd);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      mobileMq.removeEventListener('change', onMediaChange);
      motionMq.removeEventListener('change', onMediaChange);
    };
  }, []);

  const jumpToCard = (index: number) => {
    const grid = gridRef.current;
    if (!grid) return;
    const target = grid.querySelector<HTMLElement>(`[data-set="main"][data-card-index="${index}"]`);
    if (!target) return;
    const targetLeft = target.offsetLeft + target.offsetWidth / 2 - grid.clientWidth / 2;
    grid.scrollTo({ left: targetLeft, behavior: 'smooth' });
    setActiveIndex(index);
  };

  const renderCard = (card: JourneyCardData, index: number, setName: 'prev' | 'main' | 'next') => {
    const isClone = setName !== 'main';
    return (
      <article
        key={`${setName}-${card.id}`}
        id={isClone || card.id === 'meditation' || card.id === 'healing' ? undefined : card.id}
        data-set={setName}
        data-card-index={index}
        aria-hidden={isClone ? 'true' : undefined}
        className={`journey-card${isClone ? ' is-clone' : ''}${setName === 'main' && index === 0 ? ' is-centered' : ''}`}
      >
        <div className="journey-media">
          <Image
            src={card.image}
            alt={isClone ? '' : card.imageAlt}
            fill
            sizes="(max-width: 900px) 100vw, 380px"
            className="journey-media-img"
          />
        </div>

        <div className="journey-emblem">
          <CardEmblem type={card.emblem} />
        </div>

        <div className="journey-card-body">
          <h3 className="journey-card-title">{card.title}</h3>
          <p className="journey-card-desc">{card.description}</p>

          <ul className="journey-pills" aria-label={isClone ? undefined : `${card.title} offerings`}>
            {card.options.map(option => {
              const Icon = option.icon;
              return (
                <li
                  key={option.label}
                  className={`journey-pill${option.muted ? ' is-muted' : ''}`}
                >
                  <Icon size={13} strokeWidth={1.8} aria-hidden="true" />
                  <span>{option.label}</span>
                </li>
              );
            })}
          </ul>

          <a
            href={card.ctaHref}
            className="journey-cta"
            tabIndex={isClone ? -1 : undefined}
          >
            <span>{card.ctaLabel}</span>
            <ArrowRight size={15} strokeWidth={1.9} aria-hidden="true" />
          </a>
        </div>
      </article>
    );
  };

  return (
    <section
      id="journey"
      className="journey-section"
      aria-labelledby="journey-heading"
    >
      {/* Top-of-section anchor hooks so #meditation and #healing keep the Journey heading visible */}
      <span id="meditation" className="journey-anchor" aria-hidden="true" />
      <span id="healing" className="journey-anchor" aria-hidden="true" />
      <div className="journey-aura" aria-hidden="true">
        <span className="journey-smoke is-mist-a" />
        <span className="journey-smoke is-mist-b" />
        <span className="journey-smoke is-mist-c" />
        <span className="journey-smoke is-mist-d" />
        <span className="journey-smoke is-mist-e" />
      </div>
      <AmbientLotusBackdrop side="left" />
      <AmbientLotusBackdrop side="right" />

      <div className="journey-inner">
        <header className="journey-header">
          <div className="journey-ornament" aria-hidden="true">
            <span className="journey-ornament-line" />
            <LotusHeaderMark />
            <span className="journey-ornament-line" />
          </div>
          <h2 id="journey-heading" className="journey-title">
            Begin Your Spiritual
            <br />
            Journey
          </h2>
          <p className="journey-subtitle">
            Choose your path for inner awakening, healing, and life guidance
            with the grace of timeless wisdom.
          </p>
        </header>

        <div ref={gridRef} className="journey-grid">
          {JOURNEY_CARDS.map((card, index) => renderCard(card, index, 'prev'))}
          {JOURNEY_CARDS.map((card, index) => renderCard(card, index, 'main'))}
          {JOURNEY_CARDS.map((card, index) => renderCard(card, index, 'next'))}
        </div>

        <div className="journey-dots" aria-label="Choose journey card">
          {JOURNEY_CARDS.map((card, index) => (
            <button
              key={card.id}
              type="button"
              className={`journey-dot${activeIndex === index ? ' is-active' : ''}`}
              aria-label={`View ${card.title}`}
              aria-pressed={activeIndex === index}
              onClick={() => jumpToCard(index)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
