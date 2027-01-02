'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, ChevronRight, ClipboardList, Copy, Download, ExternalLink, LoaderCircle, Mail, Phone, RefreshCw, Search, SlidersHorizontal, Trash2, Users } from 'lucide-react';
import { findMatchingEvent, formatRegistrationEventDate } from '@/lib/registration-events';
import {
  moneyInr,
  personFullName,
  REGISTRATION_CATEGORIES,
  REGISTRATION_PRODUCTS,
  REGISTRATION_STATUS_LABELS,
  REGISTRATION_STATUSES,
  type RegistrationRecord,
  type RegistrationStatus,
} from '@/lib/registration';
import type { EventCategory, EventRecord } from '@/lib/events-types';
import '@/styles/registration-admin.css';

function eventMatchesProgramme(event: EventRecord, programme: string): boolean {
  if (!programme) return true;
  const categoryMap: Partial<Record<string, EventCategory>> = {
    'Chakra Meditation': 'meditation',
    'Healing Sessions': 'healing',
    'Divine Session and Consultation': 'divine',
  };
  const mapped = categoryMap[programme];
  if (mapped) return event.category === mapped;
  if (programme === 'Mahashivratri Programme') return /mahashivratri/i.test(event.title);
  if (programme === 'Volunteer') return /volunteer/i.test(event.title);
  return false;
}

function eventMatchesLevel(event: EventRecord, levelProductId: string): boolean {
  if (!levelProductId) return true;
  const product = REGISTRATION_PRODUCTS.find(p => p.id === levelProductId);
  if (!product) return true;
  if (product.category === 'Chakra Meditation') {
    const match = product.name.match(/Level\s+(\d+)/i);
    if (match) {
      const levelNum = Number(match[1]);
      if (new RegExp(`\\blevel\\s*${levelNum}\\b`, 'i').test(event.title)) return true;
      const rangeMatches = [...event.title.matchAll(/levels?\s*(\d+)\s*(?:[-–]|to)\s*(\d+)/gi)];
      if (rangeMatches.some(m => levelNum >= Number(m[1]) && levelNum <= Number(m[2]))) return true;
      if (levelNum >= 7 && levelNum <= 9 && (/\bsenior\s+sadhak\b/i.test(event.title) || event.id === 'advanced-chakra-meditation-senior-sadhak')) {
        return true;
      }
      return false;
    }
  }
  const normalizedTitle = event.title.toLowerCase();
  const normalizedName = product.name.toLowerCase();
  return normalizedTitle.includes(normalizedName) || normalizedName.includes(normalizedTitle);
}

function formatLevelLabel(category: string, name: string): string {
  const prefix = `${category} - `;
  return name.startsWith(prefix) ? name.slice(prefix.length) : name;
}

function formatIsoDay(iso: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function formatSessionDateRange(startDate: string, endDate: string): string {
  if (!startDate) return '';
  if (!endDate || endDate === startDate) return formatIsoDay(startDate);
  const [sy, sm, sd] = startDate.split('-').map(Number);
  const [ey, em, ed] = endDate.split('-').map(Number);
  const start = new Date(Date.UTC(sy, sm - 1, sd));
  const end = new Date(Date.UTC(ey, em - 1, ed));
  if (sy === ey && sm === em) {
    const startPart = start.toLocaleDateString('en-IN', { day: 'numeric', timeZone: 'UTC' });
    const endPart = end.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
    return `${startPart} – ${endPart}`;
  }
  if (sy === ey) {
    const startPart = start.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });
    const endPart = end.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
    return `${startPart} – ${endPart}`;
  }
  return `${formatIsoDay(startDate)} – ${formatIsoDay(endDate)}`;
}

function sortProductsByLevel(products: RegistrationRecord['product'][]): RegistrationRecord['product'][] {
  return [...products].sort((a, b) => {
    const la = /level\s*(\d+)/i.exec(a.name);
    const lb = /level\s*(\d+)/i.exec(b.name);
    if (la && lb) return Number(la[1]) - Number(lb[1]);
    return a.name.localeCompare(b.name, undefined, { numeric: true });
  });
}

