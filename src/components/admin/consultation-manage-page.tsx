'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CalendarClock,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileCheck2,
  FileText,
  Lock,
  Mail,
  Menu,
  MessageSquareHeart,
  RefreshCw,
  StickyNote,
  User,
  Users,
  X,
} from 'lucide-react';
import {
  formatConsultationFee,
  formatUtcForZone,
  type ConsultationBooking,
  type ConsultationWorkflowStage,
} from '@/lib/consultation-types';
import '@/styles/admin.css';
import '@/styles/consultation-admin.css';

type AdminBookingRow = ConsultationBooking & {
  workflowStage: ConsultationWorkflowStage;
  deadlineState: 'none' | 'on_track' | 'approaching' | 'overdue';
};

type WorkspaceTab = 'details' | 'schedule' | 'report' | 'notes';

function toIstInputValue(isoUtc: string | null | undefined): string {
  if (!isoUtc) return '';
  const d = new Date(isoUtc);
  if (Number.isNaN(d.getTime())) return '';
  // Format as YYYY-MM-DDTHH:mm in Asia/Kolkata
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(d);
  const get = (t: string) => parts.find(p => p.type === t)?.value || '';
  const hh = get('hour') === '24' ? '00' : get('hour');
  return `${get('year')}-${get('month')}-${get('day')}T${hh}:${get('minute')}`;
}

