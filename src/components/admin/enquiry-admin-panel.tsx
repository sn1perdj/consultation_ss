'use client';

import { useMemo, useState } from 'react';
import {
  BookOpen,
  Calendar,
  Check,
  ChevronDown,
  Copy,
  Download,
  Mail,
  MessageSquareHeart,
  Phone,
  RefreshCw,
  Search,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { ENQUIRY_STATUS_LABELS, ENQUIRY_STATUSES, ENQUIRY_TOPICS, type EnquiryRecord, type EnquiryStatus } from '@/lib/events-types';
import '@/styles/registration-admin.css';

const ENQUIRY_STATUS_CLASS: Record<EnquiryStatus, string> = {
  new: 'is-pending',
  contacted: 'is-contacted',
  follow_up: 'is-follow-up',
  converted: 'is-attended',
  resolved: 'is-confirmed',
  junk: 'is-cancelled',
};

function exportEnquiriesCsv(records: EnquiryRecord[]) {
  const cell = (v: unknown) => {
    let s = String(v ?? '');
    if (/^[\s]*[=+@-]/.test(s) || /^[\t\r\n]/.test(s)) s = `'${s}`;
    return `"${s.replaceAll('"', '""')}"`;
  };
  const rows = [
    ['Reference', 'Date', 'Status', 'Name', 'Topic', 'Email', 'Phone', 'Message', 'Admin Notes'],
    ...records.map(r => [
      r.refCode,
      r.createdAt,
      r.status,
      r.fullName,
      r.topic,
      r.email,
      r.phone,
      r.message,
      r.adminNotes,
    ]),
  ];
  const url = URL.createObjectURL(
    new Blob(['\uFEFF' + rows.map(row => row.map(cell).join(',')).join('\r\n')], {
      type: 'text/csv;charset=utf-8',
    }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = `enquiries-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function EnquiryRow({
  record,
  onStatusChange,
  onDelete,
}: {
  record: EnquiryRecord;
  onStatusChange: (record: EnquiryRecord, status: EnquiryStatus) => Promise<void>;
  onDelete: (record: EnquiryRecord) => Promise<void>;
}) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);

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

  async function handleStatus(nextStatus: EnquiryStatus) {
    setSaving(true);
    try {
      await onStatusChange(record, nextStatus);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(event: React.MouseEvent<HTMLButtonElement>) {
    event.stopPropagation();
    setSaving(true);
    try {
      await onDelete(record);
    } finally {
      setSaving(false);
    }
  }

  const isNew = record.status === 'new';

  return (
    <article
      className={`form-admin-row-wrap${isNew ? ' is-pending' : ''}${expanded ? ' is-expanded' : ''}`}
      aria-labelledby={`enq-name-${record.id}`}
    >
      <div
        className="form-admin-row enquiry-admin-row"
        role="button"
        tabIndex={0}
        aria-expanded={expanded}
        onClick={() => setExpanded(open => !open)}
        onKeyDown={e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setExpanded(open => !open);
          }
        }}
      >
        <span className="enquiry-mobile-avatar" aria-hidden="true">
          <User size={18} strokeWidth={2} />
        </span>

        <div className="form-admin-row-left">
          <div className="form-admin-applicant">
            <div>
              <h3 id={`enq-name-${record.id}`}>{record.fullName}</h3>
              <span className="form-admin-ref-wrap">
                <span className="form-admin-reference">{record.refCode}</span>
                <button
                  type="button"
                  className={`form-admin-copy-btn${copied ? ' is-copied' : ''}`}
                  aria-label={copied ? `Copied ${record.refCode}` : `Copy enquiry reference ${record.refCode}`}
                  title={copied ? 'Copied!' : 'Copy enquiry reference'}
                  onClick={e => void copyRefCode(e)}
                >
                  {copied ? <Check size={12} aria-hidden="true" /> : <Copy size={12} aria-hidden="true" />}
                </button>
              </span>
            </div>
          </div>
        </div>

        <div className="form-admin-row-programme enquiry-admin-message-col">
          <strong>
            <BookOpen size={12} className="enquiry-mobile-topic-icon" aria-hidden="true" />
            {record.topic}
          </strong>
          <span className="enquiry-admin-preview">{record.message.replace(/\s+/g, ' ')}</span>
        </div>

        <div className="form-admin-row-contact" onClick={e => e.stopPropagation()}>
          {record.email && (
            <a href={`mailto:${record.email}`}>
              <Mail size={13} aria-hidden="true" />
              {record.email}
            </a>
          )}
          <a href={`tel:${record.phone}`}>
            <Phone size={13} aria-hidden="true" />
            {record.phone}
          </a>
        </div>

        <div className="form-admin-row-fee">
          <time dateTime={record.createdAt}>
            <Calendar size={11} className="enquiry-mobile-date-icon" aria-hidden="true" />
            {new Date(record.createdAt).toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })}
          </time>
        </div>

        <div className="form-admin-row-checks enquiry-admin-mobile-checks" onClick={e => e.stopPropagation()}>
          <span className="form-admin-mobile-meta">
            <span className="form-admin-mobile-ref-wrap">
              <span className="form-admin-mobile-ref">{record.refCode}</span>
              <button
                type="button"
                className={`form-admin-mobile-copy-btn${copied ? ' is-copied' : ''}`}
                aria-label={copied ? `Copied ${record.refCode}` : `Copy enquiry reference ${record.refCode}`}
                title={copied ? 'Copied!' : 'Copy enquiry reference'}
                onClick={e => void copyRefCode(e)}
              >
                {copied ? <Check size={11} aria-hidden="true" /> : <Copy size={11} aria-hidden="true" />}
              </button>
            </span>
          </span>
        </div>

        <div className="form-admin-row-actions" onClick={e => e.stopPropagation()}>
          <select
            className={`form-admin-quick-select ${ENQUIRY_STATUS_CLASS[record.status]}`}
            aria-label={`Change status for ${record.fullName}`}
            value={record.status}
            disabled={saving}
            onChange={e => void handleStatus(e.target.value as EnquiryStatus)}
          >
            {ENQUIRY_STATUSES.map(s => (
              <option value={s} key={s}>
                {ENQUIRY_STATUS_LABELS[s]}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="enquiry-admin-delete-btn"
            disabled={saving}
            aria-label={`Delete enquiry ${record.refCode}`}
            title="Delete enquiry"
            onClick={e => void handleDelete(e)}
          >
            <Trash2 size={14} aria-hidden="true" />
          </button>
        </div>

        <span className="form-admin-row-chevron" aria-hidden="true">
          <ChevronDown size={18} />
        </span>
      </div>

      {expanded && (
        <div
          className="enquiry-mobile-modal-backdrop"
          role="presentation"
          onClick={() => setExpanded(false)}
        >
          <div
            className="enquiry-mobile-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby={`enq-modal-title-${record.id}`}
            onClick={e => e.stopPropagation()}
          >
            <div className="enquiry-mobile-modal-head">
              <div>
                <h3 id={`enq-modal-title-${record.id}`}>{record.fullName}</h3>
                <span className="form-admin-mobile-ref-wrap">
                  <span className="form-admin-mobile-ref">{record.refCode}</span>
                  <button
                    type="button"
                    className={`form-admin-mobile-copy-btn${copied ? ' is-copied' : ''}`}
                    aria-label={copied ? `Copied ${record.refCode}` : `Copy enquiry reference ${record.refCode}`}
                    onClick={e => void copyRefCode(e)}
                  >
                    {copied ? <Check size={11} aria-hidden="true" /> : <Copy size={11} aria-hidden="true" />}
                  </button>
                </span>
              </div>
              <button
                type="button"
                className="enquiry-mobile-modal-close"
                aria-label="Close"
                onClick={() => setExpanded(false)}
              >
                <X size={15} aria-hidden="true" />
              </button>
            </div>

            <div className="enquiry-mobile-modal-body">
              <div className="enquiry-mobile-modal-row">
                <div>
                  <span className="enquiry-admin-expanded-label">Topic</span>
                  <strong>{record.topic}</strong>
                </div>
                <div>
                  <span className="enquiry-admin-expanded-label">Date</span>
                  <strong>
                    {new Date(record.createdAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </strong>
                </div>
              </div>

              {(record.email || record.phone) && (
                <div className="enquiry-admin-mobile-contacts">
                  {record.email && (
                    <a href={`mailto:${record.email}`}>
                      <Mail size={12} aria-hidden="true" />
                      {record.email}
                    </a>
                  )}
                  {record.phone && (
                    <a href={`tel:${record.phone}`}>
                      <Phone size={12} aria-hidden="true" />
                      {record.phone}
                    </a>
                  )}
                </div>
              )}

              <div className="enquiry-mobile-modal-msg">
                <span className="enquiry-admin-expanded-label">Message</span>
                <p>{record.message}</p>
              </div>
            </div>

            <div className="enquiry-mobile-modal-foot">
              <select
                className={`form-admin-quick-select ${ENQUIRY_STATUS_CLASS[record.status]}`}
                aria-label={`Change status for ${record.fullName}`}
                value={record.status}
                disabled={saving}
                onChange={e => void handleStatus(e.target.value as EnquiryStatus)}
              >
                {ENQUIRY_STATUSES.map(s => (
                  <option value={s} key={s}>
                    {ENQUIRY_STATUS_LABELS[s]}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="enquiry-admin-delete-btn"
                disabled={saving}
                aria-label={`Delete enquiry ${record.refCode}`}
                onClick={e => void handleDelete(e)}
              >
                <Trash2 size={14} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      {expanded && (
        <div className="enquiry-admin-expanded enquiry-desktop-expanded">
          <span className="enquiry-admin-expanded-label">Message</span>
          <p>{record.message}</p>
        </div>
      )}
    </article>
  );
}

export default function EnquiryAdminPanel({
  enquiries,
  search,
  statusFilter,
  onSearchChange,
  onStatusFilterChange,
  onStatusChange,
  onDelete,
  onRefresh,
}: {
  enquiries: EnquiryRecord[];
  search: string;
  statusFilter: string;
  onSearchChange: (value: string) => void;
  onStatusFilterChange: (value: string) => void;
  onStatusChange: (record: EnquiryRecord, status: EnquiryStatus) => Promise<void>;
  onDelete: (record: EnquiryRecord) => Promise<void>;
  onRefresh?: () => Promise<void> | void;
}) {
  const [queryInput, setQueryInput] = useState(search);
  const [topicFilter, setTopicFilter] = useState('');
  const [syncingZoho, setSyncingZoho] = useState(false);
  const [syncNotice, setSyncNotice] = useState('');
  const [syncError, setSyncError] = useState('');

  async function syncFromZoho() {
    setSyncingZoho(true);
    setSyncNotice('');
    setSyncError('');
    try {
      const response = await fetch('/api/enquiries/zoho-sync', { method: 'POST' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Zoho sync failed.');
      setSyncNotice(
        data.updated > 0
          ? `Synced ${data.updated} status ${data.updated === 1 ? 'change' : 'changes'} from Zoho CRM.`
          : `Zoho CRM is up to date (${data.checked} leads checked).`,
      );
      await onRefresh?.();
    } catch (error) {
      setSyncError(error instanceof Error ? error.message : 'Unable to sync from Zoho CRM.');
    } finally {
      setSyncingZoho(false);
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enquiries.filter(enq => {
      if (statusFilter !== 'all' && enq.status !== statusFilter) return false;
      if (topicFilter && enq.topic !== topicFilter) return false;
      if (!q) return true;
      return [enq.refCode, enq.fullName, enq.email, enq.phone, enq.topic, enq.message]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [enquiries, search, statusFilter, topicFilter]);

  const hasActiveFilters = Boolean(search || topicFilter || statusFilter !== 'all');

  function clearFilters() {
    setQueryInput('');
    onSearchChange('');
    setTopicFilter('');
    onStatusFilterChange('all');
  }

  return (
    <div className="registration-admin">
      <section className="form-admin-panel" aria-labelledby="enquiry-panel-title">
        <header className="form-admin-panel-head">
          <div className="form-admin-panel-title">
            <span className="form-admin-title-icon">
              <MessageSquareHeart size={18} aria-hidden="true" />
            </span>
            <div>
              <h2 id="enquiry-panel-title">Enquiries</h2>
              <p>Website messages, questions and follow-ups.</p>
            </div>
          </div>
          <div className="form-admin-panel-actions">
            <button
              className="admin-btn is-primary"
              type="button"
              disabled={filtered.length === 0}
              onClick={() => exportEnquiriesCsv(filtered)}
            >
              <Download size={15} aria-hidden="true" />
              Export results
            </button>
          </div>
        </header>

        <div className="form-admin-status-tabs" role="group" aria-label="Filter enquiries by status">
          {(['all', ...ENQUIRY_STATUSES] as const).map(s => (
            <button
              key={s}
              type="button"
              aria-pressed={statusFilter === s}
              className={statusFilter === s ? 'is-active' : ''}
              onClick={() => onStatusFilterChange(s)}
            >
              {s === 'all' ? 'All enquiries' : ENQUIRY_STATUS_LABELS[s]}
            </button>
          ))}
        </div>

        <div className="form-admin-toolbar">
          <form
            className="form-admin-search"
            onSubmit={e => {
              e.preventDefault();
              onSearchChange(queryInput.trim());
            }}
          >
            <label className="form-admin-search-input">
              <Search size={16} aria-hidden="true" />
              <span className="form-admin-sr-only">Search enquiries</span>
              <input
                type="search"
                value={queryInput}
                onChange={e => setQueryInput(e.target.value)}
                placeholder="Search name, email, phone, reference or message"
                maxLength={200}
              />
            </label>
            <button className="admin-btn" type="submit">
              Search
            </button>
          </form>

          <button
            className="admin-btn"
            type="button"
            onClick={() => void syncFromZoho()}
            disabled={syncingZoho}
          >
            <RefreshCw size={15} aria-hidden="true" />
            {syncingZoho ? 'Syncing…' : 'Sync Zoho'}
          </button>
          <select
            className="enquiry-admin-topic-select"
            aria-label="Filter enquiries by topic"
            value={topicFilter}
            onChange={e => setTopicFilter(e.target.value)}
          >
            <option value="">All topics</option>
            {ENQUIRY_TOPICS.map(topic => (
              <option key={topic} value={topic}>
                {topic}
              </option>
            ))}
          </select>
        </div>

        <div className="form-admin-results" role="status">
          <div className="form-admin-active-filters">
            <span>
              {`${filtered.length} ${filtered.length === 1 ? 'enquiry' : 'enquiries'}${search ? ` matching “${search}”` : ''}`}
            </span>
            {topicFilter && <span className="form-admin-filter-chip">{topicFilter}</span>}
          </div>
          {hasActiveFilters && (
            <button type="button" onClick={clearFilters}>
              Clear filters
            </button>
          )}
        </div>

        {syncNotice && <p className="form-admin-notice" role="status">{syncNotice}</p>}
        {syncError && <div className="form-admin-error" role="alert">{syncError}</div>}

        {filtered.length === 0 ? (
          <div className="form-admin-empty">
            <span className="form-admin-empty-icon">
              <MessageSquareHeart size={24} aria-hidden="true" />
            </span>
            <h3>{enquiries.length === 0 ? 'No enquiries yet' : 'No matching enquiries'}</h3>
            <p>
              {enquiries.length === 0
                ? 'New messages submitted through the website will appear here.'
                : 'Try another search or clear the filters.'}
            </p>
          </div>
        ) : (
          <div className="form-admin-list">
            {filtered.map(enq => (
              <EnquiryRow
                key={enq.id}
                record={enq}
                onStatusChange={onStatusChange}
                onDelete={onDelete}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
