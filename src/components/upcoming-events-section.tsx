'use client';

import Image from 'next/image';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
} from 'react';
import {
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  HeartPulse,
  Info,
  Laptop,
  MapPin,
  Users,
  X,
} from 'lucide-react';
import { INITIAL_EVENTS } from '@/lib/events-seed';
import {
  formatEventDates,
  type EventFilterCategory,
  type EventRecord,
} from '@/lib/events-types';
import '@/styles/upcoming-events.css';

const FILTER_OPTIONS: Array<{
  id: EventFilterCategory;
  label: string;
  icon: 'calendar' | 'lotus' | 'heart' | 'trishul';
}> = [
  { id: 'all', label: 'All Events', icon: 'calendar' },
  { id: 'meditation', label: 'Chakra Meditation', icon: 'lotus' },
  { id: 'healing', label: 'Healing', icon: 'heart' },
  { id: 'divine', label: 'Divine Sessions', icon: 'trishul' },
];

function UpcomingLotusMark({ size = 'header' }: { size?: 'header' | 'filter' }) {
  const w = size === 'header' ? 46 : 20;
  const h = size === 'header' ? 28 : 13;
  return (
    <svg viewBox="0 0 48 28" width={w} height={h} fill="none" aria-hidden="true">
      <path
        d="M24 3 C20.4 9.2, 20 16.4, 24 22.8 C28 16.4, 27.6 9.2, 24 3 Z"
        stroke="currentColor"
        strokeWidth={size === 'header' ? '1.6' : '2.1'}
        strokeLinejoin="round"
      />
      <path
        d="M22.2 22.4 C16.2 19.4, 13.4 13.8, 13.4 7.8 C17.4 10.6, 20.6 15.6, 22.2 22.4 Z"
        stroke="currentColor"
        strokeWidth={size === 'header' ? '1.5' : '2'}
        strokeLinejoin="round"
      />
      <path
        d="M25.8 22.4 C31.8 19.4, 34.6 13.8, 34.6 7.8 C30.6 10.6, 27.4 15.6, 25.8 22.4 Z"
        stroke="currentColor"
        strokeWidth={size === 'header' ? '1.5' : '2'}
        strokeLinejoin="round"
      />
      <path
        d="M20.6 23.2 C13.2 22.6, 7.6 19, 4.8 13.6 C10.6 14.4, 16 17.6, 20.6 23.2 Z"
        stroke="currentColor"
        strokeWidth={size === 'header' ? '1.4' : '1.9'}
        strokeLinejoin="round"
      />
      <path
        d="M27.4 23.2 C34.8 22.6, 40.4 19, 43.2 13.6 C37.4 14.4, 32 17.6, 27.4 23.2 Z"
        stroke="currentColor"
        strokeWidth={size === 'header' ? '1.4' : '1.9'}
        strokeLinejoin="round"
      />
    </svg>
  );
}

function TrishulIcon() {
  return (
    <svg viewBox="0 0 22 22" width="16" height="16" fill="none" aria-hidden="true">
      <path d="M11 2.2V19.8" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" />
      <path d="M11 2.2L9.3 5.2H12.7L11 2.2Z" fill="currentColor" />
      <path
        d="M5.4 5.4C4.9 8.6 6.4 11.4 11 12C15.6 11.4 17.1 8.6 16.6 5.4"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M8.5 15.6H13.5" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" />
    </svg>
  );
}

function FilterIcon({ type }: { type: 'calendar' | 'lotus' | 'heart' | 'trishul' }) {
  if (type === 'calendar') return <Calendar size={16} strokeWidth={1.85} aria-hidden="true" />;
  if (type === 'lotus') return <UpcomingLotusMark size="filter" />;
  if (type === 'heart') return <HeartPulse size={16} strokeWidth={1.85} aria-hidden="true" />;
  return <TrishulIcon />;
}