export default function ConsultationManagePage({ recordId }: { recordId: string }) {
  const [booking, setBooking] = useState<AdminBookingRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [authRequired, setAuthRequired] = useState(false);

  const [wsTab, setWsTab] = useState<WorkspaceTab>('details');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [wsBusy, setWsBusy] = useState(false);
  const [wsMsg, setWsMsg] = useState('');
  const [wsMsgType, setWsMsgType] = useState<'info' | 'error'>('info');

  const [schedDateIst, setSchedDateIst] = useState('');
  const [schedDuration, setSchedDuration] = useState(60);
  const [schedMeetLink, setSchedMeetLink] = useState('');
  const [schedNotes, setSchedNotes] = useState('');

  const [repTitle, setRepTitle] = useState('Personalised Consultation Report');
  const [repSummary, setRepSummary] = useState('');
  const [repGuidance, setRepGuidance] = useState('');
  const [repPractices, setRepPractices] = useState('');
  const [repInstructions, setRepInstructions] = useState('');
  const [internalNoteDraft, setInternalNoteDraft] = useState('');

  const hydrateDrafts = useCallback((b: AdminBookingRow) => {
    setSchedDateIst(toIstInputValue(b.scheduledStartUtc));
    setSchedDuration(b.reservationDurationMinutes || 60);
    setSchedMeetLink(b.googleMeetLink || '');
    setSchedNotes(b.appointmentInstructions || '');
    setRepTitle(b.report?.title || 'Personalised Consultation Report');
    setRepSummary(b.report?.summary || '');
    setRepGuidance(b.report?.guidance || '');
    setRepPractices(b.report?.practices || '');
    setRepInstructions(b.report?.additionalInstructions || '');
  }, []);

  const loadBooking = useCallback(async () => {
    setLoading(true);
    setError('');
    setAuthRequired(false);
    try {
      const res = await fetch(`/api/consultation/admin/bookings/${recordId}`);
      if (res.status === 401) {
        setAuthRequired(true);
        return;
      }
      const data = (await res.json()) as { booking?: AdminBookingRow; error?: string };
      if (!res.ok || !data.booking) {
        throw new Error(data.error || 'Consultation booking not found.');
      }
      setBooking(data.booking);
      hydrateDrafts(data.booking);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load consultation.');
    } finally {
      setLoading(false);
    }
  }, [recordId, hydrateDrafts]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadBooking();
    }, 0);
    return () => window.clearTimeout(id);
  }, [loadBooking]);

  const handleCopyId = async () => {
    if (!booking?.bookingId) return;
    try {
      await navigator.clipboard.writeText(booking.bookingId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const runAction = async (payload: Record<string, unknown>) => {
    if (!booking) return;
    setWsBusy(true);
    setWsMsg('');
    try {
      const res = await fetch(`/api/consultation/admin/bookings/${booking.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        booking?: AdminBookingRow;
        googleCalendarMessage?: string;
        error?: string;
      };
      if (!res.ok || !data.booking) {
        setWsMsgType('error');
        setWsMsg(data.error || 'Action failed.');
      } else {
        setBooking(data.booking);
        hydrateDrafts(data.booking);
        setWsMsgType('info');
        setWsMsg(data.googleCalendarMessage || 'Changes saved successfully.');
      }
    } finally {
      setWsBusy(false);
    }
  };

  return (
    <div className="admin-shell">
      {sidebarOpen && (
        <div
          className="admin-sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Menu Sidebar (matches AdminDashboard) */}
      <aside
        className={`admin-sidebar${sidebarOpen ? ' is-open' : ''}`}
        aria-label="Admin menu"
      >
        <div className="admin-sidebar-brand">
          <div className="admin-sidebar-brand-inner">
            <Image
              src="/resources/logo.png"
              alt="Shiva Science"
              width={38}
              height={38}
              className="admin-brand-logo"
            />
            <div>
              <div className="admin-brand-title">Shiva Science</div>
              <div className="admin-brand-sub">Admin Console</div>
            </div>
          </div>
          <button
            type="button"
            className="admin-icon-btn admin-sidebar-close"
            aria-label="Close sidebar"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={16} />
          </button>
        </div>

        <p className="admin-sidebar-section-label">Menu</p>
        <nav className="admin-nav" aria-label="Dashboard sections">
          <Link
            href="/admin#consultations"
            className="admin-nav-item is-active"
            aria-current="page"
            onClick={() => setSidebarOpen(false)}
          >
            <MessageSquareHeart size={18} aria-hidden="true" />
            <span>Consultations</span>
          </Link>

          <Link
            href="/admin#enquiries"
            className="admin-nav-item"
            onClick={() => setSidebarOpen(false)}
          >
            <Mail size={18} aria-hidden="true" />
            <span>Enquiries</span>
          </Link>

          <Link
            href="/admin#events"
            className="admin-nav-item"
            onClick={() => setSidebarOpen(false)}
          >
            <Calendar size={18} aria-hidden="true" />
            <span>Events</span>
          </Link>

          <button
            type="button"
            disabled
            aria-disabled="true"
            title="Event bookings are currently disabled"
            className="admin-nav-item is-disabled"
          >
            <Users size={18} aria-hidden="true" />
            <span>Event Bookings</span>
            <span className="admin-nav-disabled-tag">Off</span>
          </button>
        </nav>

        <div className="admin-sidebar-footer">
          <Link href="/consultation" className="admin-btn">
            <ExternalLink size={14} aria-hidden="true" />
            <span>View Live Site</span>
          </Link>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar-inner">
            <div className="admin-brand">
              <button
                type="button"
                className="admin-icon-btn admin-menu-btn"
                aria-label="Open menu"
                aria-expanded={sidebarOpen}
                onClick={() => setSidebarOpen(true)}
              >
                <Menu size={17} />
              </button>
              <div className="admin-brand-text">
                <div className="admin-brand-title">Manage Consultation</div>
                <div className="admin-brand-sub">
                  {booking ? `${booking.fullName} · ${booking.bookingId || 'PENDING'}` : 'Review details, scheduling, report & notes'}
                </div>
              </div>
            </div>

            <div className="admin-topbar-actions">
              <Link href="/admin#consultations" className="admin-btn">
                <ArrowLeft size={13} aria-hidden="true" />
                <span>Back</span>
              </Link>
              <button
                type="button"
                className="admin-btn admin-refresh-btn"
                aria-label="Refresh consultation"
                title="Refresh consultation"
                onClick={() => void loadBooking()}
                disabled={loading}
              >
                <RefreshCw size={13} aria-hidden="true" className={loading ? 'is-spinning' : undefined} />
                <span className="admin-refresh-label">{loading ? 'Refreshing...' : 'Refresh'}</span>
              </button>
            </div>
          </div>
        </header>

        <main className="cm-main">
        {loading ? (
          <div className="cm-state-card">
            <p style={{ margin: 0, color: '#68594a' }}>Loading consultation details…</p>
          </div>
        ) : authRequired ? (
          <div className="cm-state-card">
            <span className="ca-empty-icon" aria-hidden="true"><Lock size={22} /></span>
            <h1 className="cm-state-title">Admin sign-in required</h1>
            <p className="cm-state-desc">
              Please sign in through the Admin Console before viewing or updating this consultation.
            </p>
            <Link href="/admin" className="ca-btn ca-btn--primary" style={{ marginTop: 12 }}>
              Go to Admin Sign-In
            </Link>
          </div>
        ) : error || !booking ? (
          <div className="cm-state-card">
            <h1 className="cm-state-title">Unable to open consultation</h1>
            <p className="cm-state-desc">{error || 'This consultation record could not be found.'}</p>
            <Link href="/admin" className="ca-btn ca-btn--primary" style={{ marginTop: 12 }}>
              Return to Admin Console
            </Link>
          </div>
        ) : (
          <>
            {/* Hero Summary Header */}
            <section className="cm-hero-card">
              <div className="cm-hero-top">
                <div>
                  <div className="ca-id-cell" style={{ marginBottom: 8 }}>
                    <span className="ca-id-chip">{booking.bookingId || 'PENDING'}</span>
                    {booking.bookingId && (
                      <button
                        type="button"
                        className={`ca-copy-icon-btn${copied ? ' is-copied' : ''}`}
                        onClick={() => void handleCopyId()}
                        title={copied ? 'Copied Booking ID' : 'Copy Booking ID'}
                        aria-label={copied ? `Copied ${booking.bookingId}` : `Copy booking ID ${booking.bookingId}`}
                      >
                        {copied ? <Check size={13} /> : <Copy size={13} />}
                      </button>
                    )}
                  </div>
                  <h1 className="cm-title">{booking.fullName}</h1>
                  <p className="cm-subtitle">
                    {booking.email} · {booking.countryCode} {booking.phone} · {booking.country}
                  </p>
                </div>

                <div className="cm-hero-badges">
                  <span className={`ca-badge${booking.paymentStatus === 'confirmed' ? ' ca-badge--ok' : ' ca-badge--warn'}`}>
                    {booking.paymentStatus}
                  </span>
                  <span className="ca-badge">{booking.workflowStage}</span>
                  {booking.deadlineState === 'overdue' && (
                    <span className="ca-badge ca-badge--danger">48h Overdue</span>
                  )}
                </div>
              </div>

              {/* Segmented Pill Tabs */}
              <div className="cm-tabs-row">
                <div className="ca-modal-tabs" role="tablist" aria-label="Manage consultation sections">
                  {(
                    [
                      { id: 'details', label: 'Client Details', icon: User },
                      { id: 'schedule', label: 'Schedule & Meet', icon: CalendarClock },
                      { id: 'report', label: 'Report Editor', icon: FileText },
                      { id: 'notes', label: 'Internal Notes', icon: StickyNote, count: booking.internalNotes.length },
                    ] as Array<{ id: WorkspaceTab; label: string; icon: typeof User; count?: number }>
                  ).map(t => {
                    const Icon = t.icon;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        role="tab"
                        aria-selected={wsTab === t.id}
                        className={`ca-modal-tab${wsTab === t.id ? ' is-active' : ''}`}
                        onClick={() => setWsTab(t.id)}
                      >
                        <Icon size={14} className="ca-modal-tab-icon" aria-hidden="true" />
                        <span>{t.label}</span>
                        {typeof t.count === 'number' && (
                          <span className="ca-modal-tab-count">{t.count}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Feedback Banner */}
            {wsMsg && (
              <div className={`ca-alert ${wsMsgType === 'error' ? 'ca-alert--error' : 'ca-alert--info'}`} role="status">
                {wsMsg}
              </div>
            )}

            {/* Active Tab Content Panel */}
            <section className="cm-panel">
              {wsTab === 'details' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <h2 className="cm-panel-title">Client &amp; Booking Details</h2>
                  <div className="ca-detail-grid cm-detail-grid--3">
                    <div className="ca-detail-box">
                      <div className="ca-detail-label">Client Name</div>
                      <div className="ca-detail-value">{booking.fullName}</div>
                    </div>
                    <div className="ca-detail-box">
                      <div className="ca-detail-label">Email</div>
                      <div className="ca-detail-value">{booking.email}</div>
                    </div>
                    <div className="ca-detail-box">
                      <div className="ca-detail-label">Mobile</div>
                      <div className="ca-detail-value">{booking.countryCode} {booking.phone}</div>
                    </div>
                    <div className="ca-detail-box">
                      <div className="ca-detail-label">Country</div>
                      <div className="ca-detail-value">{booking.country}</div>
                    </div>
                    <div className="ca-detail-box">
                      <div className="ca-detail-label">Category</div>
                      <div className="ca-detail-value">{booking.category}</div>
                    </div>
                    <div className="ca-detail-box">
                      <div className="ca-detail-label">Fee Paid</div>
                      <div className="ca-detail-value">
                        {formatConsultationFee(booking.amount, booking.currency)} {booking.currency}
                      </div>
                    </div>
                    <div className="ca-detail-box">
                      <div className="ca-detail-label">Preferred Language</div>
                      <div className="ca-detail-value">{booking.preferredLanguage || 'English'}</div>
                    </div>
                    <div className="ca-detail-box">
                      <div className="ca-detail-label">Transaction Ref</div>
                      <div className="ca-detail-value" style={{ fontFamily: 'ui-monospace, monospace', fontSize: 12.5 }}>
                        {booking.gatewayPaymentId || booking.gatewayOrderId || '—'}
                      </div>
                    </div>
                    <div className="ca-detail-box">
                      <div className="ca-detail-label">Scheduled (IST)</div>
                      <div className="ca-detail-value">
                        {formatUtcForZone(booking.scheduledStartUtc, 'Asia/Kolkata')}
                      </div>
                    </div>
                  </div>

                  <div className="ca-detail-box">
                    <div className="ca-detail-label">Original Concerns</div>
                    <div className="ca-detail-value" style={{ fontWeight: 400, whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
                      {booking.concerns}
                    </div>
                  </div>

                  {booking.questions && booking.questions.length > 0 && (
                    <div className="ca-detail-box">
                      <div className="ca-detail-label">Submitted Questions</div>
                      <ul style={{ margin: '6px 0 0', paddingLeft: 18, lineHeight: 1.6, fontSize: 13.5, color: '#2b1d10' }}>
                        {booking.questions.map((qItem, idx) => (
                          <li key={idx}>{qItem}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {wsTab === 'schedule' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <h2 className="cm-panel-title">Schedule Appointment &amp; Google Meet</h2>
                  <div className="ca-detail-grid">
                    <div>
                      <label className="ca-money-label" htmlFor="cm-date-ist" style={{ display: 'block', marginBottom: 6 }}>
                        Date &amp; Time (IST)
                      </label>
                      <input
                        id="cm-date-ist"
                        type="datetime-local"
                        className="ca-input"
                        value={schedDateIst}
                        onChange={e => setSchedDateIst(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="ca-money-label" htmlFor="cm-duration" style={{ display: 'block', marginBottom: 6 }}>
                        Calendar Reservation (mins)
                      </label>
                      <input
                        id="cm-duration"
                        type="number"
                        min={15}
                        className="ca-input"
                        value={schedDuration}
                        onChange={e => setSchedDuration(Number(e.target.value))}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="ca-money-label" htmlFor="cm-meet" style={{ display: 'block', marginBottom: 6 }}>
                      Google Meet Link
                    </label>
                    <input
                      id="cm-meet"
                      className="ca-input"
                      value={schedMeetLink}
                      onChange={e => setSchedMeetLink(e.target.value)}
                      placeholder="https://meet.google.com/..."
                    />
                  </div>

                  <div>
                    <label className="ca-money-label" htmlFor="cm-notes" style={{ display: 'block', marginBottom: 6 }}>
                      Additional Instructions (optional)
                    </label>
                    <textarea
                      id="cm-notes"
                      className="ca-textarea"
                      style={{ minHeight: 88 }}
                      value={schedNotes}
                      onChange={e => setSchedNotes(e.target.value)}
                      placeholder="Any preparation instructions sent with the appointment email…"
                    />
                  </div>

                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', paddingTop: 4 }}>
                    <button
                      type="button"
                      className="ca-btn ca-btn--primary"
                      disabled={wsBusy}
                      onClick={() =>
                        void runAction({
                          action: booking.appointmentStatus === 'scheduled' ? 'reschedule' : 'schedule',
                          startDateTimeIst: schedDateIst,
                          reservationDurationMinutes: schedDuration,
                          manualMeetLink: schedMeetLink,
                          instructions: schedNotes,
                        })
                      }
                    >
                      <Calendar size={14} /> Schedule &amp; Generate Google Meet
                    </button>
                    {booking.appointmentStatus !== 'completed' && (
                      <button
                        type="button"
                        className="ca-btn"
                        disabled={wsBusy}
                        onClick={() => void runAction({ action: 'mark_completed' })}
                      >
                        <CheckCircle2 size={14} /> Mark Completed (Start 48h Clock)
                      </button>
                    )}
                  </div>
                </div>
              )}

              {wsTab === 'report' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <h2 className="cm-panel-title">Consultation Report Editor</h2>
                  <div>
                    <label className="ca-money-label" htmlFor="cm-rep-title" style={{ display: 'block', marginBottom: 6 }}>
                      Report Title
                    </label>
                    <input
                      id="cm-rep-title"
                      className="ca-input"
                      value={repTitle}
                      onChange={e => setRepTitle(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="ca-money-label" htmlFor="cm-rep-summary" style={{ display: 'block', marginBottom: 6 }}>
                      Summary
                    </label>
                    <textarea
                      id="cm-rep-summary"
                      className="ca-textarea"
                      style={{ minHeight: 110 }}
                      value={repSummary}
                      onChange={e => setRepSummary(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="ca-money-label" htmlFor="cm-rep-guidance" style={{ display: 'block', marginBottom: 6 }}>
                      Personalised Guidance
                    </label>
                    <textarea
                      id="cm-rep-guidance"
                      className="ca-textarea"
                      style={{ minHeight: 130 }}
                      value={repGuidance}
                      onChange={e => setRepGuidance(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="ca-money-label" htmlFor="cm-rep-practices" style={{ display: 'block', marginBottom: 6 }}>
                      Suggested Spiritual Practices
                    </label>
                    <textarea
                      id="cm-rep-practices"
                      className="ca-textarea"
                      style={{ minHeight: 110 }}
                      value={repPractices}
                      onChange={e => setRepPractices(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="ca-money-label" htmlFor="cm-rep-extra" style={{ display: 'block', marginBottom: 6 }}>
                      Additional Instructions
                    </label>
                    <textarea
                      id="cm-rep-extra"
                      className="ca-textarea"
                      style={{ minHeight: 80 }}
                      value={repInstructions}
                      onChange={e => setRepInstructions(e.target.value)}
                    />
                  </div>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', paddingTop: 4 }}>
                    <button
                      type="button"
                      className="ca-btn"
                      disabled={wsBusy}
                      onClick={() =>
                        void runAction({
                          action: 'save_report',
                          title: repTitle,
                          summary: repSummary,
                          guidance: repGuidance,
                          practices: repPractices,
                          additionalInstructions: repInstructions,
                        })
                      }
                    >
                      Save Draft
                    </button>
                    <button
                      type="button"
                      className="ca-btn ca-btn--primary"
                      disabled={wsBusy}
                      onClick={() =>
                        void runAction({
                          action: 'publish_report',
                          title: repTitle,
                          summary: repSummary,
                          guidance: repGuidance,
                          practices: repPractices,
                          additionalInstructions: repInstructions,
                        })
                      }
                    >
                      <FileCheck2 size={14} /> Publish Report &amp; Notify Client
                    </button>
                  </div>
                </div>
              )}

              {wsTab === 'notes' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <h2 className="cm-panel-title">Private Internal Notes</h2>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    <input
                      className="ca-input"
                      style={{ flex: '1 1 260px' }}
                      value={internalNoteDraft}
                      onChange={e => setInternalNoteDraft(e.target.value)}
                      placeholder="Add private admin-only note…"
                    />
                    <button
                      type="button"
                      className="ca-btn ca-btn--primary"
                      disabled={wsBusy || !internalNoteDraft.trim()}
                      onClick={() => {
                        void runAction({ action: 'add_internal_note', body: internalNoteDraft });
                        setInternalNoteDraft('');
                      }}
                    >
                      Add Note
                    </button>
                  </div>
                  {booking.internalNotes.length === 0 ? (
                    <div className="ca-detail-box" style={{ color: '#7a6248', fontSize: 13.5 }}>
                      No internal notes yet. Notes are never visible to clients.
                    </div>
                  ) : (
                    booking.internalNotes.map(n => (
                      <div key={n.id} className="ca-detail-box">
                        <div className="ca-detail-label">
                          {n.author} · {formatUtcForZone(n.createdAt, 'Asia/Kolkata')} IST
                        </div>
                        <div className="ca-detail-value" style={{ fontWeight: 400, lineHeight: 1.55 }}>
                          {n.body}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </section>
          </>
        )}
      </main>
      </div>
    </div>
  );
}
