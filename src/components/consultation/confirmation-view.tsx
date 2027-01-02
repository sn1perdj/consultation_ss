'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  CalendarClock,
  Check,
  Copy,
  Download,
  Home,
  Mail,
  Search,
  ShieldCheck,
} from 'lucide-react';
import type { BookingSuccessData } from '@/components/consultation/booking-modal';
import { formatConsultationFee, formatUtcForZone } from '@/lib/consultation-types';

function CornerLotusWatermark({ side }: { side: 'left' | 'right' }) {
  return (
    <svg
      className={`conf-corner-lotus conf-corner-lotus--${side}`}
      viewBox="0 0 220 220"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M110 18C90 58 84 102 110 162C136 102 130 58 110 18Z"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <path
        d="M110 162C68 144 42 104 38 48C70 62 94 98 110 162Z"
        stroke="currentColor"
        strokeWidth="1.3"
      />
      <path
        d="M110 162C152 144 178 104 182 48C150 62 126 98 110 162Z"
        stroke="currentColor"
        strokeWidth="1.3"
      />
      <path
        d="M110 168C58 172 22 148 8 108C44 106 78 128 110 168Z"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      <path
        d="M110 168C162 172 198 148 212 108C176 106 142 128 110 168Z"
        stroke="currentColor"
        strokeWidth="1.2"
      />
    </svg>
  );
}