function CornerWatermark({ position }: { position: 'tl' | 'tr' | 'bl' | 'br' }) {
  return (
    <svg
      className={`events-watermark is-${position}`}
      viewBox="0 0 280 280"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M28 242 C38 158, 96 82, 186 24 C172 114, 128 196, 28 242 Z"
        fill="rgba(255, 255, 255, 0.28)"
        stroke="rgba(181, 136, 53, 0.16)"
        strokeWidth="1.2"
      />
      <path
        d="M18 250 C78 186, 160 138, 254 116 C200 184, 124 234, 18 250 Z"
        fill="rgba(255, 255, 255, 0.22)"
        stroke="rgba(181, 136, 53, 0.14)"
        strokeWidth="1.1"
      />
      <path
        d="M16 232 C4 148, 34 68, 96 10 C110 86, 86 168, 16 232 Z"
        fill="rgba(255, 255, 255, 0.18)"
        stroke="rgba(181, 136, 53, 0.13)"
        strokeWidth="1.1"
      />
    </svg>
  );
}

interface BookingSuccessState {
  refCode: string;
  eventTitle: string;
  mode: string;
  seats: number;
  remainingSeats: number | null;
}

export default function UpcomingEventsSection() {
  const [events, setEvents] = useState<EventRecord[]>(INITIAL_EVENTS);
  const [activeCategory, setActiveCategory] = useState<EventFilterCategory>('all');
  const [slideIndex, setSlideIndex] = useState(0);
  const [visibleCount, setVisibleCount] = useState(3);
  const [showAllGrid, setShowAllGrid] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<EventRecord | null>(null);

  // Built-in booking modal state
  const [bookingEvent, setBookingEvent] = useState<EventRecord | null>(null);
  const [bookingForm, setBookingForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    mode: '',
    seats: 1,
    notes: '',
  });
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [bookingSuccess, setBookingSuccess] = useState<BookingSuccessState | null>(null);

  const mobileTrackRef = useRef<HTMLDivElement>(null);

  const loadEvents = async () => {
    try {
      const res = await fetch('/api/events', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as { events?: EventRecord[] };
      if (Array.isArray(data.events)) {
        setEvents(data.events);
      }
    } catch {
      // Keep seeded events visible if API request fails transiently
    }
  };

  useEffect(() => {
    let cancelled = false;
    fetch('/api/events', { cache: 'no-store' })
      .then(res => (res.ok ? res.json() : null))
      .then((data: { events?: EventRecord[] } | null) => {
        if (!cancelled && data && Array.isArray(data.events)) {
          setEvents(data.events);
        }
      })
      .catch(() => {
        // Keep seeded events visible if API request fails transiently
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredEvents = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const upcoming = events.filter(event => event.status === 'published' && (!event.startDate || event.startDate > today));
    return activeCategory === 'all'
      ? upcoming
      : upcoming.filter(event => event.category === activeCategory);
  }, [events, activeCategory]);

  const maxSlide = Math.max(0, filteredEvents.length - visibleCount);
  const safeSlideIndex = Math.min(slideIndex, maxSlide);
  const totalSteps = maxSlide + 1;
  const progressPct = totalSteps > 1 ? ((safeSlideIndex + 1) / totalSteps) * 100 : 100;

  useEffect(() => {
    const tabletMq = window.matchMedia('(max-width: 1080px)');
    const mobileMq = window.matchMedia('(max-width: 767px)');

    const syncVisible = () => {
      if (mobileMq.matches) {
        setVisibleCount(1);
      } else if (tabletMq.matches) {
        setVisibleCount(2);
      } else {
        setVisibleCount(3);
      }
    };

    syncVisible();
    tabletMq.addEventListener('change', syncVisible);
    mobileMq.addEventListener('change', syncVisible);
    return () => {
      tabletMq.removeEventListener('change', syncVisible);
      mobileMq.removeEventListener('change', syncVisible);
    };
  }, []);

  useEffect(() => {
    if (!selectedEvent && !bookingEvent) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setBookingEvent(null);
        setSelectedEvent(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedEvent, bookingEvent]);

  const handleCategoryChange = (category: EventFilterCategory) => {
    setActiveCategory(category);
    setSlideIndex(0);
    setShowAllGrid(false);
    if (mobileTrackRef.current) {
      mobileTrackRef.current.scrollTo({ left: 0, behavior: 'smooth' });
    }
  };

  const scrollMobileTo = (index: number) => {
    const track = mobileTrackRef.current;
    if (!track || !window.matchMedia('(max-width: 767px)').matches) return;
    const cards = track.querySelectorAll<HTMLElement>('.event-card');
    const target = cards[index];
    if (!target) return;
    const left = target.offsetLeft - (track.clientWidth - target.offsetWidth) / 2;
    track.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
  };

  const handlePrev = () => {
    const next = Math.max(0, safeSlideIndex - 1);
    setSlideIndex(next);
    scrollMobileTo(next);
  };

  const handleNext = () => {
    const next = Math.min(maxSlide, safeSlideIndex + 1);
    setSlideIndex(next);
    scrollMobileTo(next);
  };

  const handleMobileScroll = () => {
    const track = mobileTrackRef.current;
    if (!track || showAllGrid || !window.matchMedia('(max-width: 767px)').matches) return;
    const cards = track.querySelectorAll<HTMLElement>('.event-card');
    if (cards.length <= 1) return;
    const viewportCenter = track.scrollLeft + track.clientWidth / 2;
    let closestIdx = 0;
    let closestDist = Infinity;
    cards.forEach((card, idx) => {
      const cardCenter = card.offsetLeft + card.offsetWidth / 2;
      const dist = Math.abs(cardCenter - viewportCenter);
      if (dist < closestDist) {
        closestDist = dist;
        closestIdx = idx;
      }
    });
    setSlideIndex(prev => (prev === closestIdx ? prev : closestIdx));
  };

  const getExternalBookingUrl = (event: EventRecord): string | null => {
    const raw = event.registerUrl?.trim();
    if (!raw) return null;
    try {
      const candidate = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
      const parsed = new URL(candidate);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.toString();
      }
    } catch {
      return null;
    }
    return null;
  };

  const openBooking = (event: EventRecord) => {
    const redirectUrl = getExternalBookingUrl(event);
    if (!redirectUrl) return;
    window.open(redirectUrl, '_blank', 'noopener,noreferrer');
  };

  const handleBookingSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!bookingEvent) return;
    setBookingError('');
    setBookingSubmitting(true);

    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: bookingEvent.id,
          fullName: bookingForm.fullName,
          phone: bookingForm.phone,
          email: bookingForm.email,
          mode: bookingForm.mode,
          seats: bookingForm.seats,
          notes: bookingForm.notes,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        booking?: { refCode: string; eventTitle: string; mode: string; seats: number };
        remainingSeats?: number | null;
      };

      if (!res.ok || !data.booking) {
        setBookingError(data.error || 'Could not submit your booking. Please try again.');
        return;
      }

      setBookingSuccess({
        refCode: data.booking.refCode,
        eventTitle: data.booking.eventTitle,
        mode: data.booking.mode,
        seats: data.booking.seats,
        remainingSeats: data.remainingSeats ?? null,
      });
      void loadEvents();
    } catch {
      setBookingError('Network error while submitting your booking. Please try again.');
    } finally {
      setBookingSubmitting(false);
    }
  };

  const getSeatsLeft = (ev: EventRecord): number | null => {
    if (!ev.capacity || ev.capacity <= 0) return null;
    return Math.max(0, ev.capacity - (ev.bookedSeats ?? 0));
  };

  const isStaticCentered = !showAllGrid && filteredEvents.length <= visibleCount;
  const isSingleCard = filteredEvents.length === 1;

  const trackStyle = {
    '--events-visible': visibleCount,
    '--events-slide': safeSlideIndex,
  } as CSSProperties;

  const rangeStart = safeSlideIndex + 1;
  const rangeEnd = Math.min(filteredEvents.length, safeSlideIndex + visibleCount);

  return (
    <section
      id="events"
      className="events-section"
      aria-labelledby="events-heading"
    >
      <CornerWatermark position="tl" />
      <CornerWatermark position="tr" />
      <CornerWatermark position="bl" />
      <CornerWatermark position="br" />

      <div className="events-hills" aria-hidden="true">
        <svg viewBox="0 0 1440 160" preserveAspectRatio="none" fill="none">
          <path
            d="M0 112 C120 76, 224 98, 354 68 C478 40, 588 86, 738 64 C884 42, 1004 92, 1148 60 C1274 34, 1368 62, 1440 48 L1440 160 L0 160 Z"
            fill="url(#eventsHillFar)"
          />
          <path
            d="M0 128 C148 102, 268 124, 416 96 C572 68, 704 114, 868 92 C1028 70, 1172 114, 1312 86 C1372 74, 1412 82, 1440 78 L1440 160 L0 160 Z"
            fill="url(#eventsHillNear)"
          />
          <defs>
            <linearGradient id="eventsHillFar" x1="720" y1="36" x2="720" y2="160" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="rgba(210, 184, 148, 0.28)" />
              <stop offset="100%" stopColor="rgba(235, 218, 194, 0.1)" />
            </linearGradient>
            <linearGradient id="eventsHillNear" x1="720" y1="74" x2="720" y2="160" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="rgba(186, 152, 112, 0.26)" />
              <stop offset="100%" stopColor="rgba(222, 198, 168, 0.14)" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      <div className="events-inner">
        <header className="events-header">
          <div className="events-ornament-wrap">
            <div className="events-lotus-mark" aria-hidden="true">
              <UpcomingLotusMark size="header" />
            </div>
            <p className="events-eyebrow">
              <span className="events-eyebrow-line" aria-hidden="true" />
              <span>What&rsquo;s Coming</span>
              <span className="events-eyebrow-line" aria-hidden="true" />
            </p>
          </div>

          <h2 id="events-heading" className="events-title">
            Upcoming Events
          </h2>

          <div className="events-subtitle-row">
            <p className="events-subtitle">
              Discover upcoming meditation courses and spiritual wellbeing sessions.
            </p>
            <button
              type="button"
              className="events-view-all"
              onClick={() => {
                if (activeCategory !== 'all') {
                  setActiveCategory('all');
                  setShowAllGrid(true);
                  setSlideIndex(0);
                } else {
                  setShowAllGrid(prev => !prev);
                  setSlideIndex(0);
                }
              }}
            >
              <span>{showAllGrid ? 'Carousel View' : `View All Events (${events.length})`}</span>
              <ArrowRight size={15} strokeWidth={1.85} aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Category Filter Tabs */}
        <div
          className="events-filters"
          role="tablist"
          aria-label="Filter upcoming events by category"
        >
          {FILTER_OPTIONS.map(option => {
            const isActive = activeCategory === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`events-filter-pill${isActive ? ' is-active' : ''}`}
                onClick={() => handleCategoryChange(option.id)}
              >
                <FilterIcon type={option.icon} />
                <span>{option.label}</span>
              </button>
            );
          })}
        </div>

        {/* Empty filter state */}
        {filteredEvents.length === 0 ? (
          <div className="events-empty">
            <p>No upcoming events in this category right now.</p>
            <button
              type="button"
              className="events-filter-pill is-active"
              onClick={() => handleCategoryChange('all')}
            >
              Show All Events
            </button>
          </div>
        ) : (
          <div className={`events-carousel-shell${showAllGrid ? ' is-grid-view' : ''}`}>
            {!showAllGrid && maxSlide > 0 && (
              <button
                type="button"
                className="events-arrow is-prev"
                aria-label="Previous events"
                disabled={safeSlideIndex === 0}
                onClick={handlePrev}
              >
                <ChevronLeft size={20} strokeWidth={2} aria-hidden="true" />
              </button>
            )}

            <div
              ref={mobileTrackRef}
              className="events-viewport"
              onScroll={handleMobileScroll}
            >
              <div
                className={`events-track${isStaticCentered ? ' is-centered' : ''}${isSingleCard ? ' is-single-card' : ''}${showAllGrid ? ' is-grid' : ''}`}
                style={trackStyle}
              >
                {filteredEvents.map(event => {
                  const dates = formatEventDates(event.startDate, event.endDate);
                  const seatsLeft = getSeatsLeft(event);
                  const isFull = seatsLeft === 0;

                  return (
                    <article key={event.id} className="event-card">
                      <div className="event-media">
                        <Image
                          src={event.image}
                          alt={event.title}
                          fill
                          sizes="(max-width: 767px) 84vw, (max-width: 1080px) 46vw, 372px"
                          className="event-media-img"
                        />
                        <span className="event-media-vignette" aria-hidden="true" />

                        <div
                          className="event-date-badge"
                          aria-label={`${dates.dateRange} ${dates.monthYear}`}
                        >
                          <Calendar size={16} strokeWidth={1.85} className="event-date-icon" aria-hidden="true" />
                          <div className="event-date-text">
                            <strong>{dates.dateRange}</strong>
                            {dates.monthYear && <span>{dates.monthYear}</span>}
                          </div>
                        </div>

                        {isFull && <span className="event-full-tag">Waitlist</span>}
                      </div>

                      <div className="event-body">
                        <h3 className="event-card-title">{event.title}</h3>
                        <p className="event-card-desc">{event.description}</p>

                        <div className="event-meta-divider" aria-hidden="true" />

                        {event.modes.length > 0 && event.ctaLayout === 'dual' && (
                          <div className="event-modes" aria-label="Event format">
                            {event.modes.map((mode, idx) => (
                              <div key={`${mode.label}-${idx}`} className="event-mode-wrap">
                                {idx > 0 && <span className="event-mode-sep" aria-hidden="true" />}
                                <span className="event-mode">
                                  {mode.icon === 'online' ? (
                                    <Laptop size={15} strokeWidth={1.8} aria-hidden="true" />
                                  ) : (
                                    <MapPin size={15} strokeWidth={1.8} aria-hidden="true" />
                                  )}
                                  <span>{mode.label}</span>
                                </span>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className={`event-actions${event.ctaLayout === 'single' ? ' is-single' : ''}`}>
                          {event.ctaLayout === 'dual' ? (
                            (() => {
                              const redirectUrl = getExternalBookingUrl(event);
                              return (
                                <>
                                  <button
                                    type="button"
                                    className="event-btn is-primary"
                                    disabled={!redirectUrl}
                                    title={redirectUrl ? 'Opens external booking website' : 'Booking link not available yet'}
                                    onClick={() => openBooking(event)}
                                  >
                                    <span>{isFull ? 'Waitlist' : 'Register Now'}</span>
                                    {redirectUrl ? (
                                      <ExternalLink size={13} strokeWidth={2} aria-hidden="true" />
                                    ) : (
                                      <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    className="event-btn is-secondary"
                                    onClick={() => setSelectedEvent(event)}
                                  >
                                    <span>View Details</span>
                                  </button>
                                </>
                              );
                            })()
                          ) : (
                            <button
                              type="button"
                              className="event-btn is-secondary is-full"
                              onClick={() => setSelectedEvent(event)}
                            >
                              <span>View Details</span>
                              <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>

            {!showAllGrid && maxSlide > 0 && (
              <button
                type="button"
                className="events-arrow is-next"
                aria-label="Next events"
                disabled={safeSlideIndex >= maxSlide}
                onClick={handleNext}
              >
                <ChevronRight size={20} strokeWidth={2} aria-hidden="true" />
              </button>
            )}
          </div>
        )}

        {/* Smart Compact Pagination Bar */}
        {!showAllGrid && maxSlide > 0 && (
          <div className="events-pagination" aria-label="Event carousel navigation">
            <button
              type="button"
              className="events-page-btn"
              aria-label="Previous event"
              disabled={safeSlideIndex === 0}
              onClick={handlePrev}
            >
              <ChevronLeft size={15} strokeWidth={2.2} aria-hidden="true" />
            </button>

            <div className="events-progress-wrap">
              <div className="events-progress-track" aria-hidden="true">
                <span
                  className="events-progress-fill"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <span className="events-page-label">
                {visibleCount > 1
                  ? `${rangeStart}–${rangeEnd} of ${filteredEvents.length}`
                  : `${safeSlideIndex + 1} / ${filteredEvents.length}`}
              </span>
            </div>

            <button
              type="button"
              className="events-page-btn"
              aria-label="Next event"
              disabled={safeSlideIndex >= maxSlide}
              onClick={handleNext}
            >
              <ChevronRight size={15} strokeWidth={2.2} aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Bottom Disclaimer Banner */}
        <aside className="events-disclaimer" aria-label="Wellbeing disclaimer">
          <Info size={17} strokeWidth={1.85} className="events-disclaimer-icon" aria-hidden="true" />
          <p>
            Spiritual wellbeing practices are complementary and do not replace medical care.
            They are not proven treatments for diabetes, varicose veins or ageing.
          </p>
        </aside>
      </div>

      {/* Event Details Modal */}
      {selectedEvent && (() => {
        const dates = formatEventDates(selectedEvent.startDate, selectedEvent.endDate);
        const seatsLeft = getSeatsLeft(selectedEvent);
        return (
          <div
            className="event-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="event-modal-title"
            onClick={() => setSelectedEvent(null)}
          >
            <div className="event-modal" onClick={e => e.stopPropagation()}>
              <button
                type="button"
                className="event-modal-close"
                aria-label="Close event details"
                onClick={() => setSelectedEvent(null)}
              >
                <X size={18} />
              </button>

              <div className="event-modal-media">
                <Image
                  src={selectedEvent.image}
                  alt={selectedEvent.title}
                  fill
                  sizes="(max-width: 640px) 94vw, 540px"
                  className="event-modal-img"
                />
                <div className="event-date-badge is-modal">
                  <Calendar size={16} strokeWidth={1.85} className="event-date-icon" aria-hidden="true" />
                  <div className="event-date-text">
                    <strong>{dates.dateRange}</strong>
                    {dates.monthYear && <span>{dates.monthYear}</span>}
                  </div>
                </div>
              </div>

              <div className="event-modal-body">
                <p className="event-modal-kicker">{selectedEvent.categoryLabel}</p>
                <h3 id="event-modal-title" className="event-modal-title">
                  {selectedEvent.title}
                </h3>
                <p className="event-modal-desc">{selectedEvent.description}</p>

                <div className="event-modal-modes">
                  {selectedEvent.modes.map((mode, idx) => (
                    <span key={`${mode.label}-${idx}`} className="event-modal-mode-pill">
                      {mode.icon === 'online' ? (
                        <Laptop size={14} strokeWidth={1.8} aria-hidden="true" />
                      ) : (
                        <MapPin size={14} strokeWidth={1.8} aria-hidden="true" />
                      )}
                      <span>{mode.label}</span>
                    </span>
                  ))}
                  {selectedEvent.timeLabel && (
                    <span className="event-modal-mode-pill">
                      <Clock size={14} strokeWidth={1.8} aria-hidden="true" />
                      <span>{selectedEvent.timeLabel}</span>
                    </span>
                  )}
                  {seatsLeft !== null && (
                    <span className={`event-modal-mode-pill${seatsLeft <= 5 ? ' is-warn' : ''}`}>
                      <Users size={14} strokeWidth={1.8} aria-hidden="true" />
                      <span>
                        {seatsLeft === 0 ? 'Full (Waitlist)' : `${seatsLeft} seats left`}
                      </span>
                    </span>
                  )}
                </div>

                {selectedEvent.highlights.length > 0 && (
                  <ul className="event-modal-highlights">
                    {selectedEvent.highlights.map(item => (
                      <li key={item}>
                        <Check size={14} strokeWidth={2.5} aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {selectedEvent.guidanceNote && (
                  <p className="event-modal-note">{selectedEvent.guidanceNote}</p>
                )}

                <div className="event-modal-actions">
                  {(() => {
                    const redirectUrl = getExternalBookingUrl(selectedEvent);
                    return (
                      <button
                        type="button"
                        className="event-btn is-primary"
                        disabled={!redirectUrl}
                        title={redirectUrl ? 'Opens external booking website' : 'Booking link not available yet'}
                        onClick={() => openBooking(selectedEvent)}
                      >
                        <span>{redirectUrl ? 'Book on Website' : 'Booking Unavailable'}</span>
                        {redirectUrl ? (
                          <ExternalLink size={14} strokeWidth={2} aria-hidden="true" />
                        ) : (
                          <ArrowRight size={15} strokeWidth={2} aria-hidden="true" />
                        )}
                      </button>
                    );
                  })()}
                  {selectedEvent.externalUrl && (
                    <a
                      href={selectedEvent.externalUrl}
                      className="event-btn is-secondary"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <span>Info</span>
                      <ExternalLink size={13} strokeWidth={2} aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Built-in Event Booking Modal */}
      {bookingEvent && (() => {
        const dates = formatEventDates(bookingEvent.startDate, bookingEvent.endDate);
        const seatsLeft = getSeatsLeft(bookingEvent);
        return (
          <div
            className="event-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="booking-modal-title"
            onClick={() => setBookingEvent(null)}
          >
            <div className="event-modal is-booking" onClick={e => e.stopPropagation()}>
              <button
                type="button"
                className="event-modal-close"
                aria-label="Close booking form"
                onClick={() => setBookingEvent(null)}
              >
                <X size={18} />
              </button>

              {bookingSuccess ? (
                <div className="booking-success">
                  <div className="booking-success-icon" aria-hidden="true">
                    <CheckCircle2 size={38} strokeWidth={1.8} />
                  </div>
                  <p className="event-modal-kicker">Booking Request Received</p>
                  <h3 id="booking-modal-title" className="event-modal-title">
                    Namaste! Your Seat is Reserved
                  </h3>
                  <p className="booking-success-sub">
                    Our Shiva Science team will contact you shortly to confirm details for{' '}
                    <strong>{bookingSuccess.eventTitle}</strong>.
                  </p>
                  <div className="booking-receipt">
                    <div>
                      <span>Reference</span>
                      <strong>{bookingSuccess.refCode}</strong>
                    </div>
                    <div>
                      <span>Format</span>
                      <strong>{bookingSuccess.mode}</strong>
                    </div>
                    <div>
                      <span>Seats</span>
                      <strong>{bookingSuccess.seats}</strong>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="event-btn is-primary is-full"
                    onClick={() => setBookingEvent(null)}
                  >
                    Done
                  </button>
                </div>
              ) : (
                <div className="event-modal-body">
                  <p className="event-modal-kicker">
                    {dates.dateRange} {dates.monthYear}
                  </p>
                  <h3 id="booking-modal-title" className="event-modal-title">
                    {bookingEvent.title}
                  </h3>
                  <p className="event-modal-desc">
                    Reserve your spot below. Our coordinator will confirm your registration via phone or WhatsApp.
                  </p>

                  {seatsLeft !== null && (
                    <div className="booking-meta-row">
                      <span>{bookingEvent.priceLabel}</span>
                      <span>
                        {seatsLeft === 0 ? 'Currently full — waitlist request' : `${seatsLeft} seats available`}
                      </span>
                    </div>
                  )}

                  <form className="booking-form" onSubmit={handleBookingSubmit}>
                    <label className="booking-field">
                      <span>Full Name *</span>
                      <input
                        type="text"
                        required
                        placeholder="Enter your full name"
                        value={bookingForm.fullName}
                        onChange={e => setBookingForm(f => ({ ...f, fullName: e.target.value }))}
                      />
                    </label>

                    <div className="booking-row">
                      <label className="booking-field">
                        <span>Phone / WhatsApp *</span>
                        <input
                          type="tel"
                          required
                          placeholder="+91 98765 43210"
                          value={bookingForm.phone}
                          onChange={e => setBookingForm(f => ({ ...f, phone: e.target.value }))}
                        />
                      </label>
                      <label className="booking-field">
                        <span>Email (optional)</span>
                        <input
                          type="email"
                          placeholder="you@example.com"
                          value={bookingForm.email}
                          onChange={e => setBookingForm(f => ({ ...f, email: e.target.value }))}
                        />
                      </label>
                    </div>

                    <div className="booking-row">
                      <label className="booking-field">
                        <span>Attendance Mode</span>
                        <select
                          value={bookingForm.mode}
                          onChange={e => setBookingForm(f => ({ ...f, mode: e.target.value }))}
                        >
                          {(bookingEvent.modes.length > 0
                            ? bookingEvent.modes
                            : [{ label: 'Online', icon: 'online' as const }]
                          ).map((m, idx) => (
                            <option key={`${m.label}-${idx}`} value={m.label}>
                              {m.label}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="booking-field">
                        <span>Seats</span>
                        <input
                          type="number"
                          min={1}
                          max={seatsLeft !== null && seatsLeft > 0 ? Math.min(10, seatsLeft) : 10}
                          value={bookingForm.seats}
                          onChange={e =>
                            setBookingForm(f => ({
                              ...f,
                              seats: Math.max(1, Number(e.target.value) || 1),
                            }))
                          }
                        />
                      </label>
                    </div>

                    <label className="booking-field">
                      <span>Notes / Questions (optional)</span>
                      <textarea
                        rows={2}
                        placeholder="Share any health context, city, or accommodation preference..."
                        value={bookingForm.notes}
                        onChange={e => setBookingForm(f => ({ ...f, notes: e.target.value }))}
                      />
                    </label>

                    {bookingError && <p className="booking-error">{bookingError}</p>}

                    <div className="event-modal-actions">
                      <button
                        type="submit"
                        className="event-btn is-primary"
                        disabled={bookingSubmitting}
                      >
                        <span>
                          {bookingSubmitting
                            ? 'Submitting...'
                            : seatsLeft === 0
                              ? 'Request Waitlist'
                              : 'Confirm Booking'}
                        </span>
                        <ArrowRight size={15} strokeWidth={2} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="event-btn is-secondary"
                        onClick={() => setBookingEvent(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          </div>
        );
      })()}
    </section>
  );
}
