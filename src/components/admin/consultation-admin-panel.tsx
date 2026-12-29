'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Calendar,
  CalendarClock,
  CheckCircle2,
  Clock,
  Download,
  FileCheck2,
  IndianRupee,
  Inbox,
  MessageCircle,
  RefreshCw,
  Search,
  Send,
  Settings,
  Users,
  X,
} from 'lucide-react';
import {
  formatConsultationFee,
  formatUtcForZone,
  type ConsultationBooking,
  type ConsultationSettings,
  type ConsultationWorkflowStage,
} from '@/lib/consultation-types';
import '@/styles/consultation-admin.css';

type AdminBookingRow = ConsultationBooking & {
  workflowStage: ConsultationWorkflowStage;
  deadlineState: 'none' | 'on_track' | 'approaching' | 'overdue';
};

interface AdminStats {
  totalBookings: number;
  paidConsultations: number;
  awaitingScheduling: number;
  todaysAppointments: number;
  upcomingConsultations: number;
  completedConsultations: number;
  reportsPending: number;
  reportsApproachingDeadline: number;
  overdueReports: number;
  unansweredFollowUps: number;
  pendingReschedules: number;
  revenueInr: number;
  revenueUsd: number;
}

type WorkspaceTab = 'details' | 'schedule' | 'report' | 'notes';

