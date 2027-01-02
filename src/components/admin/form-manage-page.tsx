'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Download, ExternalLink, Eye, FileText, LoaderCircle, Lock, Mail, Phone, Trash2, Users, X } from 'lucide-react';
import {
  moneyInr,
  personFullName,
  REGISTRATION_STATUSES,
  type RegistrationDocument,
  type RegistrationRecord,
  type RegistrationStatus,
} from '@/lib/registration';
import '@/styles/admin.css';
import '@/styles/registration-admin.css';

type DetailTab = 'overview' | 'programmes' | 'attendees' | 'ids' | 'details' | 'notes';

const labels: Record<string, string> = {
  firstName: 'First name',
  middleName: 'Middle name',
  lastName: 'Last name',
  fullName: 'Full name',
  email: 'Email',
  phone: 'Phone',
  phoneCountry: 'Phone country',
  phoneCode: 'Calling code',
  phoneNumber: 'National phone number',
  dob: 'Date of birth',
  attendeeType: 'Attendee type',
  country: 'Country',
  state: 'State / province',
  city: 'City',
  postalCode: 'ZIP / PIN code',
  address1: 'Street address',
  address2: 'Address line 2',
  gender: 'Gender',
  maritalStatus: 'Marital status',
  emergencyName: 'Emergency contact',
  emergencyPhone: 'Emergency phone',
  relationship: 'Relationship',
  guardianContact: 'Uses guardian contact',
  sameAddress: 'Uses main address',
  seat: 'Seat preference',
};

const displayValue = (v: unknown) => (typeof v === 'boolean' ? (v ? 'Yes' : 'No') : String(v || '—'));

