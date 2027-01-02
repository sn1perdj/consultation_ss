'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Archive, ChevronDown, ClipboardList, Download, ExternalLink, LoaderCircle, Mail, Phone, RefreshCw, RotateCcw, Search, Trash2, Users } from 'lucide-react';
import { moneyInr, personFullName, REGISTRATION_STATUSES, type RegistrationRecord, type RegistrationStatus } from '@/lib/registration';
import '@/styles/registration-admin.css';

const labels: Record<string, string> = {
  firstName: 'First name', middleName: 'Middle name', lastName: 'Last name', fullName: 'Full name', email: 'Email', phone: 'Phone', phoneCountry: 'Phone country', phoneCode: 'Calling code', phoneNumber: 'National phone number', dob: 'Date of birth', attendeeType: 'Attendee type',
  country: 'Country', state: 'State / province', city: 'City', postalCode: 'ZIP / PIN code', address1: 'Street address', address2: 'Address line 2',
  gender: 'Gender', maritalStatus: 'Marital status', emergencyName: 'Emergency contact', emergencyPhone: 'Emergency phone',
  relationship: 'Relationship', guardianContact: 'Uses guardian contact', sameAddress: 'Uses main address', seat: 'Seat preference',
};
const displayValue = (v: unknown) => typeof v === 'boolean' ? v ? 'Yes' : 'No' : String(v || '—');
function DetailGrid({ value }: { value: object }) {
  const order = Object.keys(labels);
  const entries = Object.entries(value).sort(([a], [b]) => {
    const ai = order.indexOf(a), bi = order.indexOf(b);
    return ai < 0 || bi < 0 ? 0 : ai - bi;
  });
  return <dl className="form-admin-details">{entries.map(([key, v]) => <div key={key}><dt>{labels[key] || key}</dt><dd>{displayValue(v)}</dd></div>)}</dl>;
}
function SubmissionRow({ record, onSave, onDelete }: { record: RegistrationRecord; onSave: (value: RegistrationRecord) => void; onDelete: (value: RegistrationRecord) => void }) {
  const [expanded, setExpanded] = useState(false);
  const [status, setStatus] = useState(record.status);
  const [notes, setNotes] = useState(record.adminNotes);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  async function persist(nextStatus: RegistrationStatus, nextNotes: string) {
    setSaving(true); setMessage('');
    try {
      const response = await fetch(`/api/forms/${record.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: nextStatus, adminNotes: nextNotes }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to save.');
      setStatus(data.submission.status);
      setNotes(data.submission.adminNotes);
      onSave(data.submission);
      setMessage(`Marked ${data.submission.status}.`);
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Connection interrupted. Please try again.'); }
    finally { setSaving(false); }
  }
  async function removePermanently() {
    const label = `${personFullName(record.input.person)} (${record.refCode})`;
    if (!window.confirm(`Permanently delete ${label} and its uploaded IDs? This cannot be undone.`)) return;
    setSaving(true); setMessage('');
    try {
      const response = await fetch(`/api/forms/${record.id}`, { method: 'DELETE' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to delete submission.');
      onDelete(record);
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Unable to delete submission.'); }
    finally { setSaving(false); }
  }
  const { input, product, totals } = record;
  const isNew = record.status === 'new';
  const isArchived = record.status === 'archived';
  return <article className={`form-admin-row-wrap${isNew ? ' is-new' : ''}${expanded ? ' is-expanded' : ''}`} aria-labelledby={`form-name-${record.id}`}>
    <div
      className="form-admin-row"
      role="button"
      tabIndex={0}
      aria-expanded={expanded}
      onClick={() => setExpanded(open => !open)}
      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setExpanded(open => !open); } }}
    >
      <div className="form-admin-row-left">
        {isNew && <span className="form-admin-new-badge" aria-label="New submission">New</span>}
        <div className="form-admin-applicant">
          <span className="form-admin-avatar" aria-hidden="true">{input.person.firstName.slice(0, 1)}{input.person.lastName.slice(0, 1)}</span>
          <div>
            <h3 id={`form-name-${record.id}`}>{personFullName(input.person)}</h3>
            <span className="form-admin-reference">{record.refCode}</span>
          </div>
        </div>
      </div>
      <div className="form-admin-row-programme">
        <strong>{(record.products || [product]).map(p => p.name).join(' / ')}</strong>
        <span>{product.mode} · <Users size={12} aria-hidden="true" /> {totals.people}</span>
      </div>
      <div className="form-admin-row-contact" onClick={e => e.stopPropagation()}>
        <a href={`mailto:${input.person.email}`}><Mail size={13} aria-hidden="true" />{input.person.email}</a>
        <a href={`tel:${input.person.phone}`}><Phone size={13} aria-hidden="true" />{input.person.phone}</a>
      </div>
      <div className="form-admin-row-fee">
        <strong>{moneyInr(totals.total)}</strong>
        <time dateTime={record.createdAt}>{new Date(record.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</time>
      </div>
      <div className="form-admin-row-actions" onClick={e => e.stopPropagation()}>
        <span className={`form-admin-status is-${record.status}`}>{record.status}</span>
        <div className="form-admin-quick-btns">
          {!isArchived ? <>
            {record.status !== 'contacted' && record.status !== 'confirmed' && (
              <button type="button" className="form-admin-quick-btn is-contacted" disabled={saving} onClick={() => void persist('contacted', notes)}>Contacted</button>
            )}
            {record.status !== 'confirmed' && (
              <button type="button" className="form-admin-quick-btn is-confirmed" disabled={saving} onClick={() => void persist('confirmed', notes)}>Confirm</button>
            )}
            <button type="button" className="form-admin-quick-btn is-archive" disabled={saving} onClick={() => void persist('archived', notes)} title="Move to Archived tab"><Archive size={12} aria-hidden="true" />Archive</button>
          </> : <>
            <button type="button" className="form-admin-quick-btn is-restore" disabled={saving} onClick={() => void persist('closed', notes)} title="Restore from Archived"><RotateCcw size={12} aria-hidden="true" />Restore</button>
            <button type="button" className="form-admin-quick-btn is-delete" disabled={saving} onClick={() => void removePermanently()} title="Permanently delete submission"><Trash2 size={12} aria-hidden="true" />Delete</button>
          </>}
          <select
            className="form-admin-quick-select"
            aria-label={`Change status for ${personFullName(input.person)}`}
            value={record.status}
            disabled={saving}
            onChange={e => void persist(e.target.value as RegistrationStatus, notes)}
          >
            {REGISTRATION_STATUSES.map(s => <option value={s} key={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
          </select>
        </div>
      </div>
      <span className="form-admin-row-chevron" aria-hidden="true"><ChevronDown size={18} /></span>
    </div>
    {expanded && <>
      <div className="form-admin-expanded">
        <section><h4>Main registrant</h4><DetailGrid value={input.person} /></section>
        {record.products && <section><h4>All selected products & dates</h4>{record.products.map(p => <div className="form-admin-product-detail" key={p.id}><DetailGrid value={{ Product: p.name, Session: p.session, 'Start date': p.startDate, 'End date': p.endDate, 'Fee per person': moneyInr(p.price), 'Line total': moneyInr(totals.lines?.find(l => l.productId === p.id)?.total || 0) }} /></div>)}</section>}
        <section><h4>Programme & payment preference</h4><DetailGrid value={{ Programme: product.category, Product: product.name, Session: product.session, 'Start date': product.startDate, 'End date': product.endDate, 'Attendance mode': product.mode, 'Main seat preference': input.seat, Havan: input.havan, Headcount: totals.people, 'Programme fee / person': moneyInr(totals.perPerson), 'Havan / person': moneyInr(input.havan ? product.havan : 0), 'Total fee': moneyInr(totals.total), 'Payment preference': input.paymentChoice, 'Preferred first payment': moneyInr(totals.due), 'Remaining after preferred payment': moneyInr(totals.balance), 'Payment status': record.paymentStatus === 'pending' ? 'Pending — no payment collected by this form' : 'No payment required' }} /></section>
        {input.dependents.map((d, i) => <section key={i}><h4>Dependent {i + 1}</h4><DetailGrid value={d} /></section>)}
        <section><h4>Additional details & consent</h4><DetailGrid value={{ Message: input.message, 'Health interests': input.healthInterests.join(', '), 'Volunteer motivation': input.volunteerReason, 'Volunteer skills': input.volunteerSkills.join(', '), 'Heard about us': input.referral, 'Registering from': input.registeringFrom, 'Booking contact consent': input.bookingConsent, 'Marketing consent': input.marketingConsent, 'Terms / privacy / refund accepted': input.termsConsent, 'Remaining balance accepted': input.balanceConsent, 'Submitted at': record.createdAt, 'Last updated': record.updatedAt }} /></section>
        <section><h4>Photo IDs</h4>{record.documents.length ? <div className="form-admin-files">{record.documents.map(d => <a key={d.key} href={`/api/forms/${record.id}/documents/${d.key}`}><Download size={16} aria-hidden="true" /><span>{d.key === 'mainId' ? 'Main registrant' : `Dependent ${Number(d.key.replace('dependentId', '')) + 1}`} · {d.name} ({Math.ceil(d.size / 1024)} KB)</span></a>)}</div> : <p>No photo IDs were required for this registration.</p>}</section>
        {record.source && <section><h4>Submission source</h4><DetailGrid value={{ Page: record.source.page, 'UTM source': record.source.utmSource, 'UTM medium': record.source.utmMedium, 'UTM campaign': record.source.utmCampaign }} /></section>}
      </div>
      <form className="form-admin-edit" onSubmit={e => { e.preventDefault(); void persist(status, notes); }}>
        <label htmlFor={`form-status-${record.id}`}>Follow-up status<select id={`form-status-${record.id}`} value={status} onChange={e => setStatus(e.target.value as RegistrationStatus)} disabled={saving}>{REGISTRATION_STATUSES.map(s => <option value={s} key={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}</select></label>
        <label className="form-admin-note" htmlFor={`form-notes-${record.id}`}>Internal notes<textarea id={`form-notes-${record.id}`} value={notes} onChange={e => setNotes(e.target.value)} maxLength={4000} rows={2} placeholder="Add a follow-up note for your team…" disabled={saving} /></label>
        <button className="admin-btn is-primary" type="submit" disabled={saving || (status === record.status && notes === record.adminNotes)}>{saving ? 'Saving…' : 'Save changes'}</button>
        {message && <p className="form-admin-feedback" role="status">{message}</p>}
      </form>
    </>}
  </article>;
}

function exportCsv(records: RegistrationRecord[]) {
  // Prefix potentially executable cells before quoting to prevent spreadsheet formula execution.
  const cell = (v: unknown) => { let s = String(v ?? ''); if (/^[\s]*[=+@-]/.test(s) || /^[\t\r\n]/.test(s)) s = `'${s}`; return `"${s.replaceAll('"', '""')}"`; };
  const rows = [['Reference', 'Submitted', 'Status', 'First name', 'Last name', 'Email', 'Phone', 'DOB', 'Country', 'State', 'City', 'PIN / ZIP', 'Street', 'Address line 2', 'Gender', 'Marital status', 'Emergency name', 'Emergency phone', 'Category', 'Product', 'Session', 'Mode', 'Main seat', 'Havan', 'Attendees', 'Total INR', 'Payment choice', 'Preferred first payment INR', 'Remaining INR', 'Payment status', 'Dependents (JSON)', 'Message', 'Health interests', 'Volunteer reason', 'Volunteer skills', 'Referral', 'Registering from', 'Booking consent', 'Marketing consent', 'Policy consent', 'Balance consent', 'ID filenames', 'Admin notes', 'Updated']];
  for (const r of records) { const p = r.input.person, i = r.input; rows.push([r.refCode, r.createdAt, r.status, p.firstName, p.lastName, p.email, p.phone, p.dob, p.country, p.state, p.city, p.postalCode, p.address1, p.address2, p.gender, p.maritalStatus, p.emergencyName, p.emergencyPhone, r.product.category, r.product.name, r.product.session, r.product.mode, i.seat, String(i.havan), String(r.totals.people), String(r.totals.total), i.paymentChoice, String(r.totals.due), String(r.totals.balance), r.paymentStatus, JSON.stringify(i.dependents), i.message, i.healthInterests.join('; '), i.volunteerReason, i.volunteerSkills.join('; '), i.referral, i.registeringFrom, String(i.bookingConsent), String(i.marketingConsent), String(i.termsConsent), String(i.balanceConsent), r.documents.map(d => d.name).join('; '), r.adminNotes, r.updatedAt]); }
  rows[0].push('Form source', 'UTM source', 'UTM medium', 'UTM campaign', 'Middle name', 'Phone country', 'Calling code', 'National phone', 'Selected products and dates (JSON)', 'Calculation lines (JSON)');
  records.forEach((r, i) => rows[i + 1].push(r.source?.page || '/form', r.source?.utmSource || '', r.source?.utmMedium || '', r.source?.utmCampaign || '', r.input.person.middleName || '', r.input.person.phoneCountry || '', r.input.person.phoneCode || '', r.input.person.phoneNumber || '', JSON.stringify(r.products || [r.product]), JSON.stringify(r.totals.lines || [])));
  const url = URL.createObjectURL(new Blob(['\uFEFF' + rows.map(row => row.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a'); link.href = url; link.download = `form-submissions-${new Date().toISOString().slice(0, 10)}.csv`; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function FormAdminPanel({ refreshVersion = 0, onNewCountChange }: { refreshVersion?: number; onNewCountChange?: (count: number) => void }) {
  const [records, setRecords] = useState<RegistrationRecord[]>([]);
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [syncingZoho, setSyncingZoho] = useState(false);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);
  const [notice, setNotice] = useState('');
  const load = useCallback(async (signal: AbortSignal) => {
    setLoading(true); setError('');
    try {
      const response = await fetch(`/api/forms?${new URLSearchParams({ q: search, status, page: String(page) })}`, { cache: 'no-store', signal });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to load submissions.');
      if (!signal.aborted) { setRecords(data.submissions); setTotal(data.total); if (typeof data.newCount === 'number') onNewCountChange?.(data.newCount); }
    } catch (error) { if (!signal.aborted) setError(error instanceof Error ? error.message : 'Unable to load submissions.'); }
    finally { if (!signal.aborted) setLoading(false); }
  }, [search, status, page, onNewCountChange]);
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => void load(controller.signal), 0);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [load, version, refreshVersion]);
  async function syncFromZoho() {
    setSyncingZoho(true); setError('');
    try {
      const response = await fetch('/api/forms/zoho-sync', { method: 'POST' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Zoho sync failed.');
      setNotice(data.updated > 0 ? `Synced ${data.updated} status ${data.updated === 1 ? 'change' : 'changes'} from Zoho CRM.` : `Zoho CRM is up to date (${data.checked} leads checked).`);
      setVersion(v => v + 1);
    } catch (error) { setError(error instanceof Error ? error.message : 'Unable to sync from Zoho CRM.'); }
    finally { setSyncingZoho(false); }
  }
  async function downloadAll() {
    setExporting(true); setError('');
    try {
      const all: RegistrationRecord[] = [];
      let current = 1, count = 0;
      do {
        const response = await fetch(`/api/forms?${new URLSearchParams({ q: search, status, page: String(current) })}`, { cache: 'no-store' });
        const data = await response.json(); if (!response.ok) throw new Error(data.error || 'Export failed.');
        all.push(...data.submissions); count = data.total; current++;
        if (data.submissions.length === 0) break;
      } while (all.length < count);
      exportCsv(all);
    } catch (error) { setError(error instanceof Error ? error.message : 'Unable to export.'); }
    finally { setExporting(false); }
  }
  return <div className="registration-admin">
    <section className="form-admin-panel" aria-labelledby="form-submissions-title">
      <header className="form-admin-panel-head"><div className="form-admin-panel-title"><span className="form-admin-title-icon"><ClipboardList size={18} aria-hidden="true" /></span><div><h2 id="form-submissions-title">Submissions</h2><p>Applications, attendee details and follow-ups.</p></div></div><div className="form-admin-panel-actions"><Link href="/form" target="_blank" className="admin-btn"><ExternalLink size={15} aria-hidden="true" />Open form</Link><button className="admin-btn is-primary" type="button" disabled={loading || exporting || total === 0} onClick={() => void downloadAll()}><Download size={15} aria-hidden="true" />{exporting ? 'Exporting…' : 'Export results'}</button></div></header>
      <div className="form-admin-status-tabs" role="group" aria-label="Filter submissions by status">{(['all', ...REGISTRATION_STATUSES] as const).map(s => <button key={s} type="button" aria-pressed={status === s} className={status === s ? 'is-active' : ''} onClick={() => { setStatus(s); setPage(1); }}>{s === 'all' ? 'All submissions' : s.charAt(0).toUpperCase() + s.slice(1)}</button>)}</div>
      <div className="form-admin-toolbar"><form className="form-admin-search" onSubmit={e => { e.preventDefault(); setSearch(query.trim()); setPage(1); }}><label className="form-admin-search-input"><Search size={16} aria-hidden="true" /><span className="form-admin-sr-only">Search form submissions</span><input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search name, email, phone or reference" maxLength={200} /></label><button className="admin-btn" type="submit">Search</button></form><button className="admin-btn" type="button" onClick={() => void syncFromZoho()} disabled={loading || syncingZoho}><RefreshCw size={15} aria-hidden="true" />{syncingZoho ? 'Syncing…' : 'Sync Zoho'}</button><button className="admin-btn form-admin-refresh" type="button" onClick={() => setVersion(v => v + 1)} disabled={loading}><RefreshCw size={15} aria-hidden="true" />Refresh</button></div>
      <div className="form-admin-results" role="status"><span>{loading ? 'Loading submissions…' : `${total} ${total === 1 ? 'submission' : 'submissions'}${search ? ` matching “${search}”` : ''}`}</span>{(search || status !== 'all') && <button type="button" onClick={() => { setQuery(''); setSearch(''); setStatus('all'); setPage(1); }}>Clear filters</button>}</div>
      {notice && <p className="form-admin-notice" role="status">{notice}</p>}
      {error && <div className="form-admin-error" role="alert">{error}<button type="button" onClick={() => setVersion(v => v + 1)}>Try again</button></div>}
      {loading && <div className="form-admin-loading"><LoaderCircle size={20} aria-hidden="true" /><span>Loading applications</span></div>}
      {!loading && !error && records.length === 0 && <div className="form-admin-empty"><span className="form-admin-empty-icon"><ClipboardList size={24} aria-hidden="true" /></span><h3>{status === 'archived' && !search ? 'No archived submissions' : search || status !== 'all' ? 'No matching submissions' : 'No submissions yet'}</h3><p>{status === 'archived' && !search ? 'Archive submissions from any tab first, then restore or permanently delete them here.' : search || status !== 'all' ? 'Try another search or clear the filters.' : 'Applications submitted through your form will appear here.'}</p>{!search && status === 'all' && <Link className="admin-btn" href="/form" target="_blank"><ExternalLink size={14} aria-hidden="true" />Open registration form</Link>}</div>}
      {!loading && !error && records.length > 0 && <div className="form-admin-list">{records.map(record => <SubmissionRow key={`${record.id}-${record.updatedAt}`} record={record} onSave={updated => { setRecords(old => old.map(r => r.id === updated.id ? updated : r)); setNotice(updated.status === 'archived' ? `Archived ${updated.refCode}. Open the Archived tab to restore or permanently delete it.` : `Status updated to ${updated.status} for ${updated.refCode}.`); setVersion(v => v + 1); }} onDelete={deleted => { setRecords(old => old.filter(r => r.id !== deleted.id)); setNotice(`Permanently deleted ${deleted.refCode}.`); setVersion(v => v + 1); }} />)}</div>}
      {!loading && total > 25 && <nav className="form-admin-pagination" aria-label="Submission pages"><button className="admin-btn" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button><span>Page {page} of {Math.ceil(total / 25)}</span><button className="admin-btn" disabled={page * 25 >= total} onClick={() => setPage(p => p + 1)}>Next</button></nav>}
    </section>
  </div>;
}
