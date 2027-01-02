'use client';

import { useState, type FormEvent } from 'react';
import {
  Calendar,
  CalendarPlus,
  Clock,
  Download,
  ExternalLink,
  FileCheck2,
  FileText,
  LogOut,
  MessageCircle,
  RefreshCw,
  Send,
  User,
  Video,
  X,
} from 'lucide-react';
import {
  formatBytes,
  formatConsultationFee,
  formatUtcForZone,
  WORKFLOW_STAGES,
  type PublicClientBooking,
} from '@/lib/consultation-types';

type DashboardTab =
  | 'overview'
  | 'appointment'
  | 'details'
  | 'documents'
  | 'report'
  | 'followups';

interface ClientDashboardProps {
  booking: PublicClientBooking;
  signedUrls: Record<string, string>;
  onBookingUpdated: (updated: PublicClientBooking) => void;
  onLogout: () => void;
}

function buildIcsCalendarUrl(booking: PublicClientBooking): string | null {
  if (!booking.scheduledStartUtc || !booking.scheduledEndUtc) return null;
  const toIcs = (iso: string) => iso.replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Shiva Science//Consultation//EN',
    'BEGIN:VEVENT',
    `UID:${booking.bookingId || booking.id}@shivascience.com`,
    `DTSTART:${toIcs(booking.scheduledStartUtc)}`,
    `DTEND:${toIcs(booking.scheduledEndUtc)}`,
    `SUMMARY:Shiva Science Online Consultation (${booking.bookingId})`,
    `DESCRIPTION:${booking.googleMeetLink ? `Join Google Meet: ${booking.googleMeetLink}` : 'Private online consultation.'}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(lines)}`;
}