function DetailGrid({ value }: { value: object }) {
  const order = Object.keys(labels);
  const entries = Object.entries(value).sort(([a], [b]) => {
    const ai = order.indexOf(a);
    const bi = order.indexOf(b);
    return ai < 0 || bi < 0 ? 0 : ai - bi;
  });
  return (
    <dl className="form-admin-details">
      {entries.map(([key, v]) => (
        <div key={key}>
          <dt>{labels[key] || key}</dt>
          <dd>{displayValue(v)}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function FormManagePage({ recordId }: { recordId: string }) {
  const router = useRouter();
  const [record, setRecord] = useState<RegistrationRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [authRequired, setAuthRequired] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState<RegistrationStatus>('pending');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [activeTab, setActiveTab] = useState<DetailTab>('overview');
  const [previewDoc, setPreviewDoc] = useState<RegistrationDocument | null>(null);

  const load = useCallback(async (signal: AbortSignal) => {
    setLoading(true);
    setError('');
    setAuthRequired(false);
    try {
      const response = await fetch(`/api/forms/${encodeURIComponent(recordId)}`, { cache: 'no-store', signal });
      if (response.status === 401) {
        if (!signal.aborted) setAuthRequired(true);
        return;
      }
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to load submission.');
      if (!signal.aborted) {
        setRecord(data.submission);
        setStatus(data.submission.status);
        setNotes(data.submission.adminNotes);
      }
    } catch (err) {
      if (!signal.aborted) setError(err instanceof Error ? err.message : 'Unable to load submission.');
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, [recordId]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => void load(controller.signal), 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [load]);

  async function persist(nextStatus: RegistrationStatus, nextNotes: string) {
    if (!record) return;
    setSaving(true);
    setMessage('');
    try {
      const response = await fetch(`/api/forms/${record.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus, adminNotes: nextNotes }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to save.');
      setRecord(data.submission);
      setStatus(data.submission.status);
      setNotes(data.submission.adminNotes);
      const zohoHint =
        data.zohoSync === 'synced'
          ? ' (synced to Zoho CRM)'
          : data.zohoSync === 'failed'
            ? ' (Zoho CRM sync failed — check server logs)'
            : '';
      setMessage(`Saved — status is ${data.submission.status}${zohoHint}.`);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Connection interrupted. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  async function removePermanently() {
    if (!record) return;
    const label = `${personFullName(record.input.person)} (${record.refCode})`;
    if (!window.confirm(`Permanently delete ${label} and its uploaded IDs? This cannot be undone.`)) return;
    setSaving(true);
    setMessage('');
    try {
      const response = await fetch(`/api/forms/${record.id}`, { method: 'DELETE' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to delete submission.');
      router.push('/admin');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Unable to delete submission.');
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main className="registration-admin form-detail-shell">
        <div className="form-admin-panel">
          <div className="form-admin-loading">
            <LoaderCircle size={20} aria-hidden="true" />
            <span>Loading submission…</span>
          </div>
        </div>
      </main>
    );
  }

  if (authRequired) {
    return (
      <main className="registration-admin form-detail-shell">
        <div className="form-admin-panel form-admin-empty">
          <span className="form-admin-empty-icon"><Lock size={22} aria-hidden="true" /></span>
          <h3>Admin sign-in required</h3>
          <p>Sign in to the Admin Panel first to view this registration submission.</p>
          <Link href="/admin" className="admin-btn is-primary">Go to Admin Panel</Link>
        </div>
      </main>
    );
  }

  if (error || !record) {
    return (
      <main className="registration-admin form-detail-shell">
        <div className="form-admin-panel form-admin-empty">
          <h3>{error || 'Submission not found'}</h3>
          <Link href="/admin" className="admin-btn"><ArrowLeft size={15} aria-hidden="true" />Back to Admin Panel</Link>
        </div>
      </main>
    );
  }

  const { input, product, totals } = record;
  const isArchived = record.status === 'archived';

  return (
    <main className="registration-admin form-detail-shell">
      <div className="form-detail-topbar">
        <Link href="/admin#registrations" className="admin-btn">
          <ArrowLeft size={15} aria-hidden="true" />
          Back to Registrations
        </Link>
        <div className="form-detail-topbar-actions">
          <select
            className={`form-admin-quick-select is-${record.status}`}
            aria-label={`Change status for ${personFullName(input.person)}`}
            value={record.status}
            disabled={saving}
            onChange={e => void persist(e.target.value as RegistrationStatus, notes)}
          >
            {REGISTRATION_STATUSES.map(s => (
              <option value={s} key={s}>
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </option>
            ))}
          </select>
          {isArchived && (
            <button
              type="button"
              className="form-admin-quick-btn is-delete"
              disabled={saving}
              onClick={() => void removePermanently()}
            >
              <Trash2 size={13} aria-hidden="true" />
              Delete permanently
            </button>
          )}
        </div>
      </div>

      <article className="form-admin-panel">
        <header className="form-detail-hero">
          <div>
            <span className="form-admin-reference">{record.refCode}</span>
            <h1>{personFullName(input.person)}</h1>
            <div className="form-detail-contact">
              <a href={`mailto:${input.person.email}`}>
                <Mail size={14} aria-hidden="true" />
                {input.person.email}
              </a>
              <a href={`tel:${input.person.phone}`}>
                <Phone size={14} aria-hidden="true" />
                {input.person.phone}
              </a>
            </div>
          </div>
          <div className="form-detail-stats">
            <div>
              <span>Total Fee</span>
              <strong>{moneyInr(totals.total)}</strong>
            </div>
            <div>
              <span>Attendees</span>
              <strong><Users size={14} aria-hidden="true" /> {totals.people}</strong>
            </div>
            <div>
              <span>Submitted</span>
              <strong>{new Date(record.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</strong>
            </div>
            {record.zohoLeadId && (
              <div>
                <span>Zoho Lead ID</span>
                <strong>{record.zohoLeadId}</strong>
              </div>
            )}
          </div>
        </header>

        <div className="form-admin-status-tabs form-detail-tabs" role="tablist" aria-label="Submission sections">
          {([
            { id: 'overview', label: 'Overview', count: null },
            { id: 'programmes', label: 'Programmes', count: (record.products || [product]).length },
            { id: 'attendees', label: 'Attendees', count: input.dependents.length },
            { id: 'ids', label: 'Photo IDs', count: record.documents.length },
            { id: 'details', label: 'Details & Source', count: null },
            { id: 'notes', label: 'Notes & Status', count: null },
          ] as const).map(tab => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              className={activeTab === tab.id ? 'is-active' : ''}
              onClick={() => {
                setActiveTab(tab.id);
                if (tab.id !== 'ids') setPreviewDoc(null);
              }}
            >
              <span>{tab.label}</span>
              {tab.count !== null && <span className="form-detail-tab-count">{tab.count}</span>}
            </button>
          ))}
        </div>

        <div className="form-admin-expanded" role="tabpanel">
          {activeTab === 'overview' && (
            <>
              <section>
                <h4>Main registrant</h4>
                <DetailGrid value={input.person} />
              </section>

              <section>
                <h4>Programme &amp; payment preference</h4>
                <DetailGrid
                  value={{
                    Programme: product.category,
                    Product: product.name,
                    Session: product.session,
                    'Start date': product.startDate,
                    'End date': product.endDate,
                    'Attendance mode': product.mode,
                    'Main seat preference': input.seat,
                    Havan: input.havan,
                    Headcount: totals.people,
                    'Programme fee / person': moneyInr(totals.perPerson),
                    'Havan / person': moneyInr(input.havan ? product.havan : 0),
                    'Total fee': moneyInr(totals.total),
                    'Payment preference': input.paymentChoice,
                    'Preferred first payment': moneyInr(totals.due),
                    'Remaining after preferred payment': moneyInr(totals.balance),
                    'Payment status': record.paymentStatus === 'pending' ? 'Pending — no payment collected by this form' : 'No payment required',
                  }}
                />
              </section>
            </>
          )}

          {activeTab === 'programmes' && (
            <section>
              <h4>All selected products &amp; dates</h4>
              {(record.products || [product]).map(p => (
                <div className="form-admin-product-detail" key={p.id}>
                  <DetailGrid
                    value={{
                      Product: p.name,
                      Category: p.category,
                      Mode: p.mode,
                      Session: p.session,
                      'Start date': p.startDate,
                      'End date': p.endDate,
                      'Fee per person': moneyInr(p.price),
                      'Line total': moneyInr(totals.lines?.find(l => l.productId === p.id)?.total || 0),
                    }}
                  />
                </div>
              ))}
            </section>
          )}

          {activeTab === 'attendees' && (
            input.dependents.length > 0 ? (
              input.dependents.map((d, i) => (
                <section key={i}>
                  <h4>Dependent {i + 1}</h4>
                  <DetailGrid value={d} />
                </section>
              ))
            ) : (
              <p>No additional attendees were added to this registration.</p>
            )
          )}

          {activeTab === 'ids' && (
            <section>
              <h4>Uploaded Photo IDs</h4>
              {record.documents.length ? (
                <>
                  <div className="form-id-list">
                    {record.documents.map(d => {
                      const ownerLabel = d.key === 'mainId'
                        ? 'Main registrant'
                        : `Dependent ${Number(d.key.replace('dependentId', '')) + 1}`;
                      const viewUrl = `/api/forms/${record.id}/documents/${d.key}?view=1`;
                      const downloadUrl = `/api/forms/${record.id}/documents/${d.key}`;
                      const isPreviewing = previewDoc?.key === d.key;
                      return (
                        <div className={`form-id-card${isPreviewing ? ' is-active' : ''}`} key={d.key}>
                          <div className="form-id-meta">
                            <span className="form-id-icon"><FileText size={18} aria-hidden="true" /></span>
                            <div>
                              <strong>{ownerLabel}</strong>
                              <span>{d.name} · {Math.ceil(d.size / 1024)} KB · {d.mime}</span>
                            </div>
                          </div>
                          <div className="form-id-actions">
                            <button
                              type="button"
                              className="admin-btn"
                              onClick={() => setPreviewDoc(isPreviewing ? null : d)}
                            >
                              <Eye size={15} aria-hidden="true" />
                              {isPreviewing ? 'Hide preview' : 'View'}
                            </button>
                            <a href={viewUrl} target="_blank" rel="noopener noreferrer" className="admin-btn">
                              <ExternalLink size={15} aria-hidden="true" />
                              Open
                            </a>
                            <a href={downloadUrl} className="admin-btn is-primary">
                              <Download size={15} aria-hidden="true" />
                              Download
                            </a>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {previewDoc && (
                    <div className="form-id-preview">
                      <div className="form-id-preview-head">
                        <span>Previewing: <strong>{previewDoc.name}</strong></span>
                        <button type="button" className="admin-btn" onClick={() => setPreviewDoc(null)}>
                          <X size={15} aria-hidden="true" />
                          Close
                        </button>
                      </div>
                      {previewDoc.mime === 'application/pdf' ? (
                        <iframe
                          src={`/api/forms/${record.id}/documents/${previewDoc.key}?view=1`}
                          title={previewDoc.name}
                          className="form-id-preview-frame"
                        />
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={`/api/forms/${record.id}/documents/${previewDoc.key}?view=1`}
                          alt={previewDoc.name}
                          className="form-id-preview-img"
                        />
                      )}
                    </div>
                  )}
                </>
              ) : (
                <p>No photo IDs were required for this registration.</p>
              )}
            </section>
          )}

          {activeTab === 'details' && (
            <>
              <section>
                <h4>Additional details &amp; consent</h4>
                <DetailGrid
                  value={{
                    Message: input.message,
                    'Health interests': input.healthInterests.join(', '),
                    'Volunteer motivation': input.volunteerReason,
                    'Volunteer skills': input.volunteerSkills.join(', '),
                    'Heard about us': input.referral,
                    'Registering from': input.registeringFrom,
                    'Booking contact consent': input.bookingConsent,
                    'Marketing consent': input.marketingConsent,
                    'Terms / privacy / refund accepted': input.termsConsent,
                    'Remaining balance accepted': input.balanceConsent,
                    'Submitted at': record.createdAt,
                    'Last updated': record.updatedAt,
                  }}
                />
              </section>

              {record.source && (
                <section>
                  <h4>Submission source</h4>
                  <DetailGrid
                    value={{
                      Page: record.source.page,
                      'UTM source': record.source.utmSource,
                      'UTM medium': record.source.utmMedium,
                      'UTM campaign': record.source.utmCampaign,
                    }}
                  />
                </section>
              )}
            </>
          )}

          {activeTab === 'notes' && (
            <form
              className="form-admin-edit form-detail-notes-form"
              onSubmit={e => {
                e.preventDefault();
                void persist(status, notes);
              }}
            >
              <label htmlFor={`form-status-${record.id}`}>
                Follow-up status
                <select
                  id={`form-status-${record.id}`}
                  value={status}
                  onChange={e => setStatus(e.target.value as RegistrationStatus)}
                  disabled={saving}
                >
                  {REGISTRATION_STATUSES.map(s => (
                    <option value={s} key={s}>
                      {s.charAt(0).toUpperCase() + s.slice(1)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="form-admin-note" htmlFor={`form-notes-${record.id}`}>
                Internal notes
                <textarea
                  id={`form-notes-${record.id}`}
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  maxLength={4000}
                  rows={4}
                  placeholder="Add a follow-up note for your team…"
                  disabled={saving}
                />
              </label>
              <button
                className="admin-btn is-primary"
                type="submit"
                disabled={saving || (status === record.status && notes === record.adminNotes)}
              >
                {saving ? 'Saving…' : 'Save changes'}
              </button>
              {message && <p className="form-admin-feedback" role="status">{message}</p>}
            </form>
          )}
        </div>
      </article>
    </main>
  );
}
