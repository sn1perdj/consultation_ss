'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { ChevronRight, ClipboardList, Download, ExternalLink, LoaderCircle, Mail, Phone, RefreshCw, Search, Trash2, Users } from 'lucide-react';
import { moneyInr, personFullName, REGISTRATION_STATUSES, type RegistrationRecord, type RegistrationStatus } from '@/lib/registration';
import '@/styles/registration-admin.css';

function formatProgrammeSummary(products: RegistrationRecord['product'][]): { label: string; full: string } {
  const full = products.map(p => p.name).join(', ');
  if (products.length <= 1) return { label: full, full };
  const split = products.map(p => {
    const idx = p.name.indexOf(' - ');
    return idx > 0 ? { prefix: p.name.slice(0, idx), suffix: p.name.slice(idx + 3) } : null;
  });
  if (split.every(Boolean) && split.every(item => item!.prefix === split[0]!.prefix)) {
    return { label: `${split[0]!.prefix} - ${split.map(item => item!.suffix).join(', ')}`, full };
  }
  return { label: products.map(p => p.name).join(' / '), full };
}
function SubmissionRow({ record, onSave, onDelete }: { record: RegistrationRecord; onSave: (value: RegistrationRecord) => void; onDelete: (value: RegistrationRecord) => void }) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const detailHref = `/admin/forms/${record.id}`;
  async function persist(nextStatus: RegistrationStatus) {
    setSaving(true); setMessage('');
    try {
      const response = await fetch(`/api/forms/${record.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: nextStatus, adminNotes: record.adminNotes }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to save.');
      onSave(data.submission);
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
  return <article className={`form-admin-row-wrap${isNew ? ' is-new' : ''}`} aria-labelledby={`form-name-${record.id}`}>
    {isNew && <span className="form-admin-new-badge" aria-label="New submission">New</span>}
    <div
      className="form-admin-row"
      role="link"
      tabIndex={0}
      onClick={() => router.push(detailHref)}
      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); router.push(detailHref); } }}
    >
      <div className="form-admin-row-left">
        <div className="form-admin-applicant">
          <div>
            <h3 id={`form-name-${record.id}`}>{personFullName(input.person)}</h3>
            <span className="form-admin-reference">{record.refCode}</span>
          </div>
        </div>
      </div>
      <div className="form-admin-row-programme" title={formatProgrammeSummary(record.products || [product]).full}>
        <strong>{formatProgrammeSummary(record.products || [product]).label}</strong>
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
        <select
          className={`form-admin-quick-select is-${record.status}`}
          aria-label={`Change status for ${personFullName(input.person)}`}
          value={record.status}
          disabled={saving}
          onChange={e => void persist(e.target.value as RegistrationStatus)}
        >
          {REGISTRATION_STATUSES.map(s => <option value={s} key={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
        </select>
        {isArchived && (
          <button type="button" className="form-admin-quick-btn is-delete" disabled={saving} onClick={() => void removePermanently()} title="Permanently delete submission"><Trash2 size={12} aria-hidden="true" />Delete</button>
        )}
      </div>
      <span className="form-admin-row-chevron" aria-hidden="true"><ChevronRight size={18} /></span>
    </div>
    {message && <p className="form-admin-row-error" role="alert">{message}</p>}
  </article>;
}

function exportCsv(records: RegistrationRecord[]) {
  // Prefix potentially executable cells before quoting to prevent spreadsheet formula execution.
  const cell = (v: unknown) => { let s = String(v ?? ''); if (/^[\s]*[=+@-]/.test(s) || /^[\t\r\n]/.test(s)) s = `'${s}`; return `"${s.replaceAll('"', '""')}"`; };
  const rows = [['Reference', 'Submitted', 'Status', 'First name', 'Last name', 'Email', 'Phone', 'DOB', 'Country', 'State', 'City', 'PIN / ZIP', 'Street', 'Address line 2', 'Gender', 'Marital status', 'Emergency name', 'Emergency phone', 'Category', 'Product', 'Session', 'Mode', 'Main seat', 'Havan', 'Attendees', 'Total INR', 'Payment choice', 'Preferred first payment INR', 'Remaining INR', 'Payment status', 'Dependents (JSON)', 'Message', 'Health interests', 'Volunteer reason', 'Volunteer skills', 'Referral', 'Registering from', 'Booking consent', 'Marketing consent', 'Policy consent', 'Balance consent', 'ID filenames', 'Admin notes', 'Updated']];
  for (const r of records) { const p = r.input.person, i = r.input; rows.push([r.refCode, r.createdAt, r.status, p.firstName, p.lastName, p.email, p.phone, p.dob, p.country, p.state, p.city, p.postalCode, p.address1, p.address2, p.gender, p.maritalStatus, p.emergencyName, p.emergencyPhone, r.product.category, r.product.name, r.product.session, r.product.mode, i.seat, String(i.havan), String(r.totals.people), String(r.totals.total), i.paymentChoice, String(r.totals.due), String(r.totals.balance), r.paymentStatus, JSON.stringify(i.dependents), i.message, i.healthInterests.join('; '), i.volunteerReason, i.volunteerSkills.join('; '), i.referral, i.registeringFrom, String(i.bookingConsent), String(i.marketingConsent), String(i.termsConsent), String(i.balanceConsent), r.documents.map(d => d.name).join('; '), r.adminNotes, r.updatedAt]); }
  rows[0].push('Form source', 'UTM source', 'UTM medium', 'UTM campaign', 'Middle name', 'Phone country', 'Calling code', 'National phone', 'Selected products and dates (JSON)', 'Calculation lines (JSON)');
  records.forEach((r, i) => rows[i + 1].push(r.source?.page || '/registration', r.source?.utmSource || '', r.source?.utmMedium || '', r.source?.utmCampaign || '', r.input.person.middleName || '', r.input.person.phoneCountry || '', r.input.person.phoneCode || '', r.input.person.phoneNumber || '', JSON.stringify(r.products || [r.product]), JSON.stringify(r.totals.lines || [])));
  const url = URL.createObjectURL(new Blob(['\uFEFF' + rows.map(row => row.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a'); link.href = url; link.download = `form-submissions-${new Date().toISOString().slice(0, 10)}.csv`; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function FormAdminPanel({ refreshVersion = 0, onNewCountChange }: { refreshVersion?: number; onNewCountChange?: (count: number) => void }) {
  const [records, setRecords] = useState<RegistrationRecord[]>([]);
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('new');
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
      <header className="form-admin-panel-head"><div className="form-admin-panel-title"><span className="form-admin-title-icon"><ClipboardList size={18} aria-hidden="true" /></span><div><h2 id="form-submissions-title">Registrations</h2><p>Applications, attendee details and follow-ups.</p></div></div><div className="form-admin-panel-actions"><Link href="/registration" target="_blank" className="admin-btn"><ExternalLink size={15} aria-hidden="true" />Programme Registration</Link><button className="admin-btn is-primary" type="button" disabled={loading || exporting || total === 0} onClick={() => void downloadAll()}><Download size={15} aria-hidden="true" />{exporting ? 'Exporting…' : 'Export results'}</button></div></header>
      <div className="form-admin-status-tabs" role="group" aria-label="Filter submissions by status">{(['all', ...REGISTRATION_STATUSES] as const).map(s => <button key={s} type="button" aria-pressed={status === s} className={status === s ? 'is-active' : ''} onClick={() => { setStatus(s); setPage(1); }}>{s === 'all' ? 'All submissions' : s.charAt(0).toUpperCase() + s.slice(1)}</button>)}</div>
      <div className="form-admin-toolbar"><form className="form-admin-search" onSubmit={e => { e.preventDefault(); setSearch(query.trim()); setPage(1); }}><label className="form-admin-search-input"><Search size={16} aria-hidden="true" /><span className="form-admin-sr-only">Search form submissions</span><input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search name, email, phone or reference" maxLength={200} /></label><button className="admin-btn" type="submit">Search</button></form><button className="admin-btn" type="button" onClick={() => void syncFromZoho()} disabled={loading || syncingZoho}><RefreshCw size={15} aria-hidden="true" />{syncingZoho ? 'Syncing…' : 'Sync Zoho'}</button><button className="admin-btn form-admin-refresh" type="button" onClick={() => setVersion(v => v + 1)} disabled={loading}><RefreshCw size={15} aria-hidden="true" />Refresh</button></div>
      <div className="form-admin-results" role="status"><span>{loading ? 'Loading submissions…' : `${total} ${total === 1 ? 'submission' : 'submissions'}${search ? ` matching “${search}”` : ''}`}</span>{(search || status !== 'all') && <button type="button" onClick={() => { setQuery(''); setSearch(''); setStatus('all'); setPage(1); }}>Clear filters</button>}</div>
      {notice && <p className="form-admin-notice" role="status">{notice}</p>}
      {error && <div className="form-admin-error" role="alert">{error}<button type="button" onClick={() => setVersion(v => v + 1)}>Try again</button></div>}
      {loading && <div className="form-admin-loading"><LoaderCircle size={20} aria-hidden="true" /><span>Loading applications</span></div>}
      {!loading && !error && records.length === 0 && <div className="form-admin-empty"><span className="form-admin-empty-icon"><ClipboardList size={24} aria-hidden="true" /></span><h3>{status === 'archived' && !search ? 'No archived submissions' : search || status !== 'all' ? 'No matching submissions' : 'No registrations yet'}</h3><p>{status === 'archived' && !search ? 'Archive submissions from any tab first, then restore or permanently delete them here.' : search || status !== 'all' ? 'Try another search or clear the filters.' : 'Applications submitted through Programme Registration will appear here.'}</p>{!search && status === 'all' && <Link className="admin-btn" href="/registration" target="_blank"><ExternalLink size={14} aria-hidden="true" />Open Programme Registration</Link>}</div>}
      {!loading && !error && records.length > 0 && <div className="form-admin-list">{records.map(record => <SubmissionRow key={`${record.id}-${record.updatedAt}`} record={record} onSave={updated => { setRecords(old => old.map(r => r.id === updated.id ? updated : r)); setNotice(updated.status === 'archived' ? `Archived ${updated.refCode}. Open the Archived tab to restore or permanently delete it.` : `Status updated to ${updated.status} for ${updated.refCode}.`); setVersion(v => v + 1); }} onDelete={deleted => { setRecords(old => old.filter(r => r.id !== deleted.id)); setNotice(`Permanently deleted ${deleted.refCode}.`); setVersion(v => v + 1); }} />)}</div>}
      {!loading && total > 25 && <nav className="form-admin-pagination" aria-label="Submission pages"><button className="admin-btn" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button><span>Page {page} of {Math.ceil(total / 25)}</span><button className="admin-btn" disabled={page * 25 >= total} onClick={() => setPage(p => p + 1)}>Next</button></nav>}
    </section>
  </div>;
}
