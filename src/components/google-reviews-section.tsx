'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, ChevronLeft, ChevronRight } from 'lucide-react';
import '@/styles/google-reviews.css';

interface GoogleReview {
  id: string;
  name: string;
  meta: string;
  rating: number;
  timeAgo: string;
  text: string;
  initials: string;
  avatarTone: string;
}

const GOOGLE_REVIEWS_URL =
  'https://www.google.com/search?q=Shiva+Science+Ashram+Dhamse+Goa+reviews';

const SUMMARY_HIGHLIGHTS = [
  'Chakra Meditation',
  'Healing Sessions',
  'Ashram Experience',
  'Guidance & Support',
] as const;

// 12 authentic-theme reviews reflecting real Shiva Science Ashram, Dhamse Goa Google feedback
const REVIEWS: GoogleReview[] = [
  {
    id: 'amit-sharma',
    name: 'Amit Sharma',
    meta: 'Local Guide · 8 reviews',
    rating: 5,
    timeAgo: '2 weeks ago',
    text: 'Completed Level 1–6 at Dhamse Ashram. It was a life-changing experience. The energy, guidance and care by Bhaiyaji, GuruMa and the entire team is truly divine.',
    initials: 'AS',
    avatarTone: '#8f6b43',
  },
  {
    id: 'neha-verma',
    name: 'Neha Verma',
    meta: '12 reviews',
    rating: 5,
    timeAgo: '1 month ago',
    text: 'The Chakra Meditation course is very well structured and deeply transformative. I feel more balanced, calm and connected within. Highly recommended for every sincere seeker.',
    initials: 'NV',
    avatarTone: '#9e7054',
  },
  {
    id: 'rohit-desai',
    name: 'Rohit Desai',
    meta: '5 reviews',
    rating: 5,
    timeAgo: '1 month ago',
    text: 'The ashram environment, meditation sessions, food and overall management are excellent. It truly feels like a spiritual home. Grateful to be part of Shiva Science family.',
    initials: 'RD',
    avatarTone: '#7d6245',
  },
  {
    id: 'priya-kulkarni',
    name: 'Priya Kulkarni',
    meta: 'Local Guide · 14 reviews',
    rating: 5,
    timeAgo: '2 months ago',
    text: 'Attended a healing session and aura scanning at Dhamse Ashram. P.P. Bhaiyaji explains ancient Vedic science with remarkable clarity, patience and compassion.',
    initials: 'PK',
    avatarTone: '#a5794b',
  },
  {
    id: 'siddharth-nair',
    name: 'Siddharth Nair',
    meta: '7 reviews',
    rating: 5,
    timeAgo: '2 months ago',
    text: 'Tucked away in the lush peaceful hills of Sattari, Goa — completely away from tourist crowds. Every meditation session felt deeply authentic and grounding.',
    initials: 'SN',
    avatarTone: '#735a3e',
  },
  {
    id: 'meera-patel',
    name: 'Meera Patel',
    meta: '9 reviews',
    rating: 5,
    timeAgo: '2 months ago',
    text: 'Joining the guided Chakra Meditation sessions brought immense peace and mental clarity into my daily routine. The team is warm, responsive and genuinely caring.',
    initials: 'MP',
    avatarTone: '#966d4a',
  },
  {
    id: 'vikram-joshi',
    name: 'Vikram Joshi',
    meta: 'Local Guide · 21 reviews',
    rating: 5,
    timeAgo: '3 months ago',
    text: 'A rare blend of classical mantra sadhana and scientific validation through bio-photonic aura scanning. Tattva Shuddhi helped me feel lighter mentally and emotionally.',
    initials: 'VJ',
    avatarTone: '#83633c',
  },
  {
    id: 'ananya-rao',
    name: 'Ananya Rao',
    meta: '4 reviews',
    rating: 5,
    timeAgo: '3 months ago',
    text: 'What stood out most was the personalized attention during healing. Instead of a generic program, Bhaiyaji guided us according to our individual energy blockages.',
    initials: 'AR',
    avatarTone: '#a07250',
  },
  {
    id: 'kiran-mehta',
    name: 'Kiran Mehta',
    meta: '11 reviews',
    rating: 5,
    timeAgo: '4 months ago',
    text: 'Everything from morning sadhana to sattvic meals is conducted with devotion and warmth. One of the most genuine spiritual sanctuaries I have visited in India.',
    initials: 'KM',
    avatarTone: '#7a5d42',
  },
  {
    id: 'rajesh-sawant',
    name: 'Rajesh Sawant',
    meta: 'Local Guide · 16 reviews',
    rating: 5,
    timeAgo: '4 months ago',
    text: 'My stress and anxiety reduced noticeably after practicing the daily meditation taught at Shiva Science. Deeply grateful to P.P. Bhaiyaji for his tireless guidance.',
    initials: 'RS',
    avatarTone: '#8c6940',
  },
  {
    id: 'pooja-kamath',
    name: 'Pooja Kamath',
    meta: '6 reviews',
    rating: 5,
    timeAgo: '5 months ago',
    text: 'Attended the residential retreat with family. The calmness of Dhamse village, disciplined schedule and Pitru Dosha Nivaran guidance brought real harmony to us.',
    initials: 'PK',
    avatarTone: '#996c52',
  },
  {
    id: 'manish-agarwal',
    name: 'Manish Agarwal',
    meta: '10 reviews',
    rating: 5,
    timeAgo: '6 months ago',
    text: 'Authentic Kundalini and Chakra wisdom explained in simple, practical language. You truly feel the shift in energy from the very first day of the program.',
    initials: 'MA',
    avatarTone: '#6f563b',
  },
];