function formatMobileProgrammeAndDate(
  products: RegistrationRecord['product'][],
  events: EventRecord[],
): { label: string; dateRange: string } {
  const sorted = sortProductsByLevel(products);
  const label = formatProgrammeSummary(sorted).label;
  const starts: string[] = [];
  const ends: string[] = [];
  for (const p of sorted) {
    const ev = findMatchingEvent(p, events);
    if (ev?.startDate) starts.push(ev.startDate);
    if (ev?.endDate) ends.push(ev.endDate);
    else if (ev?.startDate) ends.push(ev.startDate);
  }
  starts.sort();
  ends.sort();
  const dateRange =
    starts.length > 0
      ? formatRegistrationEventDate(starts[0], ends[ends.length - 1] || starts[0])
      : '';
  return { label, dateRange };
}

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
function SubmissionRow({ record, events, onSave, onDelete }: { record: RegistrationRecord; events: EventRecord[]; onSave: (value: RegistrationRecord) => void; onDelete: (value: RegistrationRecord) => void }) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [message, setMessage] = useState('');
  const detailHref = `/admin/registrations/${record.id}`;
  async function copyRefCode(event: React.MouseEvent<HTMLButtonElement>) {
    event.stopPropagation();
    try {
      await navigator.clipboard.writeText(record.refCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard errors in restricted contexts
    }
  }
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
  const products = record.products || [product];
  const isPending = record.status === 'pending';
  const isArchived = record.status === 'archived';
  const isInPerson = products.some(p => p.mode === 'In-person');
  const hasIdDocs = record.documents.length > 0;
  const paymentBadge = totals.total === 0 || record.paymentStatus === 'not_required'
    ? { label: 'Free', cls: 'is-free' }
    : input.paymentChoice === 'token' && totals.balance > 0
      ? { label: 'Token · Pending', cls: 'is-payment-pending' }
      : { label: 'Payment pending', cls: 'is-payment-pending' };
  return <article className={`form-admin-row-wrap${isPending ? ' is-pending' : ''}`} aria-labelledby={`form-name-${record.id}`}>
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
            <span className="form-admin-ref-wrap">
              <span className="form-admin-reference">{record.refCode}</span>
              <button
                type="button"
                className={`form-admin-copy-btn${copied ? ' is-copied' : ''}`}
                aria-label={copied ? `Copied ${record.refCode}` : `Copy registration number ${record.refCode}`}
                title={copied ? 'Copied!' : 'Copy registration number'}
                onClick={e => void copyRefCode(e)}
              >
                {copied ? <Check size={12} aria-hidden="true" /> : <Copy size={12} aria-hidden="true" />}
              </button>
            </span>
          </div>
        </div>
      </div>
      <div className="form-admin-row-programme" title={formatProgrammeSummary(products).full}>
        <strong>{formatProgrammeSummary(products).label}</strong>
        <span>{product.mode} · <Users size={12} aria-hidden="true" /> {totals.people}</span>
        <div className="form-admin-mobile-prog-dates">
          {(() => {
            const { label, dateRange } = formatMobileProgrammeAndDate(products, events);
            return (
              <div className="form-admin-mobile-prog-item">
                <b>{label}</b>
                {dateRange && <small>{dateRange}</small>}
              </div>
            );
          })()}
        </div>
      </div>
      <div className="form-admin-row-checks">
        <span className="form-admin-mobile-meta" onClick={e => e.stopPropagation()}>
          <span className="form-admin-mobile-ref-wrap">
            <span className="form-admin-mobile-ref">{record.refCode}</span>
            <button
              type="button"
              className={`form-admin-mobile-copy-btn${copied ? ' is-copied' : ''}`}
              aria-label={copied ? `Copied ${record.refCode}` : `Copy registration number ${record.refCode}`}
              title={copied ? 'Copied!' : 'Copy registration number'}
              onClick={e => void copyRefCode(e)}
            >
              {copied ? <Check size={11} aria-hidden="true" /> : <Copy size={11} aria-hidden="true" />}
            </button>
          </span>
          <span className="form-admin-mobile-sep" aria-hidden="true">·</span>
          <span className="form-admin-mobile-mode">{product.mode}</span>
          <span className="form-admin-mobile-sep" aria-hidden="true">·</span>
          <span className="form-admin-mobile-people"><Users size={10} aria-hidden="true" />{totals.people}</span>
        </span>
        <span className={`form-admin-ops-badge ${paymentBadge.cls}`}>{paymentBadge.label}</span>
        {isInPerson && (
          <span className={`form-admin-ops-badge ${hasIdDocs ? 'is-id-ok' : 'is-id-missing'}`}>
            {hasIdDocs ? 'ID uploaded' : 'ID missing'}
          </span>
        )}
        {record.zohoLeadId && (
          <span className="form-admin-ops-badge is-zoho" title={`Zoho Lead ID: ${record.zohoLeadId}`}>
            Zoho
          </span>
        )}
      </div>
      <div className="form-admin-row-contact" onClick={e => e.stopPropagation()}>
        <a href={`mailto:${input.person.email}`}><Mail size={13} aria-hidden="true" />{input.person.email}</a>
        <a href={`tel:${input.person.phone}`}><Phone size={13} aria-hidden="true" />{input.person.phone}</a>
      </div>
      <div className="form-admin-row-fee">
        <strong>{totals.total === 0 ? 'Free' : moneyInr(totals.total)}</strong>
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
          {REGISTRATION_STATUSES.map(s => <option value={s} key={s}>{REGISTRATION_STATUS_LABELS[s]}</option>)}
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

interface FilterSelectOption {
  value: string;
  label: string;
  sublabel?: string;
}

interface FilterSelectGroup {
  key: string;
  label: string;
  dot?: 'ongoing' | 'upcoming' | 'completed';
  options: FilterSelectOption[];
}

function FilterSelect({
  label,
  value,
  placeholder,
  options,
  groups,
  emptyText = 'No options available',
  onChange,
}: {
  label: string;
  value: string;
  placeholder: string;
  options?: FilterSelectOption[];
  groups?: FilterSelectGroup[];
  emptyText?: string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleOutside(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const allOptions = [
    ...(options ?? []),
    ...(groups ? groups.flatMap(g => g.options) : []),
  ];
  const selected = value ? allOptions.find(opt => opt.value === value) : undefined;
  const triggerText = selected
    ? (selected.sublabel ? `${selected.label} · ${selected.sublabel}` : selected.label)
    : placeholder;

  return (
    <div className="form-admin-filter-field" ref={rootRef}>
      <span>{label}</span>
      <div className={`form-admin-cselect${open ? ' is-open' : ''}`}>
        <button
          type="button"
          className="form-admin-cselect-trigger"
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={() => setOpen(o => !o)}
        >
          <span className={`form-admin-cselect-value${selected ? '' : ' is-placeholder'}`}>
            {triggerText}
          </span>
          <ChevronDown size={15} className="form-admin-cselect-chevron" aria-hidden="true" />
        </button>
        {open && (
          <div className="form-admin-cselect-menu" role="listbox" aria-label={label}>
            <button
              type="button"
              role="option"
              aria-selected={value === ''}
              className={`form-admin-cselect-option${value === '' ? ' is-selected' : ''}`}
              onClick={() => { onChange(''); setOpen(false); }}
            >
              <span className="form-admin-cselect-option-text">
                <span className="form-admin-cselect-option-main">{placeholder}</span>
              </span>
              {value === '' && <Check size={14} className="form-admin-cselect-check" aria-hidden="true" />}
            </button>
            {allOptions.length === 0 && (
              <div className="form-admin-cselect-empty">{emptyText}</div>
            )}
            {options && options.length > 0 && (
              <div className="form-admin-cselect-group">
                {options.map(opt => {
                  const isSelected = opt.value === value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      className={`form-admin-cselect-option${isSelected ? ' is-selected' : ''}`}
                      onClick={() => { onChange(opt.value); setOpen(false); }}
                    >
                      <span className="form-admin-cselect-option-text">
                        <span className="form-admin-cselect-option-main">{opt.label}</span>
                        {opt.sublabel && <span className="form-admin-cselect-option-sub">{opt.sublabel}</span>}
                      </span>
                      {isSelected && <Check size={14} className="form-admin-cselect-check" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            )}
            {groups?.map(group => (
              <div key={group.key} className="form-admin-cselect-group">
                <div className="form-admin-cselect-group-label">
                  {group.dot && <span className={`form-admin-cselect-group-dot is-${group.dot}`} aria-hidden="true" />}
                  {group.label}
                </div>
                {group.options.map(opt => {
                  const isSelected = opt.value === value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      className={`form-admin-cselect-option${isSelected ? ' is-selected' : ''}`}
                      onClick={() => { onChange(opt.value); setOpen(false); }}
                    >
                      <span className="form-admin-cselect-option-text">
                        <span className="form-admin-cselect-option-main">{opt.label}</span>
                        {opt.sublabel && <span className="form-admin-cselect-option-sub">{opt.sublabel}</span>}
                      </span>
                      {isSelected && <Check size={14} className="form-admin-cselect-check" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function classifyEventTiming(event: EventRecord, today: string): 'ongoing' | 'upcoming' | 'completed' {
  if (event.status === 'completed') return 'completed';
  const start = event.startDate || '';
  const end = event.endDate || start;
  if (start && start <= today && end >= today) return 'ongoing';
  if (start && start > today) return 'upcoming';
  return 'completed';
}

export default function FormAdminPanel({
  refreshVersion = 0,
  onNewCountChange,
  events = [],
}: {
  refreshVersion?: number;
  onNewCountChange?: (count: number) => void;
  events?: EventRecord[];
}) {
  const [records, setRecords] = useState<RegistrationRecord[]>([]);
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('pending');
  const [programme, setProgramme] = useState('');
  const [level, setLevel] = useState('');
  const [dateStart, setDateStart] = useState('');
  const [dateEnd, setDateEnd] = useState('');
  const [filterOpen, setFilterOpen] = useState(false);
  const [draftProgramme, setDraftProgramme] = useState('');
  const [draftLevel, setDraftLevel] = useState('');
  const [draftDateValue, setDraftDateValue] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [syncingZoho, setSyncingZoho] = useState(false);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);
  const [notice, setNotice] = useState('');

  const activeFilterCount = (programme ? 1 : 0) + (level ? 1 : 0) + (dateStart ? 1 : 0);

  const levelOptionsByCategory = useMemo(() => {
    const categories = draftProgramme ? [draftProgramme] : REGISTRATION_CATEGORIES;
    return categories
      .map(cat => ({
        category: cat,
        items: REGISTRATION_PRODUCTS.filter(
          p => p.category === cat && !(cat === 'Chakra Meditation' && /bundle/i.test(p.name)),
        ),
      }))
      .filter(group => group.items.length > 0);
  }, [draftProgramme]);

  const sessionDateGroups = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const programmeMatches = events.filter(e => e.startDate && eventMatchesProgramme(e, draftProgramme));
    const filtered = draftLevel
      ? programmeMatches.filter(e => eventMatchesLevel(e, draftLevel))
      : programmeMatches;
    const buckets: Record<'ongoing' | 'upcoming' | 'completed', Map<string, { value: string; label: string; sublabel?: string; startDate: string; endDate: string }>> = {
      ongoing: new Map(),
      upcoming: new Map(),
      completed: new Map(),
    };
    for (const event of filtered) {
      const start = event.startDate;
      const end = event.endDate || event.startDate;
      const value = `${start}|${end}`;
      const bucket = buckets[classifyEventTiming(event, today)];
      if (!bucket.has(value)) {
        bucket.set(value, {
          value,
          label: formatSessionDateRange(start, end),
          sublabel: event.title || undefined,
          startDate: start,
          endDate: end,
        });
      }
    }
    const sortAsc = (a: { startDate: string; endDate: string }, b: { startDate: string; endDate: string }) =>
      a.startDate.localeCompare(b.startDate) || a.endDate.localeCompare(b.endDate);
    const sortDesc = (a: { startDate: string; endDate: string }, b: { startDate: string; endDate: string }) =>
      b.startDate.localeCompare(a.startDate) || b.endDate.localeCompare(a.endDate);
    return ([
      { key: 'ongoing', label: 'Ongoing', dot: 'ongoing', options: [...buckets.ongoing.values()].sort(sortAsc) },
      { key: 'upcoming', label: 'Upcoming', dot: 'upcoming', options: [...buckets.upcoming.values()].sort(sortAsc) },
      { key: 'completed', label: 'Completed', dot: 'completed', options: [...buckets.completed.values()].sort(sortDesc) },
    ] satisfies FilterSelectGroup[]).filter(group => group.options.length > 0);
  }, [events, draftProgramme, draftLevel]);

  const hasSessionDateOptions = sessionDateGroups.length > 0;

  const buildFilterParams = useCallback((targetPage: number) => {
    const params = new URLSearchParams({ q: search, status, page: String(targetPage) });
    if (programme) params.set('programme', programme);
    if (level) params.set('level', level);
    if (dateStart) params.set('dateStart', dateStart);
    if (dateEnd) params.set('dateEnd', dateEnd);
    return params;
  }, [search, status, programme, level, dateStart, dateEnd]);

  const load = useCallback(async (signal: AbortSignal) => {
    setLoading(true); setError('');
    try {
      const response = await fetch(`/api/forms?${buildFilterParams(page)}`, { cache: 'no-store', signal });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to load submissions.');
      if (!signal.aborted) {
        setRecords(data.submissions);
        setTotal(data.total);
        if (typeof data.newCount === 'number') onNewCountChange?.(data.newCount);
      }
    } catch (error) { if (!signal.aborted) setError(error instanceof Error ? error.message : 'Unable to load submissions.'); }
    finally { if (!signal.aborted) setLoading(false); }
  }, [buildFilterParams, page, onNewCountChange]);
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => void load(controller.signal), 0);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [load, version, refreshVersion]);

  function openOrToggleFilters() {
    if (!filterOpen) {
      setDraftProgramme(programme);
      setDraftLevel(level);
      setDraftDateValue(dateStart ? `${dateStart}|${dateEnd || dateStart}` : '');
    }
    setFilterOpen(o => !o);
  }

  function applyFilters() {
    let nextStart = '';
    let nextEnd = '';
    if (draftDateValue) {
      const [s, e] = draftDateValue.split('|');
      nextStart = s || '';
      nextEnd = e || '';
    }
    setProgramme(draftProgramme);
    setLevel(draftLevel);
    setDateStart(nextStart);
    setDateEnd(nextEnd);
    setStatus('all');
    setPage(1);
    setFilterOpen(false);
  }

  function clearAllFilters() {
    setQuery('');
    setSearch('');
    setProgramme('');
    setLevel('');
    setDateStart('');
    setDateEnd('');
    setDraftProgramme('');
    setDraftLevel('');
    setDraftDateValue('');
    setStatus('all');
    setPage(1);
  }

  async function syncFromZoho() {
    setSyncingZoho(true); setError('');
    try {
      const response = await fetch('/api/forms/zoho-sync', { method: 'POST' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Zoho sync failed.');
      setNotice(data.updated > 0 ? `Synced ${data.updated} status ${data.updated === 1 ? 'change' : 'changes'} from Zoho CRM.` : `Zoho CRM is up to date (${data.checked} registrations checked).`);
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
        const response = await fetch(`/api/forms?${buildFilterParams(current)}`, { cache: 'no-store' });
        const data = await response.json(); if (!response.ok) throw new Error(data.error || 'Export failed.');
        all.push(...data.submissions); count = data.total; current++;
        if (data.submissions.length === 0) break;
      } while (all.length < count);
      exportCsv(all);
    } catch (error) { setError(error instanceof Error ? error.message : 'Unable to export.'); }
    finally { setExporting(false); }
  }
  const activeLevelProduct = level ? REGISTRATION_PRODUCTS.find(p => p.id === level) : undefined;
  const activeDateLabel = dateStart ? (dateEnd ? formatSessionDateRange(dateStart, dateEnd) : formatIsoDay(dateStart)) : '';
  const hasActiveFilters = Boolean(search || status !== 'all' || activeFilterCount > 0);
  return <div className="registration-admin">
    <section className="form-admin-panel" aria-labelledby="form-submissions-title">
      <header className="form-admin-panel-head"><div className="form-admin-panel-title"><span className="form-admin-title-icon"><ClipboardList size={18} aria-hidden="true" /></span><div><h2 id="form-submissions-title">Registrations</h2><p>Applications, attendee details and follow-ups.</p></div></div><div className="form-admin-panel-actions"><Link href="/registration" target="_blank" className="admin-btn"><ExternalLink size={15} aria-hidden="true" />Programme Registration</Link><button className="admin-btn is-primary" type="button" disabled={loading || exporting || total === 0} onClick={() => void downloadAll()}><Download size={15} aria-hidden="true" />{exporting ? 'Exporting…' : 'Export results'}</button></div></header>
      <div className="form-admin-status-tabs" role="group" aria-label="Filter registrations by status">{(['all', ...REGISTRATION_STATUSES] as const).map(s => <button key={s} type="button" aria-pressed={status === s} className={status === s ? 'is-active' : ''} onClick={() => { setStatus(s); setPage(1); }}>{s === 'all' ? 'All registrations' : REGISTRATION_STATUS_LABELS[s]}</button>)}</div>
      <div className="form-admin-toolbar"><form className="form-admin-search" onSubmit={e => { e.preventDefault(); setSearch(query.trim()); setPage(1); }}><label className="form-admin-search-input"><Search size={16} aria-hidden="true" /><span className="form-admin-sr-only">Search form submissions</span><input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search name, email, phone or reference" maxLength={200} /></label><button className="admin-btn" type="submit">Search</button></form><button className="admin-btn" type="button" onClick={() => void syncFromZoho()} disabled={loading || syncingZoho}><RefreshCw size={15} aria-hidden="true" />{syncingZoho ? 'Syncing…' : 'Sync Zoho'}</button><button className={`admin-btn form-admin-filter-toggle${filterOpen ? ' is-open' : ''}${activeFilterCount > 0 ? ' has-filters' : ''}`} type="button" aria-expanded={filterOpen} aria-controls="form-admin-filter-panel" onClick={openOrToggleFilters}><SlidersHorizontal size={15} aria-hidden="true" />Filter{activeFilterCount > 0 && <span className="form-admin-filter-count">{activeFilterCount}</span>}</button></div>
      {filterOpen && (
        <div id="form-admin-filter-panel" className="form-admin-filter-panel" role="region" aria-label="Filter registrations">
          <div className="form-admin-filter-grid">
            <FilterSelect
              label="Programme"
              value={draftProgramme}
              placeholder="All programmes"
              options={REGISTRATION_CATEGORIES.map(category => ({
                value: category,
                label: category,
              }))}
              onChange={next => {
                setDraftProgramme(next);
                if (draftLevel) {
                  const matched = REGISTRATION_PRODUCTS.find(p => p.id === draftLevel);
                  if (next && matched && matched.category !== next) setDraftLevel('');
                }
                setDraftDateValue('');
              }}
            />
            <FilterSelect
              label="Level"
              value={draftLevel}
              placeholder="All levels"
              options={draftProgramme
                ? levelOptionsByCategory.flatMap(group =>
                  group.items.map(p => ({
                    value: p.id,
                    label: formatLevelLabel(p.category, p.name),
                  })),
                )
                : undefined}
              groups={!draftProgramme
                ? levelOptionsByCategory.map(group => ({
                  key: group.category,
                  label: group.category,
                  options: group.items.map(p => ({
                    value: p.id,
                    label: formatLevelLabel(p.category, p.name),
                  })),
                }))
                : undefined}
              onChange={next => {
                setDraftLevel(next);
                setDraftDateValue('');
              }}
            />
            <FilterSelect
              label="Attended date"
              value={draftDateValue}
              placeholder={hasSessionDateOptions ? 'All dates' : 'No matching events'}
              groups={sessionDateGroups}
              emptyText="No ongoing, upcoming, or completed events match."
              onChange={next => setDraftDateValue(next)}
            />
          </div>
          <div className="form-admin-filter-actions">
            <p className="form-admin-filter-hint">Applies across all submissions (use the status tabs above to narrow).</p>
            <div className="form-admin-filter-btns">
              <button
                type="button"
                className="admin-btn"
                onClick={() => {
                  setDraftProgramme('');
                  setDraftLevel('');
                  setDraftDateValue('');
                }}
              >
                Reset
              </button>
              <button
                type="button"
                className="admin-btn is-primary"
                onClick={applyFilters}
              >
                Apply filters
              </button>
            </div>
          </div>
        </div>
      )}
      <div className="form-admin-results" role="status">
        <div className="form-admin-active-filters">
          <span>{loading ? 'Loading submissions…' : `${total} ${total === 1 ? 'submission' : 'submissions'}${search ? ` matching “${search}”` : ''}`}</span>
          {programme && <span className="form-admin-filter-chip">{programme}</span>}
          {activeLevelProduct && <span className="form-admin-filter-chip">{formatLevelLabel(activeLevelProduct.category, activeLevelProduct.name)}</span>}
          {activeDateLabel && <span className="form-admin-filter-chip">{activeDateLabel}</span>}
        </div>
        {hasActiveFilters && <button type="button" onClick={clearAllFilters}>Clear filters</button>}
      </div>
      {notice && <p className="form-admin-notice" role="status">{notice}</p>}
      {error && <div className="form-admin-error" role="alert">{error}<button type="button" onClick={() => setVersion(v => v + 1)}>Try again</button></div>}
      {loading && <div className="form-admin-loading"><LoaderCircle size={20} aria-hidden="true" /><span>Loading applications</span></div>}
      {!loading && !error && records.length === 0 && <div className="form-admin-empty"><span className="form-admin-empty-icon"><ClipboardList size={24} aria-hidden="true" /></span><h3>{status === 'archived' && !search && activeFilterCount === 0 ? 'No archived submissions' : hasActiveFilters ? 'No matching submissions' : 'No registrations yet'}</h3><p>{status === 'archived' && !search && activeFilterCount === 0 ? 'Archive submissions from any tab first, then restore or permanently delete them here.' : hasActiveFilters ? 'Try another search or clear the filters.' : 'Applications submitted through Programme Registration will appear here.'}</p>{!search && status === 'all' && activeFilterCount === 0 && <Link className="admin-btn" href="/registration" target="_blank"><ExternalLink size={14} aria-hidden="true" />Open Programme Registration</Link>}</div>}
      {!loading && !error && records.length > 0 && <div className="form-admin-list">{records.map(record => <SubmissionRow key={`${record.id}-${record.updatedAt}`} record={record} events={events} onSave={updated => { setRecords(old => old.map(r => r.id === updated.id ? updated : r)); setVersion(v => v + 1); }} onDelete={deleted => { setRecords(old => old.filter(r => r.id !== deleted.id)); setVersion(v => v + 1); }} />)}</div>}
      {!loading && total > 25 && <nav className="form-admin-pagination" aria-label="Submission pages"><button className="admin-btn" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button><span>Page {page} of {Math.ceil(total / 25)}</span><button className="admin-btn" disabled={page * 25 >= total} onClick={() => setPage(p => p + 1)}>Next</button></nav>}
    </section>
  </div>;
}
