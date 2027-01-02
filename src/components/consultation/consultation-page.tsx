'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  CreditCard,
  FileCheck2,
  FileText,
  Flame,
  HeartHandshake,
  HeartPulse,
  Infinity as InfinityIcon,
  Info,
  KeyRound,
  Lock,
  Mail,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
  Video,
  X,
} from 'lucide-react';
import FooterSection from '@/components/footer-section';
import BookingModal, { type BookingSuccessData } from '@/components/consultation/booking-modal';
import ClientDashboard from '@/components/consultation/client-dashboard';
import HeroYantras from '@/components/consultation/hero-yantras';
import {
  formatConsultationFee,
  type ConsultationCurrency,
  type ConsultationSettings,
  type PublicClientBooking,
} from '@/lib/consultation-types';
import '@/styles/header.css';
import '@/styles/consultation.css';

interface ConsultationPageProps {
  initialSettings: ConsultationSettings;
  suggestedCurrency: ConsultationCurrency;
  detectedCountry: string;
}

const FAQ_ITEMS = [
  {
    q: 'How is the consultation conducted?',
    a: 'Consultations are conducted privately through Google Meet. Appointment details and the meeting link are shared after our team schedules your consultation.',
  },
  {
    q: 'How long does a consultation last?',
    a: 'There is no fixed consultation duration. The session length depends on the concerns being discussed.',
  },
  {
    q: 'Can I select my appointment date and time?',
    a: 'Appointments are scheduled by our team after successful payment.',
  },
  {
    q: 'When will my appointment be scheduled?',
    a: 'Our team will review your booking and notify you once your appointment has been scheduled.',
  },
  {
    q: 'Can I upload supporting documents?',
    a: 'Yes. You can upload multiple relevant PDF, JPG and PNG files while booking your consultation.',
  },
  {
    q: 'When will I receive my consultation report?',
    a: 'Your personalised consultation report will be available within 48 hours after completion of your consultation.',
  },
  {
    q: 'Can I ask questions after consultation?',
    a: 'Yes. You can submit unlimited follow-up questions related to your consultation through your private consultation portal.',
  },
  {
    q: 'Can I reschedule my consultation?',
    a: 'Yes. Submit a rescheduling request through your consultation portal. Our team will review and approve or decline your request.',
  },
  {
    q: 'Is the consultation fee refundable?',
    a: 'Consultation fees are non-refundable, subject to applicable law.',
  },
  {
    q: 'Can international clients book consultations?',
    a: 'Yes. International clients can book consultations using the available international payment option.',
  },
  {
    q: 'How do I access my consultation report?',
    a: 'Access your consultation portal using your Booking ID and verified registered email.',
  },
  {
    q: 'Does spiritual consultation replace medical treatment?',
    a: 'No. Spiritual guidance is complementary and does not replace qualified medical advice, diagnosis or treatment.',
  },
] as const;

const JOURNEY_STEPS = [
  {
    num: '01',
    meta: 'Takes ~3 min',
    title: 'Share Your Details',
    desc: 'Tell us about your concerns, list your questions, and upload any relevant reports or supporting files.',
    icon: FileText,
  },
  {
    num: '02',
    meta: 'Instant Booking ID',
    title: 'Complete Payment',
    desc: 'Complete secure online payment and receive your unique Booking ID immediately in your email.',
    icon: CreditCard,
  },
  {
    num: '03',
    meta: 'Scheduled by team',
    title: 'Get Your Slot',
    desc: 'Our team reviews your submission and sends your confirmed date, time, and private Google Meet link.',
    icon: Calendar,
  },
  {
    num: '04',
    meta: 'Private 1-to-1',
    title: 'Attend Consultation',
    desc: 'Join your confidential Google Meet session and speak through every concern without rushing.',
    icon: Video,
  },
  {
    num: '05',
    meta: 'Within 48 hours',
    title: 'Receive Your Report',
    desc: 'Access your personalised written consultation report with clear guidance in your private portal.',
    icon: FileCheck2,
  },
  {
    num: '06',
    meta: 'Unlimited access',
    title: 'Ongoing Follow-ups',
    desc: 'Return anytime to ask follow-up questions related to your consultation through your portal.',
    icon: MessageCircle,
  },
] as const;

function CategoryIcon({ id }: { id: string }) {
  if (id.includes('health')) return <HeartPulse size={21} strokeWidth={1.7} />;
  if (id.includes('stress')) return <Sparkles size={21} strokeWidth={1.7} />;
  if (id.includes('family')) return <Users size={21} strokeWidth={1.7} />;
  if (id.includes('spiritual')) return <Flame size={21} strokeWidth={1.7} />;
  if (id.includes('pitru')) return <HeartHandshake size={21} strokeWidth={1.7} />;
  return <Compass size={21} strokeWidth={1.7} />;
}

interface GuidanceDetailMeta {
  subtitle: string;
  highlights: readonly [string, string, string];
  preparation: string;
}

const GUIDANCE_DETAIL_MAP: Record<string, GuidanceDetailMeta> = {
  'health-wellbeing': {
    subtitle: 'Holistic energy & vitality',
    highlights: [
      'Spiritual perspective on recurring or prolonged health challenges',
      'Energetic imbalances and supportive daily practices',
      'Complementary sadhana alongside your ongoing medical care',
    ],
    preparation: 'You may upload relevant medical summaries or notes when booking.',
  },
  'stress-emotional': {
    subtitle: 'Inner calm & resilience',
    highlights: [
      'Root spiritual factors behind persistent anxiety or restlessness',
      'Grounding practices to restore emotional steadiness',
      'Personalised guidance for mental clarity and peaceful sleep',
    ],
    preparation: 'Share what triggers your stress or how long you have felt unsettled.',
  },
  'family-relationships': {
    subtitle: 'Harmony & understanding',
    highlights: [
      'Navigating recurring misunderstandings or household disharmony',
      'Spiritual insight into interpersonal dynamics and responsibilities',
      'Constructive steps toward patience, clarity and peace at home',
    ],
    preparation: 'Briefly describe the relationship context and your key questions.',
  },
  'spiritual-growth': {
    subtitle: 'Meditation & sadhana path',
    highlights: [
      'Deepening your meditation, mantra or daily spiritual discipline',
      'Understanding inner experiences and subtle energetic shifts',
      'Structured next steps tailored to your current stage of practice',
    ],
    preparation: 'Mention any current practices, mantras or meditation routines.',
  },
  'pitru-karmic': {
    subtitle: 'Ancestral & karmic clarity',
    highlights: [
      'Traditional spiritual insight into ancestral and karmic patterns',
      'Addressing unexplained recurring obstacles across life areas',
      'Appropriate remedies, prayers and mindful observances',
    ],
    preparation: 'Include family background details or recurring patterns you have noticed.',
  },
  'personal-life': {
    subtitle: 'Direction & life decisions',
    highlights: [
      'Clarity during crossroads, transitions or periods of uncertainty',
      'Aligning personal goals, work and inner purpose',
      'Practical spiritual guidance for steadiness and discernment',
    ],
    preparation: 'List the main decisions or questions you would like to focus on.',
  },
};