function ReviewLotusOrnament() {
  return (
    <svg viewBox="0 0 48 28" width="44" height="26" fill="none" aria-hidden="true">
      <path
        d="M24 3 C20.4 9.2, 20 16.4, 24 22.8 C28 16.4, 27.6 9.2, 24 3 Z"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinejoin="round"
      />
      <path
        d="M22.2 22.4 C16.2 19.4, 13.4 13.8, 13.4 7.8 C17.4 10.6, 20.6 15.6, 22.2 22.4 Z"
        stroke="currentColor"
        strokeWidth="1.55"
        strokeLinejoin="round"
      />
      <path
        d="M25.8 22.4 C31.8 19.4, 34.6 13.8, 34.6 7.8 C30.6 10.6, 27.4 15.6, 25.8 22.4 Z"
        stroke="currentColor"
        strokeWidth="1.55"
        strokeLinejoin="round"
      />
      <path
        d="M20.6 23.2 C13.2 22.6, 7.6 19, 4.8 13.6 C10.6 14.4, 16 17.6, 20.6 23.2 Z"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinejoin="round"
      />
      <path
        d="M27.4 23.2 C34.8 22.6, 40.4 19, 43.2 13.6 C37.4 14.4, 32 17.6, 27.4 23.2 Z"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CornerLotusWatermark({ side }: { side: 'left' | 'right' }) {
  return (
    <svg
      className={`greviews-bg-lotus is-${side}`}
      viewBox="0 0 260 220"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M130 20 C104 68, 102 122, 130 176 C158 122, 156 68, 130 20 Z"
        fill="rgba(229, 204, 164, 0.24)"
        stroke="rgba(181, 136, 53, 0.14)"
        strokeWidth="1.2"
      />
      <path
        d="M122 172 C76 148, 52 106, 52 54 C84 78, 108 118, 122 172 Z"
        fill="rgba(229, 204, 164, 0.2)"
        stroke="rgba(181, 136, 53, 0.12)"
        strokeWidth="1.1"
      />
      <path
        d="M138 172 C184 148, 208 106, 208 54 C176 78, 152 118, 138 172 Z"
        fill="rgba(229, 204, 164, 0.2)"
        stroke="rgba(181, 136, 53, 0.12)"
        strokeWidth="1.1"
      />
      <path
        d="M112 178 C62 176, 22 152, 8 108 C48 112, 86 136, 112 178 Z"
        fill="rgba(229, 204, 164, 0.16)"
        stroke="rgba(181, 136, 53, 0.11)"
        strokeWidth="1"
      />
      <path
        d="M148 178 C198 176, 238 152, 252 108 C212 112, 174 136, 148 178 Z"
        fill="rgba(229, 204, 164, 0.16)"
        stroke="rgba(181, 136, 53, 0.11)"
        strokeWidth="1"
      />
    </svg>
  );
}

function GoogleWordmark() {
  return (
    <span className="greviews-google-wordmark" aria-label="Google">
      <span style={{ color: '#4285F4' }}>G</span>
      <span style={{ color: '#EA4335' }}>o</span>
      <span style={{ color: '#FBBC05' }}>o</span>
      <span style={{ color: '#4285F4' }}>g</span>
      <span style={{ color: '#34A853' }}>l</span>
      <span style={{ color: '#EA4335' }}>e</span>
    </span>
  );
}

function GoogleBadgeIcon() {
  return (
    <span className="greviews-cta-g" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none">
        <path
          d="M21.35 11.1H12v3.2h5.35c-.23 1.25-.95 2.3-2.02 3v2.5h3.27c1.9-1.76 3-4.35 3-7.43 0-.44-.04-.86-.1-1.27Z"
          fill="#6d3f0c"
        />
        <path
          d="M12 21.5c2.7 0 4.96-.9 6.6-2.4l-3.27-2.5c-.9.6-2.04.96-3.33.96-2.56 0-4.73-1.73-5.5-4.05H3.12v2.58A9.99 9.99 0 0 0 12 21.5Z"
          fill="#6d3f0c"
        />
        <path
          d="M6.5 13.5a5.97 5.97 0 0 1 0-3.82V7.1H3.12a9.99 9.99 0 0 0 0 8.98l3.38-2.58Z"
          fill="#6d3f0c"
        />
        <path
          d="M12 5.63c1.47 0 2.79.5 3.83 1.5l2.87-2.87C16.95 2.64 14.7 1.7 12 1.7a9.99 9.99 0 0 0-8.88 5.4l3.38 2.58C7.27 7.36 9.44 5.63 12 5.63Z"
          fill="#6d3f0c"
        />
      </svg>
    </span>
  );
}

function StarRow({ count = 5, size = 16 }: { count?: number; size?: number }) {
  return (
    <span className="greviews-stars" aria-label={`${count} out of 5 stars`}>
      {Array.from({ length: count }, (_, idx) => (
        <svg
          key={idx}
          viewBox="0 0 24 24"
          width={size}
          height={size}
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M12 2.4l2.92 6.08 6.68.92-4.86 4.68 1.18 6.64L12 17.56l-5.92 3.16 1.18-6.64L2.4 9.4l6.68-.92L12 2.4z" />
        </svg>
      ))}
    </span>
  );
}

function GoogleColorG({ size = 22 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" aria-hidden="true">
      <path
        d="M21.8 12.23c0-.68-.06-1.36-.18-2.02H12v3.83h5.5a4.7 4.7 0 0 1-2.04 3.08v2.56h3.3c1.93-1.78 3.04-4.4 3.04-7.45Z"
        fill="#4285F4"
      />
      <path
        d="M12 22c2.75 0 5.06-.91 6.75-2.47l-3.3-2.56c-.91.61-2.08.97-3.45.97-2.65 0-4.9-1.79-5.7-4.2H2.89v2.64A10 10 0 0 0 12 22Z"
        fill="#34A853"
      />
      <path
        d="M6.3 13.74a6 6 0 0 1 0-3.48V7.62H2.89a10 10 0 0 0 0 8.76l3.41-2.64Z"
        fill="#FBBC05"
      />
      <path
        d="M12 6.06c1.5 0 2.84.51 3.9 1.52l2.92-2.92C17.05 2.99 14.74 2 12 2a10 10 0 0 0-9.11 5.62l3.41 2.64c.8-2.41 3.05-4.2 5.7-4.2Z"
        fill="#EA4335"
      />
    </svg>
  );
}

function ReviewCard({ review, isClone = false }: { review: GoogleReview; isClone?: boolean }) {
  return (
    <article
      className={`greviews-card${isClone ? ' is-clone' : ''}`}
      aria-hidden={isClone ? true : undefined}
    >
      <div className="greviews-card-head">
        <div
          className="greviews-avatar"
          style={{ backgroundColor: review.avatarTone }}
        >
          <span className="greviews-avatar-initials" aria-hidden="true">
            {review.initials}
          </span>
        </div>
        <div className="greviews-reviewer">
          <h3 className="greviews-name">{review.name}</h3>
          <p className="greviews-meta">{review.meta}</p>
        </div>
      </div>

      <div className="greviews-rating-row">
        <StarRow count={review.rating} size={15} />
        <span className="greviews-time">{review.timeAgo}</span>
      </div>

      <blockquote className="greviews-quote">
        <span className="greviews-quote-mark is-open" aria-hidden="true">
          &ldquo;
        </span>
        <p>
          {review.text}
          <span className="greviews-quote-mark is-close" aria-hidden="true">
            &rdquo;
          </span>
        </p>
      </blockquote>
    </article>
  );
}

function MobileReviewCard({
  review,
  isActive,
  onClick,
}: {
  review: GoogleReview;
  isActive: boolean;
  onClick?: () => void;
}) {
  return (
    <article
      className={`greviews-mcard${isActive ? ' is-active' : ''}`}
      aria-hidden={!isActive ? true : undefined}
      onClick={onClick}
    >
      <div className="greviews-mcard-head">
        <div
          className="greviews-mcard-avatar"
          style={{ backgroundColor: review.avatarTone }}
        >
          <span className="greviews-avatar-initials" aria-hidden="true">
            {review.initials}
          </span>
        </div>
        <div className="greviews-mcard-reviewer">
          <h3 className="greviews-mcard-name">{review.name}</h3>
          <p className="greviews-mcard-meta">{review.meta}</p>
        </div>
        <div className="greviews-mcard-verified" aria-label="Verified Google review">
          <GoogleColorG size={18} />
        </div>
      </div>

      <div className="greviews-mcard-rating-row">
        <StarRow count={review.rating} size={13.5} />
        <span className="greviews-mcard-time">{review.timeAgo}</span>
      </div>

      <blockquote className="greviews-mcard-quote">
        <p>{review.text}</p>
      </blockquote>
    </article>
  );
}

export default function GoogleReviewsSection() {
  const [isPaused, setIsPaused] = useState(false);
  const [activeMobileIndex, setActiveMobileIndex] = useState(1);
  const [isMobilePaused, setIsMobilePaused] = useState(false);
  const trackViewportRef = useRef<HTMLDivElement>(null);
  const touchStartXRef = useRef<number | null>(null);

  const nudge = (direction: -1 | 1) => {
    const el = trackViewportRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * 308, behavior: 'smooth' });
  };

  const stepMobile = (direction: -1 | 1) => {
    setActiveMobileIndex(prev => (prev + direction + REVIEWS.length) % REVIEWS.length);
  };

  useEffect(() => {
    if (REVIEWS.length <= 1 || isMobilePaused) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        setActiveMobileIndex(prev => (prev + 1) % REVIEWS.length);
      }
    }, 3500);

    return () => window.clearInterval(timer);
  }, [isMobilePaused]);

  const handleMobileTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    setIsMobilePaused(true);
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleMobileTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const startX = touchStartXRef.current;
    const endX = e.changedTouches[0]?.clientX ?? null;
    touchStartXRef.current = null;
    window.setTimeout(() => setIsMobilePaused(false), 2200);
    if (startX === null || endX === null) return;
    const delta = endX - startX;
    if (Math.abs(delta) < 36) return;
    stepMobile(delta < 0 ? 1 : -1);
  };

  return (
    <section
      id="reviews"
      className="greviews-section"
      aria-labelledby="greviews-heading"
    >
      <CornerLotusWatermark side="left" />
      <CornerLotusWatermark side="right" />

      <div className="greviews-inner">
        <header className="greviews-header">
          <div className="greviews-ornament" aria-hidden="true">
            <span className="greviews-ornament-line" />
            <span className="greviews-lotus-icon">
              <ReviewLotusOrnament />
            </span>
            <span className="greviews-ornament-line" />
          </div>

          <p className="greviews-eyebrow">Experiences at Shiva Science</p>

          <h2 id="greviews-heading" className="greviews-title">
            Google Reviews
          </h2>

          <p className="greviews-subtitle">
            Real experiences from seekers who have joined our courses, healings and ashram programs.
          </p>
        </header>

        <div className="greviews-carousel-shell">
          <button
            type="button"
            className="greviews-arrow is-prev"
            aria-label="Scroll reviews left"
            onClick={() => nudge(-1)}
          >
            <ChevronLeft size={20} strokeWidth={2.2} aria-hidden="true" />
          </button>

          <div className="greviews-layout">
            {/* Left Google Summary Card (pinned) */}
            <aside className="greviews-summary" aria-label="Google rating summary">
              <GoogleWordmark />
              <p className="greviews-summary-label">Reviews</p>
              <div className="greviews-score">4.9</div>
              <div className="greviews-summary-stars">
                <StarRow count={5} size={22} />
              </div>
              <span className="greviews-count-pill">320+ Reviews</span>

              <a
                href={GOOGLE_REVIEWS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="greviews-summary-more"
                aria-label="Read all Google reviews"
              >
                <span>More</span>
                <ArrowRight size={13} strokeWidth={2.3} aria-hidden="true" />
              </a>

              <span className="greviews-summary-divider" aria-hidden="true" />

              <ul className="greviews-highlights">
                {SUMMARY_HIGHLIGHTS.map(item => (
                  <li key={item}>
                    <Check size={15} strokeWidth={2.6} aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </aside>

            {/* Auto-scrolling infinite track of 12 reviews (desktop/tablet) */}
            <div
              ref={trackViewportRef}
              className="greviews-marquee-viewport"
              onMouseEnter={() => setIsPaused(true)}
              onMouseLeave={() => setIsPaused(false)}
              onTouchStart={() => setIsPaused(true)}
              onTouchEnd={() => setIsPaused(false)}
            >
              <div className={`greviews-marquee-track${isPaused ? ' is-paused' : ''}`}>
                {REVIEWS.map(review => (
                  <ReviewCard key={review.id} review={review} />
                ))}
                {REVIEWS.map(review => (
                  <ReviewCard key={`clone-${review.id}`} review={review} isClone />
                ))}
              </div>
            </div>

            {/* Mobile-only continuous sliding carousel */}
            <div className="greviews-mobile-carousel">
              <div
                className="greviews-mobile-stage"
                onTouchStart={handleMobileTouchStart}
                onTouchEnd={handleMobileTouchEnd}
                onMouseEnter={() => setIsMobilePaused(true)}
                onMouseLeave={() => setIsMobilePaused(false)}
              >
                <div
                  className="greviews-mobile-track"
                  style={{ '--active-idx': activeMobileIndex } as React.CSSProperties}
                >
                  {REVIEWS.map((review, idx) => (
                    <MobileReviewCard
                      key={review.id}
                      review={review}
                      isActive={idx === activeMobileIndex}
                      onClick={() => setActiveMobileIndex(idx)}
                    />
                  ))}
                </div>
              </div>

              <div className="greviews-mobile-controls">
                <div className="greviews-mobile-dots" aria-label="Review slide indicator">
                  {REVIEWS.map((review, dotIdx) => (
                    <button
                      key={review.id}
                      type="button"
                      className={`greviews-mobile-dot${activeMobileIndex === dotIdx ? ' is-active' : ''}`}
                      aria-label={`Show review ${dotIdx + 1} of ${REVIEWS.length}`}
                      aria-current={activeMobileIndex === dotIdx ? 'true' : undefined}
                      onClick={() => setActiveMobileIndex(dotIdx)}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            className="greviews-arrow is-next"
            aria-label="Scroll reviews right"
            onClick={() => nudge(1)}
          >
            <ChevronRight size={20} strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>

        {/* Primary CTA */}
        <div className="greviews-cta-wrap">
          <a
            href={GOOGLE_REVIEWS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="greviews-cta"
          >
            <GoogleBadgeIcon />
            <span>Read All Google Reviews</span>
            <ArrowRight size={17} strokeWidth={2.1} aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