export default function ConfirmationView() {
  const params = useSearchParams();
  const idFromQuery = (params.get('id') || '').trim();
  const [data, setData] = useState<BookingSuccessData | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const rafId = requestAnimationFrame(() => {
      try {
        const raw = sessionStorage.getItem('shiva_last_booking_confirmation');
        if (raw) {
          const parsed = JSON.parse(raw) as BookingSuccessData;
          if (!idFromQuery || parsed.bookingId === idFromQuery) {
            setData(parsed);
          }
        }
      } catch {
        // Ignore storage access errors
      }
    });
    return () => cancelAnimationFrame(rafId);
  }, [idFromQuery]);

  const bookingId = data?.bookingId || idFromQuery;

  const handleCopy = async () => {
    if (!bookingId) return;
    try {
      await navigator.clipboard.writeText(bookingId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="conf-shell">
      <CornerLotusWatermark side="left" />
      <CornerLotusWatermark side="right" />

      {/* Minimal Header */}
      <header className="conf-header conf-no-print">
        <div className="conf-header-inner">
          <Link href="/" className="conf-brand" aria-label="Shiva Science Home">
            <Image
              src="/resources/logo.png"
              alt="Shiva Science"
              width={40}
              height={40}
              className="conf-brand-logo"
              priority
            />
            <span className="conf-brand-text">
              <span className="conf-brand-name">Shiva Science</span>
              <span className="conf-brand-sub">Online Consultation</span>
            </span>
          </Link>

          <Link href="/consultation" className="conf-back-link">
            <ArrowLeft size={14} aria-hidden="true" />
            <span>Consultations</span>
          </Link>
        </div>
      </header>

      {/* Main Centered Confirmation Sanctuary */}
      <main className="conf-main">
        <section className="conf-card" aria-labelledby="conf-heading">
          {/* Print-only Header */}
          <div className="conf-print-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <Image src="/resources/logo.png" alt="Shiva Science" width={38} height={38} />
              <div>
                <div style={{ fontFamily: 'var(--font-heading)', fontSize: 17, fontWeight: 600, color: '#2c1c0f' }}>
                  Shiva Science
                </div>
                <div style={{ fontSize: 12, color: '#68594a' }}>
                  Online Spiritual Consultation Receipt
                </div>
              </div>
            </div>
            <div style={{ textAlign: 'right', fontSize: 12, color: '#68594a' }}>
              <div>Official Booking Confirmation</div>
              {bookingId && <strong style={{ color: '#2c1c0f' }}>{bookingId}</strong>}
            </div>
          </div>

          {/* Symmetrical Centered Header */}
          <div className="conf-card-head">
            <div className="conf-check-badge" aria-hidden="true">
              <Check size={26} strokeWidth={2.5} />
            </div>

            <div className="conf-eyebrow-row">
              <span className="conf-eyebrow-line" aria-hidden="true" />
              <p className="conf-eyebrow">Payment Confirmed</p>
              <span className="conf-eyebrow-line" aria-hidden="true" />
            </div>

            <h1 id="conf-heading" className="conf-title">
              Your Consultation Is Reserved
            </h1>
            <p className="conf-subtitle">
              Thank you for trusting Shiva Science. We have received your booking and will
              share your confirmed appointment details by email.
            </p>
          </div>

          {/* Focal Booking Reference Panel */}
          <div className="conf-id-panel">
            <div className="conf-id-meta">
              <span className="conf-id-label">Booking Reference ID</span>
              <span className="conf-id-value">{bookingId || 'Pending Reference'}</span>
            </div>

            {bookingId && (
              <div className="conf-id-actions conf-no-print">
                <button
                  type="button"
                  className={`conf-copy-btn ${copied ? 'conf-copy-btn--copied' : ''}`}
                  onClick={handleCopy}
                  aria-live="polite"
                >
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  <span>{copied ? 'Copied' : 'Copy ID'}</span>
                </button>
              </div>
            )}
          </div>

          {/* Compact Status Pills */}
          <div className="conf-status-row">
            <span className="conf-pill conf-pill--confirmed">
              <span className="conf-pill-dot" aria-hidden="true" />
              {data?.paymentStatus ? `Payment ${data.paymentStatus}` : 'Payment Verified'}
            </span>
            <span className="conf-pill conf-pill--pending">
              <span className="conf-pill-dot" aria-hidden="true" />
              Awaiting Scheduling
            </span>
          </div>

          <div className="conf-divider" aria-hidden="true" />

          {/* Summary Details (Checkout Session) OR Privacy Notice (Direct Link) */}
          {data ? (
            <dl className="conf-details-grid">
              <div className="conf-detail-item">
                <dt className="conf-detail-key">Client Name</dt>
                <dd className="conf-detail-val">{data.fullName}</dd>
              </div>
              <div className="conf-detail-item">
                <dt className="conf-detail-key">Category</dt>
                <dd className="conf-detail-val">{data.category}</dd>
              </div>
              <div className="conf-detail-item">
                <dt className="conf-detail-key">Amount Paid</dt>
                <dd className="conf-detail-val conf-detail-val--amount">
                  {formatConsultationFee(data.amount, data.currency)}{' '}
                  <span style={{ fontSize: 13, fontWeight: 500, color: '#68594a' }}>
                    {data.currency}
                  </span>
                </dd>
              </div>
              <div className="conf-detail-item">
                <dt className="conf-detail-key">Booking Date</dt>
                <dd className="conf-detail-val">{formatUtcForZone(data.bookingDate)}</dd>
              </div>
              <div className="conf-detail-item">
                <dt className="conf-detail-key">Transaction Reference</dt>
                <dd className="conf-detail-val conf-detail-val--mono">{data.transactionRef}</dd>
              </div>
              <div className="conf-detail-item">
                <dt className="conf-detail-key">Registered Email</dt>
                <dd className="conf-detail-val">{data.email}</dd>
              </div>
            </dl>
          ) : (
            <div className="conf-info-strip">
              <ShieldCheck size={18} aria-hidden="true" />
              <span>
                For your privacy, full receipt details are shown immediately after checkout or
                when you sign in with your Booking ID and email OTP in the Client Portal.
              </span>
            </div>
          )}

          {/* Horizontal 3-Step Next Progress Strip */}
          <div>
            <p className="conf-steps-title">What Happens Next</p>
            <ol className="conf-steps">
              <li className="conf-step conf-step--done">
                <span className="conf-step-circle" aria-hidden="true">
                  <Check size={14} strokeWidth={2.4} />
                </span>
                <div>
                  <p className="conf-step-name">Booking Received</p>
                  <p className="conf-step-desc">Your payment & request are safely logged.</p>
                </div>
              </li>
              <li className="conf-step conf-step--active">
                <span className="conf-step-circle" aria-hidden="true">
                  <CalendarClock size={14} />
                </span>
                <div>
                  <p className="conf-step-name">Review & Scheduling</p>
                  <p className="conf-step-desc">Our team prepares your session slot.</p>
                </div>
              </li>
              <li className="conf-step">
                <span className="conf-step-circle" aria-hidden="true">
                  <Mail size={14} />
                </span>
                <div>
                  <p className="conf-step-name">Meet Link via Email</p>
                  <p className="conf-step-desc">Date, time & private link arrive by email.</p>
                </div>
              </li>
            </ol>
          </div>

          {/* Primary Actions */}
          <div className="conf-actions conf-no-print">
            <Link href="/consultation#track" className="conf-btn conf-btn--primary">
              <Search size={15} aria-hidden="true" />
              <span>View My Consultation</span>
            </Link>
            <button
              type="button"
              className="conf-btn conf-btn--secondary"
              onClick={() => window.print()}
            >
              <Download size={15} aria-hidden="true" />
              <span>Download Receipt</span>
            </button>
          </div>

          <div className="conf-home-link-wrap conf-no-print">
            <Link href="/" className="conf-home-link">
              <Home size={14} aria-hidden="true" />
              <span>Return to Homepage</span>
            </Link>
          </div>
        </section>
      </main>

      <footer className="conf-footer conf-no-print">
        <div>Shiva Science · Private Online Spiritual Consultations</div>
        <div className="conf-footer-links">
          <Link href="/consultation">Consultations</Link>
          <span aria-hidden="true">·</span>
          <Link href="/consultation#track">Track Booking</Link>
          <span aria-hidden="true">·</span>
          <Link href="/privacy-policy">Privacy Policy</Link>
        </div>
      </footer>
    </div>
  );
}