export default function ConsultationAdminPanel() {
  const [subTab, setSubTab] = useState<'bookings' | 'followups' | 'settings'>('bookings');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [bookings, setBookings] = useState<AdminBookingRow[]>([]);
  const [q, setQ] = useState('');
  const [appointmentFilter, setAppointmentFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Workspace modal
  const [selected, setSelected] = useState<AdminBookingRow | null>(null);
  const [wsTab, setWsTab] = useState<WorkspaceTab>('details');
  const [schedDateIst, setSchedDateIst] = useState('');
  const [schedDuration, setSchedDuration] = useState(60);
  const [schedMeetLink, setSchedMeetLink] = useState('');
  const [schedNotes, setSchedNotes] = useState('');
  const [wsBusy, setWsBusy] = useState(false);
  const [wsMsg, setWsMsg] = useState('');

  const [repTitle, setRepTitle] = useState('Personalised Consultation Report');
  const [repSummary, setRepSummary] = useState('');
  const [repGuidance, setRepGuidance] = useState('');
  const [repPractices, setRepPractices] = useState('');
  const [repInstructions, setRepInstructions] = useState('');
  const [internalNoteDraft, setInternalNoteDraft] = useState('');
  const [adminReplyDrafts, setAdminReplyDrafts] = useState<Record<string, string>>({});

  // Settings / Live Fee
  const [settings, setSettings] = useState<ConsultationSettings | null>(null);
  const [feeInr, setFeeInr] = useState('');
  const [feeUsd, setFeeUsd] = useState('');
  const [savingFee, setSavingFee] = useState(false);
  const [settingsMsg, setSettingsMsg] = useState('');

  // Unified follow-up inbox
  const [inbox, setInbox] = useState<
    Array<{
      bookingRecordId: string;
      bookingId: string;
      clientName: string;
      clientEmail: string;
      thread: ConsultationBooking['followUps'][number];
    }>
  >([]);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const sp = new URLSearchParams();
      if (q.trim()) sp.set('q', q.trim());
      if (appointmentFilter !== 'all') sp.set('appointmentStatus', appointmentFilter);
      const res = await fetch(`/api/consultation/admin/bookings?${sp.toString()}`);
      const data = (await res.json()) as {
        stats?: AdminStats;
        bookings?: AdminBookingRow[];
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || 'Failed to load bookings.');
      setStats(data.stats || null);
      setBookings(data.bookings || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load bookings.');
    } finally {
      setLoading(false);
    }
  }, [q, appointmentFilter]);

  const loadInbox = useCallback(async () => {
    const res = await fetch('/api/consultation/admin/followups');
    if (res.ok) {
      const data = (await res.json()) as { threads?: typeof inbox };
      setInbox(data.threads || []);
    }
  }, []);

  const loadSettings = useCallback(async () => {
    const res = await fetch('/api/consultation/settings');
    if (res.ok) {
      const data = (await res.json()) as { settings?: ConsultationSettings };
      if (data.settings) {
        setSettings(data.settings);
        setFeeInr(String(data.settings.feeInr));
        setFeeUsd(String(data.settings.feeUsd));
      }
    }
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadBookings();
      void loadInbox();
      void loadSettings();
    }, 0);
    return () => window.clearTimeout(id);
  }, [loadBookings, loadInbox, loadSettings]);

  const openWorkspace = (b: AdminBookingRow) => {
    setSelected(b);
    setWsTab('details');
    setWsMsg('');
    setSchedDuration(b.reservationDurationMinutes || 60);
    setSchedMeetLink(b.googleMeetLink || '');
    setSchedNotes(b.appointmentInstructions || '');
    setRepTitle(b.report?.title || 'Personalised Consultation Report');
    setRepSummary(b.report?.summary || '');
    setRepGuidance(b.report?.guidance || '');
    setRepPractices(b.report?.practices || '');
    setRepInstructions(b.report?.additionalInstructions || '');
  };

  const runAction = async (payload: Record<string, unknown>) => {
    if (!selected) return;
    setWsBusy(true);
    setWsMsg('');
    try {
      const res = await fetch(`/api/consultation/admin/bookings/${selected.id}`, {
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
        setWsMsg(data.error || 'Action failed.');
      } else {
        setSelected(data.booking);
        setWsMsg(data.googleCalendarMessage || 'Changes saved successfully.');
        void loadBookings();
        void loadInbox();
      }
    } finally {
      setWsBusy(false);
    }
  };

  const handleAdminReply = async (bookingRecordId: string, threadId: string) => {
    const body = (adminReplyDrafts[threadId] || '').trim();
    if (!body) return;
    setWsBusy(true);
    try {
      const res = await fetch(`/api/consultation/admin/bookings/${bookingRecordId}/followups`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ threadId, body }),
      });
      const data = (await res.json()) as { booking?: AdminBookingRow; error?: string };
      if (res.ok && data.booking) {
        setAdminReplyDrafts(prev => ({ ...prev, [threadId]: '' }));
        if (selected?.id === bookingRecordId) setSelected(data.booking);
        void loadBookings();
        void loadInbox();
      }
    } finally {
      setWsBusy(false);
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSavingFee(true);
    setSettingsMsg('');
    try {
      const res = await fetch('/api/consultation/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          feeInr: Number(feeInr),
          feeUsd: Number(feeUsd),
        }),
      });
      const data = (await res.json()) as { settings?: ConsultationSettings; error?: string };
      if (!res.ok || !data.settings) {
        setSettingsMsg(data.error || 'Could not save settings.');
      } else {
        setSettings(data.settings);
        setSettingsMsg('Consultation fee saved and updated live.');
      }
    } finally {
      setSavingFee(false);
    }
  };

  const handleExportCsv = () => {
    const a = document.createElement('a');
    a.href = '/api/consultation/admin/bookings?format=csv';
    a.download = '';
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  return (
    <div className="ca-root">
      {/* Top Toolbar */}
      <div className="ca-toolbar">
        <div className="ca-tabs" role="tablist" aria-label="Consultation views">
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'bookings'}
            className={`ca-tab${subTab === 'bookings' ? ' is-active' : ''}`}
            onClick={() => setSubTab('bookings')}
          >
            <Calendar size={14} />
            <span>Bookings</span>
            <span className="ca-tab-count">{stats?.totalBookings ?? bookings.length}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'followups'}
            className={`ca-tab${subTab === 'followups' ? ' is-active' : ''}`}
            onClick={() => setSubTab('followups')}
          >
            <MessageCircle size={14} />
            <span>Follow-up Inbox</span>
            <span className="ca-tab-count">{stats?.unansweredFollowUps ?? 0}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'settings'}
            className={`ca-tab${subTab === 'settings' ? ' is-active' : ''}`}
            onClick={() => setSubTab('settings')}
          >
            <Settings size={14} />
            <span>Fee &amp; Integrations</span>
          </button>
        </div>

        <div className="ca-toolbar-actions">
          <button
            type="button"
            className="ca-btn"
            onClick={() => {
              void loadBookings();
              void loadInbox();
              void loadSettings();
            }}
          >
            <RefreshCw size={14} /> Refresh
          </button>
          <button type="button" className="ca-btn" onClick={handleExportCsv}>
            <Download size={14} /> Export CSV
          </button>
        </div>
      </div>

      {/* Live Consultation Fee Bar */}
      {settings && (
        <form onSubmit={handleSaveSettings} className="ca-fee-bar">
          <div className="ca-fee-info">
            <span className="ca-kpi-icon" aria-hidden="true">
              <IndianRupee size={18} />
            </span>
            <div>
              <div className="ca-fee-title">Live Consultation Amount</div>
              <div className="ca-fee-desc">
                Synced immediately across /consultation, checkout, and confirmation receipts.
              </div>
            </div>
          </div>

          <div className="ca-fee-controls">
            <div className="ca-money-field">
              <label className="ca-money-label" htmlFor="ca-fee-inr">INR Fee</label>
              <div className="ca-money-input-wrap">
                <span className="ca-money-prefix">₹</span>
                <input
                  id="ca-fee-inr"
                  type="number"
                  min={1}
                  required
                  className="ca-money-input"
                  value={feeInr}
                  onChange={e => setFeeInr(e.target.value)}
                />
              </div>
            </div>

            <div className="ca-money-field">
              <label className="ca-money-label" htmlFor="ca-fee-usd">USD Fee</label>
              <div className="ca-money-input-wrap">
                <span className="ca-money-prefix">$</span>
                <input
                  id="ca-fee-usd"
                  type="number"
                  min={1}
                  step="0.01"
                  required
                  className="ca-money-input"
                  value={feeUsd}
                  onChange={e => setFeeUsd(e.target.value)}
                />
              </div>
            </div>

            <button
              type="submit"
              className="ca-btn ca-btn--primary"
              disabled={savingFee}
            >
              {savingFee ? 'Saving…' : 'Save Amount'}
            </button>
          </div>

          {settingsMsg && (
            <div className="ca-inline-ok" role="status">
              <CheckCircle2 size={14} />
              <span>{settingsMsg}</span>
            </div>
          )}
        </form>
      )}

      {/* Balanced 4-Card KPI Strip */}
      {stats && (
        <section className="ca-kpi-grid" aria-label="Consultation overview statistics">
          <div className="ca-kpi-card">
            <div>
              <div className="ca-kpi-label">Total Bookings</div>
              <div className="ca-kpi-value">{stats.totalBookings}</div>
              <div className="ca-kpi-sub">
                <span>{stats.paidConsultations} paid</span>
                <span>·</span>
                <span>{stats.completedConsultations} completed</span>
              </div>
            </div>
            <span className="ca-kpi-icon" aria-hidden="true"><Users size={18} /></span>
          </div>

          <div className="ca-kpi-card">
            <div>
              <div className="ca-kpi-label">Awaiting Scheduling</div>
              <div className="ca-kpi-value">{stats.awaitingScheduling}</div>
              <div className="ca-kpi-sub">
                <span>{stats.todaysAppointments} today</span>
                <span>·</span>
                <span>{stats.pendingReschedules} reschedules</span>
              </div>
            </div>
            <span className="ca-kpi-icon" aria-hidden="true"><CalendarClock size={18} /></span>
          </div>

          <div className="ca-kpi-card">
            <div>
              <div className="ca-kpi-label">Reports Pending</div>
              <div className="ca-kpi-value">{stats.reportsPending}</div>
              <div className="ca-kpi-sub">
                <span>{stats.overdueReports} overdue (48h)</span>
                <span>·</span>
                <span>{stats.unansweredFollowUps} unanswered Qs</span>
              </div>
            </div>
            <span className="ca-kpi-icon" aria-hidden="true"><Clock size={18} /></span>
          </div>

          <div className="ca-kpi-card">
            <div>
              <div className="ca-kpi-label">Total Revenue</div>
              <div className="ca-kpi-value">{formatConsultationFee(stats.revenueInr, 'INR')}</div>
              <div className="ca-kpi-sub">
                <span>USD: {formatConsultationFee(stats.revenueUsd, 'USD')}</span>
              </div>
            </div>
            <span className="ca-kpi-icon" aria-hidden="true"><FileCheck2 size={18} /></span>
          </div>
        </section>
      )}

      {error && <div className="ca-alert ca-alert--error">{error}</div>}

      {/* SUBTAB 1: BOOKINGS */}
      {subTab === 'bookings' && (
        <div className="ca-card">
          <div className="ca-card-head">
            <div className="ca-search-wrap">
              <Search size={15} className="ca-search-icon" aria-hidden="true" />
              <input
                className="ca-input ca-search-input"
                value={q}
                onChange={e => setQ(e.target.value)}
                placeholder="Search Booking ID, client name, email or country…"
              />
            </div>

            <div className="ca-filter-pills" role="group" aria-label="Filter appointments">
              {[
                { key: 'all', label: 'All' },
                { key: 'awaiting_scheduling', label: 'Awaiting' },
                { key: 'scheduled', label: 'Scheduled' },
                { key: 'completed', label: 'Completed' },
              ].map(item => (
                <button
                  key={item.key}
                  type="button"
                  className={`ca-filter-pill${appointmentFilter === item.key ? ' is-active' : ''}`}
                  onClick={() => setAppointmentFilter(item.key)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="ca-table-wrap">
            {loading ? (
              <div className="ca-empty">
                <p>Loading consultations…</p>
              </div>
            ) : bookings.length === 0 ? (
              <div className="ca-empty">
                <span className="ca-empty-icon" aria-hidden="true"><Inbox size={22} /></span>
                <h4>No consultation bookings yet</h4>
                <p>
                  New paid bookings from /consultation will appear here for scheduling, reports, and follow-up replies.
                </p>
              </div>
            ) : (
              <table className="ca-table">
                <thead>
                  <tr>
                    <th>Booking ID</th>
                    <th>Client</th>
                    <th>Category</th>
                    <th>Fee</th>
                    <th>Payment</th>
                    <th>Stage</th>
                    <th>Appointment (IST)</th>
                    <th style={{ textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {bookings.map(b => (
                    <tr key={b.id}>
                      <td>
                        <span className="ca-id-chip">{b.bookingId || 'PENDING'}</span>
                      </td>
                      <td>
                        <div className="ca-client-name">{b.fullName}</div>
                        <div className="ca-client-meta">{b.email} · {b.country}</div>
                      </td>
                      <td>{b.category}</td>
                      <td style={{ fontWeight: 600 }}>
                        {formatConsultationFee(b.amount, b.currency)}
                      </td>
                      <td>
                        <span className={`ca-badge${b.paymentStatus === 'confirmed' ? ' ca-badge--ok' : ' ca-badge--warn'}`}>
                          {b.paymentStatus}
                        </span>
                      </td>
                      <td>
                        <span className="ca-badge">{b.workflowStage}</span>
                        {b.deadlineState === 'overdue' && (
                          <span className="ca-badge ca-badge--danger" style={{ marginLeft: 6 }}>
                            48h Overdue
                          </span>
                        )}
                      </td>
                      <td style={{ color: '#6b5236', fontSize: 12.5 }}>
                        {formatUtcForZone(b.scheduledStartUtc, 'Asia/Kolkata')}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className="ca-btn ca-btn--sm"
                          onClick={() => openWorkspace(b)}
                        >
                          Manage
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* SUBTAB 2: UNIFIED FOLLOW-UP INBOX */}
      {subTab === 'followups' && (
        <div className="ca-card">
          {inbox.length === 0 ? (
            <div className="ca-empty">
              <span className="ca-empty-icon" aria-hidden="true"><MessageCircle size={22} /></span>
              <h4>No follow-up questions yet</h4>
              <p>Client questions submitted after consultations will appear here in one unified inbox.</p>
            </div>
          ) : (
            inbox.map(item => (
              <div key={item.thread.id} className="ca-thread">
                <div className="ca-thread-head">
                  <div>
                    <div className="ca-client-name">{item.thread.subject}</div>
                    <div className="ca-client-meta">
                      {item.clientName} ({item.bookingId}) · {item.clientEmail}
                    </div>
                  </div>
                  <span className={`ca-badge${item.thread.status === 'answered' ? ' ca-badge--ok' : ' ca-badge--warn'}`}>
                    {item.thread.status}
                  </span>
                </div>
                {item.thread.messages.map(msg => (
                  <div
                    key={msg.id}
                    className={`ca-thread-msg${msg.sender === 'admin' ? ' is-admin' : ''}`}
                  >
                    <div className="ca-client-meta" style={{ marginBottom: 4 }}>
                      <strong>{msg.senderName}</strong> · {formatUtcForZone(msg.createdAt, 'Asia/Kolkata')} IST
                    </div>
                    <div style={{ fontSize: 13.5, lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>{msg.body}</div>
                  </div>
                ))}
                <div className="ca-thread-reply">
                  <input
                    className="ca-input"
                    value={adminReplyDrafts[item.thread.id] || ''}
                    onChange={e =>
                      setAdminReplyDrafts(prev => ({ ...prev, [item.thread.id]: e.target.value }))
                    }
                    placeholder="Write official reply to publish & notify client…"
                  />
                  <button
                    type="button"
                    className="ca-btn ca-btn--primary"
                    disabled={wsBusy}
                    onClick={() => void handleAdminReply(item.bookingRecordId, item.thread.id)}
                  >
                    <Send size={14} /> Reply
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* SUBTAB 3: SETTINGS & INTEGRATIONS */}
      {subTab === 'settings' && settings && (
        <div className="ca-settings-grid">
          <div className="ca-settings-card">
            <h3 className="ca-settings-title">Consultation Fee Configuration</h3>
            <p className="ca-settings-sub">
              Maintain independent INR and USD pricing. Changes apply immediately to /consultation.
            </p>
            <form onSubmit={handleSaveSettings} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="ca-detail-grid">
                <div>
                  <label className="ca-money-label" htmlFor="st-inr" style={{ display: 'block', marginBottom: 5 }}>
                    INR Fee (India / Razorpay)
                  </label>
                  <input
                    id="st-inr"
                    type="number"
                    min={1}
                    required
                    className="ca-input"
                    value={feeInr}
                    onChange={e => setFeeInr(e.target.value)}
                  />
                </div>
                <div>
                  <label className="ca-money-label" htmlFor="st-usd" style={{ display: 'block', marginBottom: 5 }}>
                    USD Fee (International / PayPal)
                  </label>
                  <input
                    id="st-usd"
                    type="number"
                    min={1}
                    step="0.01"
                    required
                    className="ca-input"
                    value={feeUsd}
                    onChange={e => setFeeUsd(e.target.value)}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <button type="submit" className="ca-btn ca-btn--primary" disabled={savingFee}>
                  {savingFee ? 'Saving…' : 'Save Pricing'}
                </button>
                {settingsMsg && (
                  <span style={{ fontSize: 12.5, color: '#245c23', fontWeight: 500 }}>{settingsMsg}</span>
                )}
              </div>
            </form>
          </div>

          <div className="ca-settings-card">
            <h3 className="ca-settings-title">Connected Server Integrations</h3>
            <p className="ca-settings-sub">
              Configured securely via server environment variables in .env.local.
            </p>
            <div className="ca-integration-list">
              {[
                { label: 'Razorpay (INR Payments)', ok: settings.integrations.razorpayConfigured, fallback: 'Test mode' },
                { label: 'PayPal (USD Payments)', ok: settings.integrations.paypalConfigured, fallback: 'Test mode' },
                { label: 'Google Calendar & Meet', ok: settings.integrations.googleCalendarConfigured, fallback: 'Manual link mode' },
                { label: 'Transactional Email (Resend)', ok: settings.integrations.emailConfigured, fallback: 'Local outbox' },
              ].map(row => (
                <div key={row.label} className="ca-integration-row">
                  <span style={{ fontWeight: 500 }}>{row.label}</span>
                  <span className={`ca-badge${row.ok ? ' ca-badge--ok' : ' ca-badge--warn'}`}>
                    {row.ok ? 'Connected' : row.fallback}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TABBED WORKSPACE MODAL */}
      {selected && (
        <div className="ca-modal-backdrop" onClick={() => setSelected(null)}>
          <div className="ca-modal" onClick={e => e.stopPropagation()}>
            <div className="ca-modal-head">
              <div>
                <span className="ca-id-chip" style={{ marginBottom: 4 }}>{selected.bookingId || 'PENDING'}</span>
                <h2 className="ca-modal-title">{selected.fullName}</h2>
              </div>
              <button
                type="button"
                className="ca-btn ca-btn--sm"
                aria-label="Close workspace"
                onClick={() => setSelected(null)}
              >
                <X size={16} />
              </button>
            </div>

            <div className="ca-modal-tabs" role="tablist">
              {(
                [
                  { id: 'details', label: 'Client Details' },
                  { id: 'schedule', label: 'Schedule & Meet' },
                  { id: 'report', label: 'Report Editor' },
                  { id: 'notes', label: `Internal Notes (${selected.internalNotes.length})` },
                ] as const
              ).map(t => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={wsTab === t.id}
                  className={`ca-modal-tab${wsTab === t.id ? ' is-active' : ''}`}
                  onClick={() => setWsTab(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="ca-modal-body">
              {wsMsg && (
                <div className="ca-alert ca-alert--info" style={{ marginBottom: 14 }}>
                  {wsMsg}
                </div>
              )}

              {wsTab === 'details' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div className="ca-detail-grid">
                    <div className="ca-detail-box">
                      <div className="ca-detail-label">Email</div>
                      <div className="ca-detail-value">{selected.email}</div>
                    </div>
                    <div className="ca-detail-box">
                      <div className="ca-detail-label">Mobile</div>
                      <div className="ca-detail-value">{selected.countryCode} {selected.phone}</div>
                    </div>
                    <div className="ca-detail-box">
                      <div className="ca-detail-label">Category</div>
                      <div className="ca-detail-value">{selected.category}</div>
                    </div>
                    <div className="ca-detail-box">
                      <div className="ca-detail-label">Workflow Stage</div>
                      <div className="ca-detail-value">{selected.workflowStage}</div>
                    </div>
                  </div>
                  <div className="ca-detail-box">
                    <div className="ca-detail-label">Original Concerns</div>
                    <div className="ca-detail-value" style={{ fontWeight: 400, whiteSpace: 'pre-wrap', lineHeight: 1.55 }}>
                      {selected.concerns}
                    </div>
                  </div>
                </div>
              )}

              {wsTab === 'schedule' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div className="ca-detail-grid">
                    <div>
                      <label className="ca-money-label" style={{ display: 'block', marginBottom: 5 }}>
                        Date &amp; Time (IST)
                      </label>
                      <input
                        type="datetime-local"
                        className="ca-input"
                        value={schedDateIst}
                        onChange={e => setSchedDateIst(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="ca-money-label" style={{ display: 'block', marginBottom: 5 }}>
                        Calendar Reservation (mins)
                      </label>
                      <input
                        type="number"
                        min={15}
                        className="ca-input"
                        value={schedDuration}
                        onChange={e => setSchedDuration(Number(e.target.value))}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="ca-money-label" style={{ display: 'block', marginBottom: 5 }}>
                      Google Meet Link
                    </label>
                    <input
                      className="ca-input"
                      value={schedMeetLink}
                      onChange={e => setSchedMeetLink(e.target.value)}
                      placeholder="https://meet.google.com/..."
                    />
                  </div>
                  <div>
                    <label className="ca-money-label" style={{ display: 'block', marginBottom: 5 }}>
                      Additional Instructions (optional)
                    </label>
                    <input
                      className="ca-input"
                      value={schedNotes}
                      onChange={e => setSchedNotes(e.target.value)}
                    />
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', paddingTop: 4 }}>
                    <button
                      type="button"
                      className="ca-btn ca-btn--primary"
                      disabled={wsBusy}
                      onClick={() =>
                        void runAction({
                          action: selected.appointmentStatus === 'scheduled' ? 'reschedule' : 'schedule',
                          startDateTimeIst: schedDateIst,
                          reservationDurationMinutes: schedDuration,
                          manualMeetLink: schedMeetLink,
                          instructions: schedNotes,
                        })
                      }
                    >
                      <Calendar size={14} /> Schedule &amp; Generate Google Meet
                    </button>
                    {selected.appointmentStatus !== 'completed' && (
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
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div>
                    <label className="ca-money-label" style={{ display: 'block', marginBottom: 5 }}>Report Title</label>
                    <input className="ca-input" value={repTitle} onChange={e => setRepTitle(e.target.value)} />
                  </div>
                  <div>
                    <label className="ca-money-label" style={{ display: 'block', marginBottom: 5 }}>Summary</label>
                    <textarea className="ca-textarea" value={repSummary} onChange={e => setRepSummary(e.target.value)} />
                  </div>
                  <div>
                    <label className="ca-money-label" style={{ display: 'block', marginBottom: 5 }}>Personalised Guidance</label>
                    <textarea className="ca-textarea" value={repGuidance} onChange={e => setRepGuidance(e.target.value)} />
                  </div>
                  <div>
                    <label className="ca-money-label" style={{ display: 'block', marginBottom: 5 }}>Suggested Spiritual Practices</label>
                    <textarea className="ca-textarea" value={repPractices} onChange={e => setRepPractices(e.target.value)} />
                  </div>
                  <div>
                    <label className="ca-money-label" style={{ display: 'block', marginBottom: 5 }}>Additional Instructions</label>
                    <textarea className="ca-textarea" style={{ minHeight: 60 }} value={repInstructions} onChange={e => setRepInstructions(e.target.value)} />
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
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
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input
                      className="ca-input"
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
                  {selected.internalNotes.length === 0 ? (
                    <div className="ca-detail-box" style={{ color: '#7a6248', fontSize: 13 }}>
                      No internal notes yet. Notes are never visible to clients.
                    </div>
                  ) : (
                    selected.internalNotes.map(n => (
                      <div key={n.id} className="ca-detail-box">
                        <div className="ca-detail-label">
                          {n.author} · {formatUtcForZone(n.createdAt, 'Asia/Kolkata')} IST
                        </div>
                        <div className="ca-detail-value" style={{ fontWeight: 400 }}>{n.body}</div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
