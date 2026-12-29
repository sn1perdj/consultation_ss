'use client';

import Link from 'next/link';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Check, CheckCircle2, Copy, Download, Home, Search } from 'lucide-react';
import type { BookingSuccessData } from '@/components/consultation/booking-modal';
import { formatConsultationFee, formatUtcForZone } from '@/lib/consultation-types';
import '@/styles/consultation.css';

function ConfirmationContent() {
  const params = useSearchParams();
  const idFromQuery = params.get('id') || '';
  const [data, setData] = useState<BookingSuccessData | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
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
    return () => cancelAnimationFrame(id);
  }, [idFromQuery]);

  const bookingId = data?.bookingId || idFromQuery;

  const handleCopy = async () => {
    if (!bookingId) return;
    try {
      await navigator.clipboard.writeText(bookingId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <main className="cp-confirm-shell">
      <div className="cp-confirm-card">
        <CheckCircle2 size={46} style={{ color: '#2d6a2e', marginBottom: 12 }} />
        <div className="cp-eyebrow" style={{ marginBottom: 6 }}>Payment Confirmed</div>
        <h1 style={{ fontFamily: 'var(--cp-font-heading)', fontSize: 36, fontWeight: 400, margin: '0 0 10px', color: '#392519' }}>
          Your Consultation Has Been Booked
        </h1>

        {bookingId && (
          <div className="cp-confirm-id-box">
            <span>{bookingId}</span>
            <button
              type="button"
              className="cp-btn cp-btn--secondary cp-no-print"
              style={{ minHeight: 36, padding: '6px 12px', fontSize: 12.5 }}
              onClick={handleCopy}
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? 'Copied' : 'Copy ID'}
            </button>
          </div>
        )}

        {data && (
          <div className="cp-summary-box" style={{ textAlign: 'left' }}>
            <div className="cp-summary-row"><span>Client Name</span><strong>{data.fullName}</strong></div>
            <div className="cp-summary-row"><span>Category</span><strong>{data.category}</strong></div>
            <div className="cp-summary-row">
              <span>Payment Amount</span>
              <strong>{formatConsultationFee(data.amount, data.currency)} {data.currency}</strong>
            </div>
            <div className="cp-summary-row"><span>Payment Status</span><strong>{data.paymentStatus}</strong></div>
            <div className="cp-summary-row"><span>Transaction Reference</span><strong>{data.transactionRef}</strong></div>
            <div className="cp-summary-row"><span>Booking Date</span><strong>{formatUtcForZone(data.bookingDate)}</strong></div>
            <div className="cp-summary-row"><span>Appointment Status</span><strong>Awaiting Scheduling</strong></div>
          </div>
        )}

        <p style={{ fontSize: 14.5, lineHeight: 1.65, color: '#68594A', margin: '0 0 26px' }}>
          Our team will review your consultation details and schedule your appointment. You will receive your appointment date, time and Google Meet link through your registered email.
        </p>

        <div className="cp-no-print" style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
          <Link href="/consultation#track" className="cp-btn cp-btn--primary">
            <Search size={15} /> View My Consultation
          </Link>
          <button type="button" className="cp-btn cp-btn--secondary" onClick={() => window.print()}>
            <Download size={15} /> Download Payment Receipt
          </button>
          <Link href="/" className="cp-btn cp-btn--secondary">
            <Home size={15} /> Return to Homepage
          </Link>
        </div>
      </div>
    </main>
  );
}

export default function ConfirmationPage() {
  return (
    <Suspense fallback={<div className="cp-confirm-shell">Loading confirmation…</div>}>
      <ConfirmationContent />
    </Suspense>
  );
}