const DEFAULT_GUIDANCE_DETAIL: GuidanceDetailMeta = {
  subtitle: 'Personalised spiritual insight',
  highlights: [
    'One-to-one exploration of your specific concerns and questions',
    'Tailored spiritual perspective and practical daily guidance',
    'Follow-up summary report within 48 hours of your session',
  ],
  preparation: 'Add your key questions and any supporting documents while booking.',
};

function getGuidanceDetail(id: string): GuidanceDetailMeta {
  return GUIDANCE_DETAIL_MAP[id] ?? DEFAULT_GUIDANCE_DETAIL;
}

function LotusHeaderMark() {
  return (
    <svg viewBox="0 0 48 28" width="42" height="24" fill="none" aria-hidden="true">
      <path
        d="M24 3 C20.2 9.2, 19.8 16.4, 24 22.8 C28.2 16.4, 27.8 9.2, 24 3 Z"
        stroke="url(#cpLotusGold)"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M22.2 22.4 C16.2 19.4, 13.4 13.8, 13.4 7.8 C17.4 10.6, 20.6 15.6, 22.2 22.4 Z"
        stroke="url(#cpLotusGold)"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M25.8 22.4 C31.8 19.4, 34.6 13.8, 34.6 7.8 C30.6 10.6, 27.4 15.6, 25.8 22.4 Z"
        stroke="url(#cpLotusGold)"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M20.6 23.2 C13.2 22.6, 7.6 19, 4.8 13.6 C10.6 14.4, 16 17.6, 20.6 23.2 Z"
        stroke="url(#cpLotusGold)"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M27.4 23.2 C34.8 22.6, 40.4 19, 43.2 13.6 C37.4 14.4, 32 17.6, 27.4 23.2 Z"
        stroke="url(#cpLotusGold)"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <defs>
        <linearGradient id="cpLotusGold" x1="24" y1="3" x2="24" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#d7b670" />
          <stop offset="100%" stopColor="#a87523" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function LotusLineArt({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 260 150" fill="none" aria-hidden="true">
      <path d="M130 12C108 48 106 90 130 128C154 90 152 48 130 12Z" stroke="currentColor" strokeWidth="1.2" />
      <path d="M122 126C86 108 68 74 70 36C96 56 114 90 122 126Z" stroke="currentColor" strokeWidth="1.1" />
      <path d="M138 126C174 108 192 74 190 36C164 56 146 90 138 126Z" stroke="currentColor" strokeWidth="1.1" />
      <path d="M112 132C68 128 36 106 22 70C58 76 90 98 112 132Z" stroke="currentColor" strokeWidth="1" />
      <path d="M148 132C192 128 224 106 238 70C202 76 170 98 148 132Z" stroke="currentColor" strokeWidth="1" />
      <circle cx="130" cy="76" r="68" stroke="currentColor" strokeWidth="0.6" strokeDasharray="3 5" />
    </svg>
  );
}

export default function ConsultationPage({
  initialSettings,
  suggestedCurrency,
  detectedCountry,
}: ConsultationPageProps) {
  const router = useRouter();
  const [settings] = useState<ConsultationSettings>(initialSettings);
  const [currency, setCurrency] = useState<ConsultationCurrency>(suggestedCurrency);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string | undefined>(undefined);
  const [activeCategoryId, setActiveCategoryId] = useState<string>(
    () => initialSettings.categories[0]?.id ?? ''
  );
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [reviewIdx, setReviewIdx] = useState(0);

  // Tracking / Auth Portal state
  const [trackBookingId, setTrackBookingId] = useState('');
  const [trackEmail, setTrackEmail] = useState('');
  const [otpPhase, setOtpPhase] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [devPreviewOtp, setDevPreviewOtp] = useState<string | null>(null);
  const [trackBusy, setTrackBusy] = useState(false);
  const [trackError, setTrackError] = useState('');
  const [trackMessage, setTrackMessage] = useState('');
  const [recoverOpen, setRecoverOpen] = useState(false);
  const [recoverEmail, setRecoverEmail] = useState('');
  const [recoverMsg, setRecoverMsg] = useState('');

  // Authenticated client dashboard state
  const [clientBooking, setClientBooking] = useState<PublicClientBooking | null>(null);
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    fetch('/api/consultation/portal')
      .then(async res => {
        if (!res.ok) return;
        const data = (await res.json()) as {
          authenticated?: boolean;
          booking?: PublicClientBooking;
          signedUrls?: Record<string, string>;
        };
        if (data.authenticated && data.booking) {
          setClientBooking(data.booking);
          setSignedUrls(data.signedUrls || {});
        }
      })
      .catch(() => {});
  }, []);

  const currentFee = currency === 'INR' ? settings.feeInr : settings.feeUsd;
  const formattedFee = formatConsultationFee(currentFee, currency);
  const authenticReviews = settings.reviews.filter(r => r.permissionConfirmed);
  const activeCatIndex = Math.max(
    0,
    settings.categories.findIndex(cat => cat.id === activeCategoryId)
  );
  const activeCategory = settings.categories[activeCatIndex] ?? settings.categories[0];
  const activeDetail = activeCategory ? getGuidanceDetail(activeCategory.id) : DEFAULT_GUIDANCE_DETAIL;

  const stepActiveCategory = (delta: number) => {
    if (settings.categories.length === 0) return;
    const nextIdx = (activeCatIndex + delta + settings.categories.length) % settings.categories.length;
    setActiveCategoryId(settings.categories[nextIdx].id);
  };

  const openBooking = (category?: string) => {
    setSelectedCategory(category);
    setBookingOpen(true);
  };

  const scrollToTrack = () => {
    const el = document.getElementById('track');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleBookingConfirmed = (data: BookingSuccessData) => {
    try {
      sessionStorage.setItem('shiva_last_booking_confirmation', JSON.stringify(data));
    } catch {
      // Ignore storage errors
    }
    setBookingOpen(false);
    router.push(`/consultation/confirmation?id=${encodeURIComponent(data.bookingId)}`);
  };

  const handleRequestOtp = async (e: FormEvent) => {
    e.preventDefault();
    setTrackError('');
    setTrackMessage('');
    setDevPreviewOtp(null);
    setTrackBusy(true);
    try {
      const res = await fetch('/api/consultation/auth/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingId: trackBookingId, email: trackEmail }),
      });
      const data = (await res.json()) as {
        sent?: boolean;
        message?: string;
        error?: string;
        devPreviewOtp?: string;
      };
      if (!res.ok || !data.sent) {
        setTrackError(data.error || 'Unable to verify booking details.');
      } else {
        setOtpPhase(true);
        setTrackMessage(data.message || 'Verification code sent.');
        if (data.devPreviewOtp) setDevPreviewOtp(data.devPreviewOtp);
      }
    } finally {
      setTrackBusy(false);
    }
  };

  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    setTrackError('');
    setTrackBusy(true);
    try {
      const res = await fetch('/api/consultation/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingId: trackBookingId, email: trackEmail, otp: otpCode }),
      });
      const data = (await res.json()) as {
        authenticated?: boolean;
        booking?: PublicClientBooking;
        error?: string;
      };
      if (!res.ok || !data.authenticated || !data.booking) {
        setTrackError(data.error || 'Invalid verification code.');
      } else {
        const portalRes = await fetch('/api/consultation/portal');
        if (portalRes.ok) {
          const portalData = (await portalRes.json()) as {
            booking?: PublicClientBooking;
            signedUrls?: Record<string, string>;
          };
          setClientBooking(portalData.booking || data.booking);
          setSignedUrls(portalData.signedUrls || {});
        } else {
          setClientBooking(data.booking);
        }
        setOtpPhase(false);
        setOtpCode('');
        setDevPreviewOtp(null);
      }
    } finally {
      setTrackBusy(false);
    }
  };

  const handleRecoverId = async (e: FormEvent) => {
    e.preventDefault();
    setRecoverMsg('');
    const res = await fetch('/api/consultation/auth/recover-id', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: recoverEmail }),
    });
    const data = (await res.json()) as { message?: string; devBookingIds?: string[]; error?: string };
    if (!res.ok) {
      setRecoverMsg(data.error || 'Unable to process recovery request.');
    } else {
      const devNote = data.devBookingIds?.length
        ? ` (Dev preview Booking ID: ${data.devBookingIds.join(', ')})`
        : '';
      setRecoverMsg((data.message || 'Recovery instructions sent.') + devNote);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/consultation/auth/logout', { method: 'POST' });
    setClientBooking(null);
    setSignedUrls({});
  };

  return (
    <div className="cp-shell">
      {/* Reused Shiva Science Header with Currency Switcher & Consultation Actions */}
      <div className="cp-header-wrap cp-no-print">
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
            <Link href="/contact" className="top-nav-link">Contact</Link>
            <span className="top-nav-divider" aria-hidden="true" />
            <button
              type="button"
              className="header-track-btn"
              onClick={scrollToTrack}
              aria-label="Track Consultation"
              title="Track Consultation"
            >
              <Search size={15} strokeWidth={2} aria-hidden="true" />
            </button>
          </nav>

          <div className="header-actions">
            <Link href="/registration" className="header-register-btn">
              Registration
            </Link>

            <button
              type="button"
              className="consult-btn"
              onClick={() => openBooking()}
            >
              Consultation
            </button>
          </div>
        </header>
      </div>

      {/* SECTION 01 — HERO */}
      <section className="cp-hero" aria-labelledby="consultation-hero-heading">
        <div className="cp-hero-inner">
          <div className="cp-hero-copy">
            <div className="cp-hero-copy-top">
              <div className="cp-eyebrow">
                <span className="cp-eyebrow-line" aria-hidden="true" />
                <span>Shiva Science · Online Guidance</span>
              </div>

              <h1 id="consultation-hero-heading" className="cp-h1">
                Personalised Guidance
                <br />
                <span className="cp-h1-accent">for Every Stage of Life.</span>
              </h1>

              <p className="cp-hero-desc">
                Connect one-to-one from anywhere in the world. Discuss your concerns in depth, receive practical spiritual direction, and access your consultation report and unlimited follow-ups in your private portal.
              </p>
            </div>

            <div className="cp-hero-copy-bottom">
              <div className="cp-hero-fee-bar">
                <div className="cp-hero-fee-meta">
                  <div className="cp-hero-fee-row">
                    <span className="cp-hero-fee">{formattedFee}</span>
                    <span className="cp-hero-fee-tag">One-time fee</span>
                  </div>
                  <span className="cp-hero-fee-note">
                    {currency === 'INR' ? 'Secure Razorpay checkout' : 'Secure PayPal checkout'} · Instant Booking ID
                  </span>
                </div>

                <div className="cp-currency-switch" role="group" aria-label="Select currency">
                  <button
                    type="button"
                    className={`cp-currency-btn ${currency === 'INR' ? 'is-active' : ''}`}
                    onClick={() => setCurrency('INR')}
                    aria-pressed={currency === 'INR'}
                  >
                    INR ₹
                  </button>
                  <button
                    type="button"
                    className={`cp-currency-btn ${currency === 'USD' ? 'is-active' : ''}`}
                    onClick={() => setCurrency('USD')}
                    aria-pressed={currency === 'USD'}
                  >
                    USD $
                  </button>
                </div>
              </div>

              <div className="cp-hero-actions">
                <button
                  type="button"
                  className="cp-btn cp-btn--primary"
                  onClick={() => openBooking()}
                >
                  Book Consultation <ArrowRight size={16} />
                </button>
                <button
                  type="button"
                  className="cp-btn cp-btn--secondary"
                  onClick={scrollToTrack}
                >
                  <Search size={15} aria-hidden="true" />
                  Track Consultation
                </button>
              </div>

              <div className="cp-hero-indicators">
                {[
                  { label: 'Private Google Meet Session', icon: Video },
                  { label: 'Flexible Session Duration', icon: Clock },
                  { label: 'Report Within 48 Hours', icon: FileCheck2 },
                  { label: 'Unlimited Follow-up Questions', icon: InfinityIcon },
                ].map(item => {
                  const Icon = item.icon;
                  return (
                    <div key={item.label} className="cp-indicator">
                      <span className="cp-indicator-icon" aria-hidden="true">
                        <Icon size={15} strokeWidth={1.7} />
                      </span>
                      <span>{item.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="cp-hero-visual">
            <HeroYantras />

            <Image
              src="/resources/bhaiyaji-full.png"
              alt="Param Pujya Bhaiyaji — Shiva Science spiritual consultation guide"
              width={1059}
              height={1485}
              sizes="(max-width: 767px) 220px, 400px"
              className="cp-hero-photo"
              priority
            />

            <div className="cp-hero-caption">
              <span className="cp-hero-caption-accent" aria-hidden="true" />
              <span className="cp-hero-caption-text">
                <strong>Param Pujya Bhaiyaji</strong>
                <span>Spiritual Guide · Shiva Science</span>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 02 — WHAT CAN WE HELP YOU WITH? */}
      <section className="cp-section cp-section--ivory" aria-labelledby="categories-heading">
        <div className="cp-container">
          <header className="cp-section-head cp-section-head--center">
            <div className="cp-ornament" aria-hidden="true">
              <span className="cp-ornament-line" />
              <LotusHeaderMark />
              <span className="cp-ornament-line" />
            </div>
            <h2 id="categories-heading" className="cp-h2">
              Guidance for Every Aspect of Life
            </h2>
            <p className="cp-lead">
              Explore personalised spiritual guidance for different challenges, concerns and stages of your life.
            </p>
          </header>

          {activeCategory && (
            <div className="cp-guidance-explorer">
              <div
                className="cp-guidance-nav"
                role="tablist"
                aria-label="Areas of spiritual guidance"
              >
                {settings.categories.map((cat, idx) => {
                  const isActive = cat.id === activeCategory.id;
                  const detail = getGuidanceDetail(cat.id);
                  const numLabel = String(idx + 1).padStart(2, '0');
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      id={`guidance-tab-${cat.id}`}
                      aria-controls={`guidance-panel-${cat.id}`}
                      className={`cp-guidance-tab ${isActive ? 'is-active' : ''}`}
                      onClick={() => setActiveCategoryId(cat.id)}
                    >
                      <span className="cp-guidance-tab-num" aria-hidden="true">
                        {numLabel}
                      </span>
                      <span className="cp-guidance-tab-icon" aria-hidden="true">
                        <CategoryIcon id={cat.id} />
                      </span>
                      <span className="cp-guidance-tab-text">
                        <span className="cp-guidance-tab-title">{cat.title}</span>
                        <span className="cp-guidance-tab-sub">{detail.subtitle}</span>
                      </span>
                      <ChevronRight
                        size={16}
                        className="cp-guidance-tab-arrow"
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>

              <div
                key={activeCategory.id}
                role="tabpanel"
                id={`guidance-panel-${activeCategory.id}`}
                aria-labelledby={`guidance-tab-${activeCategory.id}`}
                className="cp-guidance-spotlight"
              >
                <LotusLineArt className="cp-guidance-lotus" />

                <div className="cp-guidance-spotlight-top">
                  <span className="cp-guidance-badge">
                    Area {String(activeCatIndex + 1).padStart(2, '0')} of{' '}
                    {String(settings.categories.length).padStart(2, '0')}
                  </span>
                  {settings.categories.length > 1 && (
                    <div className="cp-guidance-pager" aria-label="Browse guidance areas">
                      <button
                        type="button"
                        className="cp-guidance-pager-btn"
                        aria-label="Previous area of guidance"
                        onClick={() => stepActiveCategory(-1)}
                      >
                        <ChevronLeft size={16} />
                      </button>
                      <button
                        type="button"
                        className="cp-guidance-pager-btn"
                        aria-label="Next area of guidance"
                        onClick={() => stepActiveCategory(1)}
                      >
                        <ChevronRight size={16} />
                      </button>
                    </div>
                  )}
                </div>

                <div className="cp-guidance-spotlight-head">
                  <span className="cp-guidance-spotlight-icon" aria-hidden="true">
                    <CategoryIcon id={activeCategory.id} />
                  </span>
                  <div>
                    <span className="cp-guidance-spotlight-kicker">{activeDetail.subtitle}</span>
                    <h3 className="cp-guidance-spotlight-title">{activeCategory.title}</h3>
                  </div>
                </div>

                <p className="cp-guidance-spotlight-desc">{activeCategory.description}</p>

                <div className="cp-guidance-focus">
                  <div className="cp-guidance-focus-label">What we explore together</div>
                  <ul className="cp-guidance-points">
                    {activeDetail.highlights.map(point => (
                      <li key={point}>
                        <span className="cp-guidance-point-dot" aria-hidden="true">
                          <Check size={12} strokeWidth={2.4} />
                        </span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="cp-guidance-prep">
                  <Sparkles size={14} aria-hidden="true" />
                  <span>{activeDetail.preparation}</span>
                </div>

                <div className="cp-guidance-spotlight-foot">
                  <button
                    type="button"
                    className="cp-btn cp-btn--primary cp-guidance-cta"
                    onClick={() => openBooking(activeCategory.title)}
                  >
                    Book {activeCategory.title} <ArrowRight size={15} />
                  </button>
                  <span className="cp-guidance-foot-meta">
                    <Video size={14} aria-hidden="true" />
                    Private Google Meet · Report in 48 hrs
                  </span>
                </div>
              </div>
            </div>
          )}

          <p className="cp-disclaimer">
            <Info size={15} style={{ flexShrink: 0, color: 'var(--color-gold)' }} />
            <span>
              Spiritual guidance is complementary and does not replace professional medical, psychological or mental health care.
            </span>
          </p>
        </div>
      </section>

      {/* SECTION 03 — COMPLETE EXPERIENCE */}
      <section className="cp-section cp-section--beige cp-exp" aria-labelledby="includes-heading">
        <div className="cp-container">
          <header className="cp-section-head cp-section-head--center">
            <div className="cp-ornament" aria-hidden="true">
              <span className="cp-ornament-line" />
              <LotusHeaderMark />
              <span className="cp-ornament-line" />
            </div>
            <h2 id="includes-heading" className="cp-h2">
              More Than Just a Consultation
            </h2>
            <p className="cp-lead">
              Thoughtful preparation before we meet, unhurried guidance during your session and continued support after.
            </p>
          </header>

          <div className="cp-exp-chapters" role="list" aria-label="Consultation experience stages">
            {/* Chapter 01 — Before */}
            <article className="cp-exp-card" role="listitem">
              <div className="cp-exp-card-head">
                <span className="cp-exp-num" aria-hidden="true">01</span>
                <span className="cp-exp-phase">Before We Meet</span>
              </div>
              <div className="cp-exp-card-body">
                <div className="cp-exp-item">
                  <span className="cp-exp-icon" aria-hidden="true">
                    <UserCheck size={19} strokeWidth={1.65} />
                  </span>
                  <div className="cp-exp-item-copy">
                    <h3>Personalised Assessment</h3>
                    <p>
                      Your submitted concerns, questions and supporting documents are reviewed ahead of time so we begin with full context.
                    </p>
                  </div>
                </div>
              </div>
              <div className="cp-exp-card-foot">
                <span className="cp-exp-meta">Reviewed prior to your session</span>
              </div>
            </article>

            {/* Chapter 02 — During (Featured Centrepiece) */}
            <article className="cp-exp-card cp-exp-card--featured" role="listitem">
              <div className="cp-exp-card-head">
                <span className="cp-exp-num" aria-hidden="true">02</span>
                <span className="cp-exp-phase">During Your Session</span>
              </div>
              <div className="cp-exp-card-body">
                <div className="cp-exp-item">
                  <span className="cp-exp-icon" aria-hidden="true">
                    <Video size={19} strokeWidth={1.65} />
                  </span>
                  <div className="cp-exp-item-copy">
                    <h3>Private Online Consultation</h3>
                    <p>
                      A one-to-one session conducted privately over Google Meet from the comfort of your home.
                    </p>
                  </div>
                </div>
                <div className="cp-exp-divider" aria-hidden="true" />
                <div className="cp-exp-item">
                  <span className="cp-exp-icon" aria-hidden="true">
                    <Sparkles size={19} strokeWidth={1.65} />
                  </span>
                  <div className="cp-exp-item-copy">
                    <h3>Personalised Guidance</h3>
                    <p>
                      Individual guidance and spiritual practices tailored directly to what you discuss together.
                    </p>
                  </div>
                </div>
              </div>
              <div className="cp-exp-card-foot">
                <Clock size={15} strokeWidth={1.7} aria-hidden="true" />
                <span className="cp-exp-meta">Flexible duration — no predetermined time limit</span>
              </div>
            </article>

            {/* Chapter 03 — After */}
            <article className="cp-exp-card" role="listitem">
              <div className="cp-exp-card-head">
                <span className="cp-exp-num" aria-hidden="true">03</span>
                <span className="cp-exp-phase">After Your Session</span>
              </div>
              <div className="cp-exp-card-body">
                <div className="cp-exp-item">
                  <span className="cp-exp-icon" aria-hidden="true">
                    <FileCheck2 size={19} strokeWidth={1.65} />
                  </span>
                  <div className="cp-exp-item-copy">
                    <h3>Written Consultation Report</h3>
                    <p>
                      Your personalised report delivered inside your private portal within 48 hours of completion.
                    </p>
                  </div>
                </div>
                <div className="cp-exp-divider" aria-hidden="true" />
                <div className="cp-exp-item">
                  <span className="cp-exp-icon" aria-hidden="true">
                    <InfinityIcon size={19} strokeWidth={1.65} />
                  </span>
                  <div className="cp-exp-item-copy">
                    <h3>Unlimited Follow-up Questions</h3>
                    <p>
                      Continue asking questions related to your consultation without any numerical limit.
                    </p>
                  </div>
                </div>
              </div>
              <div className="cp-exp-card-foot">
                <span className="cp-exp-meta">Report within 48 hours · Ongoing portal support</span>
              </div>
            </article>
          </div>

          <div className="cp-exp-portal">
            <div className="cp-exp-portal-lead">
              <span className="cp-exp-portal-icon" aria-hidden="true">
                <Lock size={20} strokeWidth={1.65} />
              </span>
              <div className="cp-exp-portal-copy">
                <h3>Private Consultation Portal</h3>
                <p>
                  Appointments, uploaded documents, written reports and follow-up conversations — kept together in one secure place.
                </p>
              </div>
            </div>
            <button type="button" className="cp-btn cp-btn--secondary" onClick={scrollToTrack}>
              Access Portal <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* SECTION 04 — HOW CONSULTATION WORKS (Timeline) */}
      <section className="cp-section cp-section--ivory" aria-labelledby="journey-heading">
        <div className="cp-container">
          <header className="cp-section-head cp-section-head--center">
            <div className="cp-ornament" aria-hidden="true">
              <span className="cp-ornament-line" />
              <LotusHeaderMark />
              <span className="cp-ornament-line" />
            </div>
            <h2 id="journey-heading" className="cp-h2">
              Your Consultation Journey
            </h2>
            <p className="cp-lead">
              A simple process from booking your consultation to receiving personalised guidance and continued support.
            </p>
          </header>

          <ol className="cp-timeline">
            {JOURNEY_STEPS.map((step, idx) => {
              const Icon = step.icon;
              const isLast = idx === JOURNEY_STEPS.length - 1;
              return (
                <li key={step.num} className={`cp-step${isLast ? ' cp-step--final' : ''}`}>
                  <div className="cp-step-top">
                    <span className="cp-step-node" aria-hidden="true">
                      <Icon size={20} strokeWidth={1.75} />
                    </span>
                    <span className="cp-step-watermark" aria-hidden="true">
                      {step.num}
                    </span>
                  </div>

                  <div className="cp-step-body">
                    <div className="cp-step-num">Step {step.num}</div>
                    <h3 className="cp-step-title">{step.title}</h3>
                    <p className="cp-step-desc">{step.desc}</p>
                  </div>

                  <div className="cp-step-foot">
                    <span className="cp-step-meta">
                      <span className="cp-step-meta-dot" aria-hidden="true" />
                      {step.meta}
                    </span>
                    <span className="cp-step-arrow" aria-hidden="true">
                      {isLast ? <Sparkles size={14} strokeWidth={1.8} /> : <ArrowRight size={14} strokeWidth={1.8} />}
                    </span>
                  </div>
                </li>
              );
            })}
          </ol>

          <div className="cp-timeline-cta">
            <button type="button" className="cp-btn cp-btn--primary" onClick={() => openBooking()}>
              Book Consultation <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </section>

      {/* SECTION 05 — CONSULTATION FEE */}
      <section id="pricing" className="cp-section cp-section--beige" aria-labelledby="pricing-heading">
        <div className="cp-container">
          <div className="cp-pricing-grid">
            <div className="cp-pricing-intro">
              <div className="cp-ornament cp-ornament--left" aria-hidden="true">
                <LotusHeaderMark />
                <span className="cp-ornament-line" />
              </div>
              <h2 id="pricing-heading" className="cp-h2">
                One Consultation.
                <br />
                Continued Guidance.
              </h2>
              <p className="cp-lead">
                One straightforward fee covering your private session, personalised written report within 48 hours, and unlimited follow-up questions in your portal.
              </p>

              <div className="cp-pricing-points">
                <div className="cp-pricing-point">
                  <span className="cp-pricing-point-icon" aria-hidden="true">
                    <ShieldCheck size={18} strokeWidth={1.75} />
                  </span>
                  <div>
                    <h3 className="cp-pricing-point-title">Secure Online Checkout</h3>
                    <p className="cp-pricing-point-desc">
                      Razorpay for Indian payments and PayPal for international payments.
                    </p>
                  </div>
                </div>
                <div className="cp-pricing-point">
                  <span className="cp-pricing-point-icon" aria-hidden="true">
                    <Lock size={18} strokeWidth={1.75} />
                  </span>
                  <div>
                    <h3 className="cp-pricing-point-title">No Hidden Charges</h3>
                    <p className="cp-pricing-point-desc">
                      Full payable amount shown upfront — no subscriptions or recurring fees.
                    </p>
                  </div>
                </div>
                <div className="cp-pricing-point">
                  <span className="cp-pricing-point-icon" aria-hidden="true">
                    <Info size={18} strokeWidth={1.75} />
                  </span>
                  <div>
                    <h3 className="cp-pricing-point-title">Clear Refund Policy</h3>
                    <p className="cp-pricing-point-desc">
                      Non-refundable one-time consultation fee, subject to applicable law.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="cp-price-card">
              <div className="cp-price-hero">
                <div className="cp-price-card-head">
                  <span className="cp-price-label">
                    <Sparkles size={12} strokeWidth={2} aria-hidden="true" />
                    All-Inclusive Consultation
                  </span>
                  <div className="cp-currency-switch cp-currency-switch--dark" role="group" aria-label="Pricing currency">
                    <button
                      type="button"
                      className={`cp-currency-btn${currency === 'INR' ? ' is-active' : ''}`}
                      onClick={() => setCurrency('INR')}
                    >
                      INR
                    </button>
                    <button
                      type="button"
                      className={`cp-currency-btn${currency === 'USD' ? ' is-active' : ''}`}
                      onClick={() => setCurrency('USD')}
                    >
                      USD
                    </button>
                  </div>
                </div>

                <div className="cp-price-amount-row">
                  <div className="cp-price-amount">{formattedFee}</div>
                  <span className="cp-price-badge">One-time · {currency}</span>
                </div>
                <p className="cp-price-sub">
                  Private online session, written report &amp; ongoing follow-up portal included.
                </p>
              </div>

              <div className="cp-price-body">
                <div className="cp-price-list-title">Everything included</div>
                <ul className="cp-price-list">
                  {[
                    'Personalised assessment',
                    'Private Google Meet session',
                    'Flexible session duration',
                    'Tailored spiritual guidance',
                    'Written report in 48 hours',
                    'Unlimited follow-up questions',
                    'Easy rescheduling requests',
                    'Private consultation portal',
                  ].map(item => (
                    <li key={item}>
                      <span className="cp-price-check" aria-hidden="true">
                        <Check size={12} strokeWidth={2.5} />
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  className="cp-btn cp-btn--primary cp-price-cta"
                  onClick={() => openBooking()}
                >
                  Book Consultation <ArrowRight size={16} />
                </button>

                <p className="cp-price-note">
                  Region detected: <strong>{detectedCountry}</strong> · Switch between INR and USD above anytime.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 06 — TRACK YOUR CONSULTATION & CLIENT DASHBOARD */}
      <section id="track" className="cp-section cp-section--ivory" aria-labelledby="track-heading">
        <div className="cp-container">
          {clientBooking ? (
            <div>
              <header className="cp-section-head">
                <div className="cp-ornament cp-ornament--left" aria-hidden="true">
                  <LotusHeaderMark />
                  <span className="cp-ornament-line" />
                </div>
                <h2 id="track-heading" className="cp-h2">
                  Your Consultation, All in One Place
                </h2>
              </header>
              <ClientDashboard
                booking={clientBooking}
                signedUrls={signedUrls}
                onBookingUpdated={setClientBooking}
                onLogout={handleLogout}
              />
            </div>
          ) : (
            <div className="cp-track-grid">
              <div>
                <div className="cp-ornament cp-ornament--left" aria-hidden="true">
                  <LotusHeaderMark />
                  <span className="cp-ornament-line" />
                </div>
                <h2 id="track-heading" className="cp-h2">
                  Your Consultation, All in One Place
                </h2>
                <p className="cp-lead">
                  Already booked? Sign in with your Booking ID to manage your session, download your report, and continue follow-ups securely.
                </p>

                <div className="cp-portal-features">
                  {[
                    { label: 'Appointment Details', desc: 'Date, time & slot status', icon: Calendar },
                    { label: 'Join Google Meet', desc: 'Direct private session link', icon: Video },
                    { label: 'Consultation Report', desc: 'Delivered within 48 hours', icon: FileCheck2 },
                    { label: 'Follow-up Questions', desc: 'Unlimited portal messaging', icon: MessageCircle },
                    { label: 'Uploaded Documents', desc: 'Files stored privately', icon: FileText },
                    { label: 'Reschedule Requests', desc: 'Request a new time anytime', icon: RefreshCw },
                  ].map(feat => {
                    const Icon = feat.icon;
                    return (
                      <div key={feat.label} className="cp-portal-feat">
                        <span className="cp-portal-feat-icon" aria-hidden="true">
                          <Icon size={17} strokeWidth={1.75} />
                        </span>
                        <div className="cp-portal-feat-text">
                          <span className="cp-portal-feat-title">{feat.label}</span>
                          <span className="cp-portal-feat-desc">{feat.desc}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="cp-track-card">
                <div className="cp-track-card-head">
                  <div className="cp-track-card-meta">
                    <span className="cp-track-card-kicker">
                      <Lock size={12} strokeWidth={2} aria-hidden="true" />
                      {otpPhase ? 'Step 2 of 2 · Verification' : 'Encrypted Client Sign-in'}
                    </span>
                    <span className="cp-track-card-chip">
                      <ShieldCheck size={12} strokeWidth={2} aria-hidden="true" />
                      OTP
                    </span>
                  </div>
                  <h3 className="cp-track-card-title">
                    {otpPhase ? 'Enter Verification Code' : 'Access Consultation'}
                  </h3>
                  <p className="cp-track-card-sub">
                    {otpPhase
                      ? `We sent a 6-digit verification code to ${trackEmail}.`
                      : 'Private records require your Booking ID and verified email ownership.'}
                  </p>
                </div>

                <div className="cp-track-card-body">
                  {trackError && <div className="cp-alert cp-alert--error">{trackError}</div>}
                  {trackMessage && <div className="cp-alert cp-alert--success">{trackMessage}</div>}
                  {devPreviewOtp && (
                    <div className="cp-alert cp-alert--info">
                      <KeyRound size={15} style={{ marginTop: 2, flexShrink: 0 }} />
                      <span>Dev preview code (email service unset): <strong>{devPreviewOtp}</strong></span>
                    </div>
                  )}

                  {!otpPhase ? (
                    <form onSubmit={handleRequestOtp}>
                      <div className="cp-field">
                        <label className="cp-label" htmlFor="tr-id">Booking ID</label>
                        <input
                          id="tr-id"
                          className="cp-input"
                          value={trackBookingId}
                          onChange={e => setTrackBookingId(e.target.value)}
                          placeholder="e.g. SSC-2026-A1B2C3"
                          required
                        />
                      </div>
                      <div className="cp-field">
                        <label className="cp-label" htmlFor="tr-email">Registered Email Address</label>
                        <input
                          id="tr-email"
                          type="email"
                          className="cp-input"
                          value={trackEmail}
                          onChange={e => setTrackEmail(e.target.value)}
                          placeholder="you@example.com"
                          required
                        />
                      </div>
                      <button
                        type="submit"
                        className="cp-btn cp-btn--primary cp-track-cta"
                        disabled={trackBusy}
                      >
                        {trackBusy ? 'Sending Code…' : 'Send Verification Code'}
                        {!trackBusy && <ArrowRight size={16} />}
                      </button>
                      <div className="cp-track-foot">
                        <button
                          type="button"
                          className="cp-btn cp-btn--ghost cp-track-link"
                          onClick={() => {
                            setRecoverOpen(true);
                            setRecoverMsg('');
                          }}
                        >
                          Forgot Booking ID?
                        </button>
                        <p className="cp-track-note">
                          One-time verification keeps your records strictly private.
                        </p>
                      </div>
                    </form>
                  ) : (
                    <form onSubmit={handleVerifyOtp}>
                      <div className="cp-field">
                        <label className="cp-label" htmlFor="tr-otp">6-Digit Verification Code</label>
                        <input
                          id="tr-otp"
                          className="cp-input cp-track-otp-input"
                          inputMode="numeric"
                          maxLength={6}
                          value={otpCode}
                          onChange={e => setOtpCode(e.target.value.replace(/\D/g, ''))}
                          placeholder="123456"
                          required
                        />
                      </div>
                      <button
                        type="submit"
                        className="cp-btn cp-btn--primary cp-track-cta"
                        disabled={trackBusy}
                      >
                        {trackBusy ? 'Verifying…' : 'Verify & Open Dashboard'}
                        {!trackBusy && <ArrowRight size={16} />}
                      </button>
                      <div className="cp-track-foot">
                        <button
                          type="button"
                          className="cp-btn cp-btn--ghost cp-track-link"
                          onClick={() => {
                            setOtpPhase(false);
                            setOtpCode('');
                            setTrackError('');
                          }}
                        >
                          Use a different Booking ID
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* SECTION 07 — CONSULTATION EXPERIENCES (Hidden until genuine reviews exist) */}
      {authenticReviews.length > 0 && (
        <section className="cp-section cp-section--beige" aria-labelledby="reviews-heading">
          <div className="cp-container">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 16, marginBottom: 32, flexWrap: 'wrap' }}>
              <header className="cp-section-head" style={{ marginBottom: 0 }}>
                <div className="cp-ornament cp-ornament--left" aria-hidden="true">
                  <LotusHeaderMark />
                  <span className="cp-ornament-line" />
                </div>
                <h2 id="reviews-heading" className="cp-h2">Experiences Shared by Our Seekers</h2>
                <p className="cp-lead">
                  Read experiences shared by individuals who have received consultation and spiritual guidance.
                </p>
              </header>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="cp-modal-close"
                  aria-label="Previous review"
                  onClick={() => setReviewIdx(i => Math.max(0, i - 1))}
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  type="button"
                  className="cp-modal-close"
                  aria-label="Next review"
                  onClick={() => setReviewIdx(i => Math.min(authenticReviews.length - 1, i + 1))}
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>

            <div className="cp-reviews-track">
              {authenticReviews.map((review, i) => (
                <article
                  key={review.id}
                  className="cp-review-card"
                  style={{ opacity: i === reviewIdx || authenticReviews.length <= 3 ? 1 : 0.9 }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: '50%',
                        background: '#f2e9dc',
                        color: '#926329',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 600,
                      }}
                    >
                      {review.initials}
                    </div>
                    <div>
                      <strong style={{ fontSize: 14.5 }}>{review.name}</strong>
                      <div style={{ fontSize: 12, color: '#68594A' }}>{review.date}</div>
                    </div>
                  </div>
                  <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: '#392519' }}>
                    {review.text}
                  </p>
                  {review.verified && review.source && (
                    <span className="cp-badge cp-badge--ok" style={{ alignSelf: 'flex-start' }}>
                      Verified · {review.source}
                    </span>
                  )}
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* SECTION 08 — FAQ */}
      <section id="faq" className="cp-section cp-section--ivory" aria-labelledby="faq-heading">
        <div className="cp-container">
          <header className="cp-section-head cp-section-head--center">
            <div className="cp-ornament" aria-hidden="true">
              <span className="cp-ornament-line" />
              <LotusHeaderMark />
              <span className="cp-ornament-line" />
            </div>
            <h2 id="faq-heading" className="cp-h2">Frequently Asked Questions</h2>
            <p className="cp-lead">
              Clear answers about booking, sessions, reports, rescheduling, and ongoing follow-up support.
            </p>
          </header>

          <div className="cp-faq-grid">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              const numLabel = String(idx + 1).padStart(2, '0');
              return (
                <div key={item.q} className={`cp-faq-item${isOpen ? ' is-open' : ''}`}>
                  <button
                    type="button"
                    className="cp-faq-trigger"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                  >
                    <span className="cp-faq-num" aria-hidden="true">{numLabel}</span>
                    <span className="cp-faq-question">{item.q}</span>
                    <span className="cp-faq-icon" aria-hidden="true">
                      {isOpen ? <Minus size={15} strokeWidth={2.2} /> : <Plus size={15} strokeWidth={2.2} />}
                    </span>
                  </button>
                  {isOpen && (
                    <div className="cp-faq-answer">
                      <p>{item.a}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 09 — CONTACT & ASSISTANCE */}
      <section id="contact-assistance" className="cp-section cp-section--beige cp-contact-band" aria-labelledby="contact-heading">
        <div className="cp-container">
          <header className="cp-section-head cp-section-head--center">
            <div className="cp-ornament" aria-hidden="true">
              <span className="cp-ornament-line" />
              <LotusHeaderMark />
              <span className="cp-ornament-line" />
            </div>
            <h2 id="contact-heading" className="cp-h2">Need Help Before Booking?</h2>
            <p className="cp-lead">
              Reach out to the Shiva Science team for help with bookings, payments, scheduling, or accessing your private portal.
            </p>
          </header>

          <div className="cp-contact-actions">
            <a
              href={settings.contact.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="cp-contact-card"
            >
              <div className="cp-contact-card-top">
                <span className="cp-contact-card-icon" aria-hidden="true">
                  <MessageCircle size={20} strokeWidth={1.75} />
                </span>
                <span className="cp-contact-card-arrow" aria-hidden="true">
                  <ArrowRight size={15} strokeWidth={1.85} />
                </span>
              </div>
              <div className="cp-contact-card-text">
                <strong>WhatsApp</strong>
                <span className="cp-contact-card-desc">Fast replies for booking &amp; slot help</span>
              </div>
              <div className="cp-contact-card-foot">
                <span className="cp-contact-card-value">{settings.contact.whatsappNumber}</span>
                <span className="cp-contact-card-cta">Chat now</span>
              </div>
            </a>

            <a href={settings.contact.phoneHref} className="cp-contact-card">
              <div className="cp-contact-card-top">
                <span className="cp-contact-card-icon" aria-hidden="true">
                  <Phone size={20} strokeWidth={1.75} />
                </span>
                <span className="cp-contact-card-arrow" aria-hidden="true">
                  <ArrowRight size={15} strokeWidth={1.85} />
                </span>
              </div>
              <div className="cp-contact-card-text">
                <strong>Phone Call</strong>
                <span className="cp-contact-card-desc">Speak directly with our support team</span>
              </div>
              <div className="cp-contact-card-foot">
                <span className="cp-contact-card-value">{settings.contact.phoneDisplay}</span>
                <span className="cp-contact-card-cta">Call now</span>
              </div>
            </a>

            <a href={`mailto:${settings.contact.email}`} className="cp-contact-card">
              <div className="cp-contact-card-top">
                <span className="cp-contact-card-icon" aria-hidden="true">
                  <Mail size={20} strokeWidth={1.75} />
                </span>
                <span className="cp-contact-card-arrow" aria-hidden="true">
                  <ArrowRight size={15} strokeWidth={1.85} />
                </span>
              </div>
              <div className="cp-contact-card-text">
                <strong>Email</strong>
                <span className="cp-contact-card-desc">Detailed enquiries &amp; document help</span>
              </div>
              <div className="cp-contact-card-foot">
                <span className="cp-contact-card-value">{settings.contact.email}</span>
                <span className="cp-contact-card-cta">Send email</span>
              </div>
            </a>
          </div>
        </div>
      </section>

      {/* Policy anchor targets referenced from Footer */}
      <div id="privacy-policy" />
      <div id="terms" />
      <div id="consultation-policy" />
      <div id="refund-policy" />

      <FooterSection />

      {/* Mobile Sticky Bottom Action Bar */}
      <div className="cp-mobile-bar cp-no-print" aria-label="Quick booking bar">
        <div className="cp-mobile-bar-price">
          <span>Consultation Fee</span>
          <strong>{formattedFee}</strong>
        </div>
        <button
          type="button"
          className="cp-btn cp-btn--primary"
          onClick={() => openBooking()}
        >
          Book Consultation
        </button>
      </div>

      {/* Three-step Booking Modal */}
      <BookingModal
        key={selectedCategory || 'default'}
        open={bookingOpen}
        onClose={() => setBookingOpen(false)}
        categories={settings.categories}
        currency={currency}
        onCurrencyChange={setCurrency}
        feeInr={settings.feeInr}
        feeUsd={settings.feeUsd}
        maxUploadSizeMb={settings.maxUploadSizeMb}
        maxUploadsPerBooking={settings.maxUploadsPerBooking}
        initialCategory={selectedCategory}
        detectedCountry={detectedCountry}
        onBookingConfirmed={handleBookingConfirmed}
      />

      {/* Forgot Booking ID Modal */}
      {recoverOpen && (
        <div className="cp-modal-backdrop" onClick={() => setRecoverOpen(false)}>
          <div className="cp-modal" style={{ maxWidth: 460 }} onClick={e => e.stopPropagation()}>
            <div className="cp-modal-head">
              <h3 className="cp-modal-title">Recover Booking ID</h3>
              <button
                type="button"
                className="cp-modal-close"
                aria-label="Close"
                onClick={() => setRecoverOpen(false)}
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleRecoverId}>
              <div className="cp-modal-body">
                <p style={{ margin: '0 0 16px', fontSize: 13.5, color: '#68594A', lineHeight: 1.55 }}>
                  Enter the email address used during booking. We will send your confirmed Booking ID(s).
                </p>
                {recoverMsg && <div className="cp-alert cp-alert--info">{recoverMsg}</div>}
                <div className="cp-field">
                  <label className="cp-label" htmlFor="rec-email">Registered Email Address</label>
                  <input
                    id="rec-email"
                    type="email"
                    className="cp-input"
                    value={recoverEmail}
                    onChange={e => setRecoverEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                  />
                </div>
              </div>
              <div className="cp-modal-foot">
                <button type="button" className="cp-btn cp-btn--secondary" onClick={() => setRecoverOpen(false)}>
                  Close
                </button>
                <button type="submit" className="cp-btn cp-btn--primary">
                  Send Booking ID
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