export default function ClientDashboard({
  booking,
  signedUrls,
  onBookingUpdated,
  onLogout,
}: ClientDashboardProps) {
  const [tab, setTab] = useState<DashboardTab>('overview');
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [rsReason, setRsReason] = useState('');
  const [rsDate, setRsDate] = useState('');
  const [rsTime, setRsTime] = useState('');
  const [rsBusy, setRsBusy] = useState(false);
  const [rsMessage, setRsMessage] = useState('');

  const [newSubject, setNewSubject] = useState('');
  const [newQuestion, setNewQuestion] = useState('');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [fuBusy, setFuBusy] = useState(false);
  const [fuError, setFuError] = useState('');

  const localTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const stageIdx = WORKFLOW_STAGES.indexOf(booking.workflowStage);
  const icsUrl = buildIcsCalendarUrl(booking);

  const handleSubmitReschedule = async (e: FormEvent) => {
    e.preventDefault();
    setRsMessage('');
    setRsBusy(true);
    try {
      const res = await fetch('/api/consultation/portal/reschedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reason: rsReason,
          preferredDate: rsDate,
          preferredTime: rsTime,
        }),
      });
      const data = (await res.json()) as { booking?: PublicClientBooking; error?: string };
      if (!res.ok || !data.booking) {
        setRsMessage(data.error || 'Unable to submit request.');
      } else {
        onBookingUpdated(data.booking);
        setRsReason('');
        setRsDate('');
        setRsTime('');
        setRescheduleOpen(false);
      }
    } finally {
      setRsBusy(false);
    }
  };

  const handlePostFollowUp = async (threadId?: string, subject?: string, text?: string) => {
    const bodyText = (text ?? newQuestion).trim();
    if (bodyText.length < 3) {
      setFuError('Please enter your follow-up question.');
      return;
    }
    setFuError('');
    setFuBusy(true);
    try {
      const res = await fetch('/api/consultation/portal/followups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          threadId,
          subject: subject || newSubject || 'Follow-up Question',
          body: bodyText,
        }),
      });
      const data = (await res.json()) as { booking?: PublicClientBooking; error?: string };
      if (!res.ok || !data.booking) {
        setFuError(data.error || 'Unable to post your question.');
      } else {
        onBookingUpdated(data.booking);
        if (threadId) {
          setReplyDrafts(prev => ({ ...prev, [threadId]: '' }));
        } else {
          setNewSubject('');
          setNewQuestion('');
        }
      }
    } finally {
      setFuBusy(false);
    }
  };

  return (
    <div className="cp-dash-wrap">
      <div className="cp-dash-head">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h3 style={{ fontFamily: 'var(--cp-font-heading)', fontSize: 28, fontWeight: 400, margin: 0 }}>
              {booking.fullName}
            </h3>
            <span className="cp-badge cp-badge--ok">
              {booking.workflowStage}
            </span>
          </div>
          <div className="cp-dash-meta">
            <span><strong>Booking ID:</strong> {booking.bookingId}</span>
            <span><strong>Booked:</strong> {formatUtcForZone(booking.paidAt || booking.createdAt, localTz)}</span>
            <span><strong>Payment:</strong> {booking.paymentStatus} ({formatConsultationFee(booking.amount, booking.currency)})</span>
          </div>
        </div>
        <button type="button" className="cp-btn cp-btn--secondary" onClick={onLogout}>
          <LogOut size={15} /> Sign Out
        </button>
      </div>

      <div className="cp-dash-timeline" aria-label="Consultation progress">
        {WORKFLOW_STAGES.map((stage, i) => (
          <span
            key={stage}
            className={`cp-dash-stage${i < stageIdx ? ' is-done' : ''}${i === stageIdx ? ' is-current' : ''}`}
          >
            {stage}
          </span>
        ))}
      </div>

      <div className="cp-dash-tabs" role="tablist">
        {(
          [
            { id: 'overview', label: 'Overview', icon: Clock },
            { id: 'appointment', label: 'Appointment', icon: Calendar },
            { id: 'details', label: 'My Details', icon: User },
            { id: 'documents', label: 'Documents', icon: FileText },
            { id: 'report', label: 'Report', icon: FileCheck2 },
            { id: 'followups', label: `Follow-ups (${booking.followUps.length})`, icon: MessageCircle },
          ] as const
        ).map(item => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              className={`cp-dash-tab${tab === item.id ? ' is-active' : ''}`}
              onClick={() => setTab(item.id)}
            >
              <Icon size={15} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      <div className="cp-dash-body">
        {tab === 'overview' && (
          <div>
            <div className="cp-dash-cards">
              <div className="cp-stat-card">
                <div className="cp-stat-label">Appointment Status</div>
                <div className="cp-stat-value">
                  {booking.appointmentStatus === 'awaiting_scheduling'
                    ? 'Awaiting Scheduling'
                    : booking.appointmentStatus === 'scheduled'
                      ? 'Scheduled'
                      : 'Completed'}
                </div>
              </div>
              <div className="cp-stat-card">
                <div className="cp-stat-label">Report Availability</div>
                <div className="cp-stat-value">
                  {booking.reportStatus === 'published' ? 'Available' : 'In Preparation'}
                </div>
              </div>
              <div className="cp-stat-card">
                <div className="cp-stat-label">Follow-up Replies</div>
                <div className="cp-stat-value">{booking.unreadReplies} Active</div>
              </div>
            </div>

            {booking.scheduledStartUtc && booking.appointmentStatus === 'scheduled' && (
              <div className="cp-summary-box" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
                <div>
                  <div className="cp-stat-label">Upcoming Appointment ({localTz})</div>
                  <div style={{ fontSize: 16, fontWeight: 600 }}>
                    {formatUtcForZone(booking.scheduledStartUtc, localTz)}
                  </div>
                </div>
                {booking.googleMeetLink && (
                  <a
                    href={booking.googleMeetLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="cp-btn cp-btn--primary"
                  >
                    <Video size={15} /> Join Google Meet
                  </a>
                )}
              </div>
            )}

            <div className="cp-summary-box">
              <div className="cp-stat-label" style={{ marginBottom: 8 }}>Next Step</div>
              <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.6, color: '#392519' }}>
                {booking.appointmentStatus === 'awaiting_scheduling'
                  ? 'Our team is reviewing your consultation details and will schedule your Google Meet session soon. You will receive an email notification once scheduled.'
                  : booking.appointmentStatus === 'scheduled'
                    ? 'Please join your private Google Meet session at the scheduled time using the link in the Appointment tab.'
                    : booking.reportStatus !== 'published'
                      ? 'Your consultation is complete. Your personalised written report is being prepared and will be published within 48 hours.'
                      : 'Your personalised report is ready. You may submit unlimited follow-up questions anytime in the Follow-ups tab.'}
              </p>
            </div>
          </div>
        )}

        {tab === 'appointment' && (
          <div>
            {booking.appointmentStatus === 'awaiting_scheduling' || !booking.scheduledStartUtc ? (
              <div className="cp-summary-box" style={{ textAlign: 'center', padding: 36 }}>
                <Clock size={28} style={{ color: '#b58a46', marginBottom: 10 }} />
                <h4 style={{ fontFamily: 'var(--cp-font-heading)', fontSize: 23, fontWeight: 400, margin: '0 0 8px' }}>
                  Awaiting Scheduling
                </h4>
                <p style={{ margin: 0, fontSize: 14, color: '#68594A', maxWidth: 460, marginInline: 'auto' }}>
                  The Shiva Science team will review your booking and notify you once your appointment date, time and Google Meet link are confirmed.
                </p>
              </div>
            ) : (
              <div className="cp-summary-box">
                <div className="cp-summary-row">
                  <span>Scheduled Date &amp; Time</span>
                  <strong>{formatUtcForZone(booking.scheduledStartUtc, localTz)}</strong>
                </div>
                <div className="cp-summary-row">
                  <span>Your Timezone</span>
                  <strong>{localTz}</strong>
                </div>
                <div className="cp-summary-row">
                  <span>Meeting Platform</span>
                  <strong>Google Meet (Private Session)</strong>
                </div>
                {booking.appointmentInstructions && (
                  <div className="cp-summary-row">
                    <span>Instructions</span>
                    <strong>{booking.appointmentInstructions}</strong>
                  </div>
                )}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 18 }}>
                  {booking.googleMeetLink && (
                    <a
                      href={booking.googleMeetLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="cp-btn cp-btn--primary"
                    >
                      <Video size={15} /> Join Consultation <ExternalLink size={14} />
                    </a>
                  )}
                  {icsUrl && (
                    <a
                      href={icsUrl}
                      download={`consultation-${booking.bookingId}.ics`}
                      className="cp-btn cp-btn--secondary"
                    >
                      <CalendarPlus size={15} /> Add to Calendar
                    </a>
                  )}
                  {booking.appointmentStatus === 'scheduled' && (
                    <button
                      type="button"
                      className="cp-btn cp-btn--secondary"
                      onClick={() => setRescheduleOpen(true)}
                    >
                      <RefreshCw size={15} /> Request Reschedule
                    </button>
                  )}
                </div>
              </div>
            )}

            {booking.rescheduleRequests.length > 0 && (
              <div style={{ marginTop: 20 }}>
                <h4 style={{ fontFamily: 'var(--cp-font-heading)', fontSize: 20, fontWeight: 400, margin: '0 0 10px' }}>
                  Rescheduling History
                </h4>
                {booking.rescheduleRequests.map(req => (
                  <div key={req.id} className="cp-summary-box">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <strong style={{ fontSize: 14 }}>Preferred: {req.preferredDate || 'Flexible'} {req.preferredTime}</strong>
                      <span className={`cp-badge${req.status === 'approved' ? ' cp-badge--ok' : req.status === 'pending' ? ' cp-badge--warn' : ''}`}>
                        {req.status}
                      </span>
                    </div>
                    <p style={{ margin: 0, fontSize: 13.5, color: '#68594A' }}>{req.reason}</p>
                    {req.adminNote && (
                      <p style={{ margin: '6px 0 0', fontSize: 13, color: '#392519' }}>
                        <strong>Team Note:</strong> {req.adminNote}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'details' && (
          <div className="cp-summary-box">
            <div className="cp-summary-row"><span>Full Name</span><strong>{booking.fullName}</strong></div>
            <div className="cp-summary-row"><span>Email</span><strong>{booking.email}</strong></div>
            <div className="cp-summary-row"><span>Mobile</span><strong>{booking.countryCode} {booking.phone}</strong></div>
            <div className="cp-summary-row"><span>Country</span><strong>{booking.country}</strong></div>
            <div className="cp-summary-row"><span>Preferred Language</span><strong>{booking.preferredLanguage}</strong></div>
            <div className="cp-summary-row"><span>Category</span><strong>{booking.category}</strong></div>
            <div style={{ paddingTop: 14, borderTop: '1px solid #e5d8c4', marginTop: 10 }}>
              <div className="cp-stat-label">Original Concerns</div>
              <p style={{ margin: '6px 0 0', fontSize: 14, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                {booking.concerns}
              </p>
            </div>
            {booking.questions.length > 0 && (
              <div style={{ paddingTop: 14, borderTop: '1px solid #e5d8c4', marginTop: 14 }}>
                <div className="cp-stat-label">Submitted Questions</div>
                <ol style={{ margin: '6px 0 0', paddingLeft: 18, fontSize: 14, lineHeight: 1.6 }}>
                  {booking.questions.map((q, i) => <li key={i}>{q}</li>)}
                </ol>
              </div>
            )}
          </div>
        )}

        {tab === 'documents' && (
          <div>
            {booking.documents.length === 0 ? (
              <div className="cp-summary-box" style={{ textAlign: 'center', color: '#68594A' }}>
                No supporting documents were uploaded for this consultation.
              </div>
            ) : (
              booking.documents.map(doc => (
                <div key={doc.id} className="cp-file-item">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <FileText size={16} style={{ color: '#926329' }} />
                    <div>
                      <div style={{ fontWeight: 500 }}>{doc.originalName}</div>
                      <div style={{ fontSize: 12, color: '#68594A' }}>{formatBytes(doc.sizeBytes)}</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    {signedUrls[doc.id] && (
                      <>
                        <a
                          href={`${signedUrls[doc.id]}&preview=1`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="cp-btn cp-btn--secondary"
                          style={{ minHeight: 36, padding: '6px 12px', fontSize: 12.5 }}
                        >
                          Preview
                        </a>
                        <a
                          href={signedUrls[doc.id]}
                          className="cp-btn cp-btn--primary"
                          style={{ minHeight: 36, padding: '6px 12px', fontSize: 12.5 }}
                        >
                          <Download size={13} /> Download
                        </a>
                      </>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'report' && (
          <div>
            {booking.reportStatus !== 'published' || !booking.report ? (
              <div className="cp-summary-box" style={{ textAlign: 'center', padding: 36 }}>
                <FileCheck2 size={28} style={{ color: '#b58a46', marginBottom: 10 }} />
                <h4 style={{ fontFamily: 'var(--cp-font-heading)', fontSize: 23, fontWeight: 400, margin: '0 0 8px' }}>
                  Your consultation report is currently being prepared.
                </h4>
                <p style={{ margin: 0, fontSize: 14, color: '#68594A' }}>
                  Reports are published within 48 hours after completion of your consultation.
                </p>
              </div>
            ) : (
              <div className="cp-summary-box">
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
                  <div>
                    <h4 style={{ fontFamily: 'var(--cp-font-heading)', fontSize: 25, fontWeight: 400, margin: 0 }}>
                      {booking.report.title}
                    </h4>
                    <div style={{ fontSize: 12.5, color: '#68594A', marginTop: 4 }}>
                      Published: {formatUtcForZone(booking.report.publishedAt, localTz)}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="cp-btn cp-btn--secondary"
                    onClick={() => window.print()}
                  >
                    <Download size={15} /> Print / Save PDF
                  </button>
                </div>

                {booking.report.summary && (
                  <div style={{ marginBottom: 16 }}>
                    <div className="cp-stat-label">Consultation Summary</div>
                    <p style={{ margin: '6px 0 0', fontSize: 14.5, lineHeight: 1.65, whiteSpace: 'pre-wrap' }}>
                      {booking.report.summary}
                    </p>
                  </div>
                )}
                {booking.report.guidance && (
                  <div style={{ marginBottom: 16 }}>
                    <div className="cp-stat-label">Personalised Guidance</div>
                    <p style={{ margin: '6px 0 0', fontSize: 14.5, lineHeight: 1.65, whiteSpace: 'pre-wrap' }}>
                      {booking.report.guidance}
                    </p>
                  </div>
                )}
                {booking.report.practices && (
                  <div style={{ marginBottom: 16 }}>
                    <div className="cp-stat-label">Suggested Spiritual Practices</div>
                    <p style={{ margin: '6px 0 0', fontSize: 14.5, lineHeight: 1.65, whiteSpace: 'pre-wrap' }}>
                      {booking.report.practices}
                    </p>
                  </div>
                )}
                {booking.report.additionalInstructions && (
                  <div style={{ marginBottom: 16 }}>
                    <div className="cp-stat-label">Additional Instructions</div>
                    <p style={{ margin: '6px 0 0', fontSize: 14.5, lineHeight: 1.65, whiteSpace: 'pre-wrap' }}>
                      {booking.report.additionalInstructions}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {tab === 'followups' && (
          <div>
            <div className="cp-summary-box">
              <div className="cp-stat-label" style={{ marginBottom: 10 }}>
                Ask a New Follow-up Question (Unlimited)
              </div>
              {fuError && (
                <div className="cp-alert cp-alert--error">{fuError}</div>
              )}
              <div className="cp-field">
                <input
                  className="cp-input"
                  value={newSubject}
                  onChange={e => setNewSubject(e.target.value)}
                  placeholder="Subject (optional)"
                />
              </div>
              <div className="cp-field">
                <textarea
                  className="cp-textarea"
                  value={newQuestion}
                  onChange={e => setNewQuestion(e.target.value)}
                  placeholder="Write your follow-up question related to your consultation…"
                />
              </div>
              <button
                type="button"
                className="cp-btn cp-btn--primary"
                disabled={fuBusy}
                onClick={() => handlePostFollowUp()}
              >
                <Send size={14} /> {fuBusy ? 'Submitting…' : 'Submit Question'}
              </button>
            </div>

            {booking.followUps.map(thread => (
              <div key={thread.id} className="cp-thread">
                <div className="cp-thread-head">
                  <strong style={{ fontSize: 14 }}>{thread.subject}</strong>
                  <span className={`cp-badge${thread.status === 'answered' ? ' cp-badge--ok' : ' cp-badge--warn'}`}>
                    {thread.status === 'answered' ? 'Replied' : 'Awaiting Reply'}
                  </span>
                </div>
                {thread.messages.map(msg => (
                  <div
                    key={msg.id}
                    className={`cp-msg${msg.sender === 'admin' ? ' cp-msg--admin' : ''}`}
                  >
                    <div className="cp-msg-meta">
                      <strong>{msg.sender === 'admin' ? 'Shiva Science Team' : 'You'}</strong> ·{' '}
                      {formatUtcForZone(msg.createdAt, localTz)}
                    </div>
                    <p className="cp-msg-body">{msg.body}</p>
                  </div>
                ))}
                <div style={{ padding: 12, background: '#fffdf9', display: 'flex', gap: 8 }}>
                  <input
                    className="cp-input"
                    value={replyDrafts[thread.id] || ''}
                    onChange={e => setReplyDrafts(prev => ({ ...prev, [thread.id]: e.target.value }))}
                    placeholder="Continue this conversation thread…"
                  />
                  <button
                    type="button"
                    className="cp-btn cp-btn--secondary"
                    disabled={fuBusy}
                    onClick={() =>
                      handlePostFollowUp(thread.id, thread.subject, replyDrafts[thread.id] || '')
                    }
                  >
                    Reply
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {rescheduleOpen && (
        <div className="cp-modal-backdrop" onClick={() => setRescheduleOpen(false)}>
          <div className="cp-modal" style={{ maxWidth: 520 }} onClick={e => e.stopPropagation()}>
            <div className="cp-modal-head">
              <h3 className="cp-modal-title">Request Reschedule</h3>
              <button
                type="button"
                className="cp-modal-close"
                aria-label="Close"
                onClick={() => setRescheduleOpen(false)}
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSubmitReschedule}>
              <div className="cp-modal-body">
                {rsMessage && <div className="cp-alert cp-alert--error">{rsMessage}</div>}
                <div className="cp-summary-box">
                  <div style={{ fontSize: 12.5, color: '#68594A' }}>Current Appointment</div>
                  <strong>{formatUtcForZone(booking.scheduledStartUtc, localTz)} ({localTz})</strong>
                </div>
                <div className="cp-field">
                  <label className="cp-label">Reason for Rescheduling *</label>
                  <textarea
                    className="cp-textarea"
                    required
                    value={rsReason}
                    onChange={e => setRsReason(e.target.value)}
                    placeholder="Briefly explain why you need to reschedule."
                  />
                </div>
                <div className="cp-form-row">
                  <div className="cp-field">
                    <label className="cp-label">Preferred Date (optional)</label>
                    <input
                      type="date"
                      className="cp-input"
                      value={rsDate}
                      onChange={e => setRsDate(e.target.value)}
                    />
                  </div>
                  <div className="cp-field">
                    <label className="cp-label">Preferred Time (optional)</label>
                    <input
                      type="time"
                      className="cp-input"
                      value={rsTime}
                      onChange={e => setRsTime(e.target.value)}
                    />
                  </div>
                </div>
              </div>
              <div className="cp-modal-foot">
                <button type="button" className="cp-btn cp-btn--secondary" onClick={() => setRescheduleOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="cp-btn cp-btn--primary" disabled={rsBusy}>
                  {rsBusy ? 'Submitting…' : 'Submit Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
