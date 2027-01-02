'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type ReactNode, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, Calendar, Check, CheckCircle2, ChevronRight, ClipboardList, Copy, HeartHandshake, LockKeyhole, Pencil, Plus, RotateCcw, Trash2, UserCheck, Users } from 'lucide-react';
import PhoneInput from '@/components/phone-input';
import IdentityUpload from '@/components/identity-upload';
import MobileSelect from '@/components/mobile-select';
import { type EventRecord } from '@/lib/events-types';
import { findMatchingEvent, formatRegistrationEventDate } from '@/lib/registration-events';
import { ageOnDate, emptyDependent, emptyRegistration, GENDERS, hasInPersonProgramme, isProductAvailable, isSessionAvailable, MARITAL_STATUSES, moneyInr, personFullName, productSessions, REFERRAL_SOURCES, REGISTRATION_CATEGORIES, REGISTRATION_PRODUCTS, registrationTotals, RELATIONSHIPS, SEAT_OPTIONS, selectedProducts, validateRegistration, VOLUNTEER_SKILLS, type RegistrationAddress, type RegistrationDependent, type RegistrationErrors, type RegistrationInput } from '@/lib/registration';

const steps = ['Your details', 'Your programme', 'Attendees & ID', 'Review & pay'];
const descriptions = ['Enter the main applicant information. You must be 18 or older.', 'Choose one or more products and the dates you want to attend.', 'Choose seats and add minor or adult attendees.', 'Review the calculation and choose token or full payment online.'];
const countries = ['India', 'United States', 'United Kingdom', 'Canada', 'Australia', 'United Arab Emirates', 'Singapore', 'Germany', 'France', 'New Zealand', 'South Africa', 'Nepal', 'Sri Lanka'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function daysInMonth(year: number, month: number): number {
  if (!month) return 31;
  return new Date(year || 2000, month, 0).getDate();
}
function DobInput({
  id,
  value,
  max,
  onChange,
  inputProps,
}: {
  id: string;
  value: string;
  max: string;
  onChange: (value: string) => void;
  inputProps: Record<string, unknown>;
}) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const vy = match?.[1] ?? '';
  const vm = match?.[2] ?? '';
  const vd = match?.[3] ?? '';
  const [partial, setPartial] = useState({ y: '', m: '', d: '' });
  const [dateError, setDateError] = useState('');
  const y = vy || partial.y;
  const m = vm || partial.m;
  const d = vd || partial.d;
  const maxYear = Number(max.slice(0, 4)) || new Date().getFullYear();
  const years = Array.from({ length: 111 }, (_, i) => String(maxYear - i));
  const selectedMonthIndex = m ? Number(m) : 0;
  const monthLabel = selectedMonthIndex ? MONTHS[selectedMonthIndex - 1] : '';
  const maxValidDay = selectedMonthIndex
    ? daysInMonth(y ? Number(y) : 2000, selectedMonthIndex)
    : 31;

  const dayOptions = Array.from({ length: 31 }, (_, i) => {
    const dayStr = String(i + 1).padStart(2, '0');
    const impossible = Boolean(selectedMonthIndex) && i + 1 > maxValidDay;
    return { value: dayStr, label: dayStr, disabled: impossible };
  });
  const monthOptions = MONTHS.map((label, idx) => ({
    value: String(idx + 1).padStart(2, '0'),
    label,
  }));
  const yearOptions = years.map(year => ({ value: year, label: year }));

  function update(nextY: string, nextM: string, nextD: string) {
    const mNum = nextM ? Number(nextM) : 0;
    const dNum = nextD ? Number(nextD) : 0;
    const limit = mNum ? daysInMonth(nextY ? Number(nextY) : 2000, mNum) : 31;

    if (mNum && dNum && dNum > limit) {
      const mName = MONTHS[mNum - 1];
      setPartial({ y: nextY, m: nextM, d: nextD });
      setDateError(
        nextY
          ? `${mName} ${nextY} has only ${limit} days — please select a valid date.`
          : `${mName} has at most ${limit} days — please select a valid date.`
      );
      if (value) onChange('');
      return;
    }

    setDateError('');
    if (nextY && nextM && nextD) {
      setPartial({ y: '', m: '', d: '' });
      onChange(`${nextY}-${nextM}-${nextD}`);
    } else {
      setPartial({ y: nextY, m: nextM, d: nextD });
      if (value) onChange('');
    }
  }

  return (
    <>
      <input
        {...inputProps}
        className="ds-input reg-dob-native"
        type="date"
        value={value}
        max={max}
        onChange={e => onChange(e.target.value)}
      />
      <div className="reg-dob-mobile" role="group" aria-labelledby={`${id}-label`}>
        <MobileSelect
          className="reg-dob-select"
          value={d}
          placeholder="Day"
          sheetTitle="Select day"
          options={dayOptions}
          invalid={Boolean(dateError)}
          ariaLabel="Birth day"
          onChange={nextD => update(y, m, nextD)}
        />
        <MobileSelect
          className="reg-dob-select"
          value={m}
          placeholder="Month"
          sheetTitle="Select month"
          options={monthOptions}
          invalid={Boolean(dateError)}
          ariaLabel="Birth month"
          onChange={nextM => update(y, nextM, d)}
        />
        <MobileSelect
          className="reg-dob-select"
          value={y}
          placeholder="Year"
          sheetTitle={monthLabel ? `Select year (${monthLabel})` : 'Select year'}
          options={yearOptions}
          invalid={Boolean(dateError)}
          ariaLabel="Birth year"
          onChange={nextY => update(nextY, m, d)}
        />
      </div>
      {dateError && (
        <p className="reg-field-error reg-dob-error" role="alert">
          {dateError}
        </p>
      )}
    </>
  );
}
function EmergencyPhoneInput({
  id,
  value,
  defaultCountry,
  defaultCode,
  onChange,
  error,
}: {
  id: string;
  value: string;
  defaultCountry: string;
  defaultCode: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  const match = /^(\+\d{1,4})\s+(.*)$/.exec(value.trim());
  const [codeState, setCodeState] = useState({
    phoneCountry: defaultCountry || 'IN',
    phoneCode: match?.[1] || defaultCode || '+91',
  });
  const phoneNumber = match ? match[2] : value.replace(/^\+\d{1,4}\s*/, '');
  const activeCode = match?.[1] || codeState.phoneCode;

  return (
    <PhoneInput
      id={id}
      value={{
        phoneCountry: codeState.phoneCountry,
        phoneCode: activeCode,
        phoneNumber,
        phone: value,
      }}
      error={error}
      onChange={partial => {
        const nextCountry = partial.phoneCountry ?? codeState.phoneCountry;
        const nextCode = partial.phoneCode ?? activeCode;
        const nextNumber = partial.phoneNumber !== undefined ? partial.phoneNumber : phoneNumber;
        if (partial.phoneCountry || partial.phoneCode) {
          setCodeState({ phoneCountry: nextCountry, phoneCode: nextCode });
        }
        const trimmed = nextNumber.trim();
        onChange(trimmed ? `${nextCode} ${trimmed}` : '');
      }}
    />
  );
}
const DRAFT_STORAGE_KEY = 'shiva-science-registration-draft-v1';
const DRAFT_TTL_MS = 60 * 60 * 1000;
interface StoredRegistrationDraft {
  input: RegistrationInput;
  category: string;
  step: number;
  startedAt: number;
}
function clearStoredDraft() {
  try { localStorage.removeItem(DRAFT_STORAGE_KEY); } catch { /* Ignore storage restrictions. */ }
}
function hasDraftContent(input: RegistrationInput, category: string, step: number): boolean {
  if (step > 0 || category || input.selections.length > 0 || input.dependents.length > 0) return true;
  if (input.message || input.volunteerReason || input.volunteerSkills.length > 0 || input.referral || input.seat) return true;
  const defaults = emptyRegistration().person;
  return (Object.keys(defaults) as Array<keyof typeof defaults>).some(key => input.person[key] !== defaults[key]);
}
function Field({ id, label, error, required, children }: { id: string; label: string; error?: string; required?: boolean; children: ReactNode }) {
  return <div className={`reg-field${error ? ' has-error' : ''}`}><label htmlFor={id}>{label}{required && <span aria-hidden="true"> *</span>}</label>{children}{error && <small className="reg-field-error" id={`${id}-error`}>{error}</small>}</div>;
}
export default function RegistrationForm() {
  const [input, setInput] = useState<RegistrationInput>(emptyRegistration);
  const [category, setCategory] = useState('');
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<RegistrationErrors>({});
  const [files, setFiles] = useState<Record<string, File>>({});
  const [processing, setProcessing] = useState(false);
  const [sending, setSending] = useState(false);
  const [requestError, setRequestError] = useState('');
  const [reference, setReference] = useState('');
  const [copiedRef, setCopiedRef] = useState(false);
  const [events, setEvents] = useState<EventRecord[]>([]);
  const draftStartedAt = useRef<number | null>(null);
  const draftHydrated = useRef(false);
  const expiryTimer = useRef<number | null>(null);
  const submissionKey = useRef(''), submissionToken = useRef('');
  const heading = useRef<HTMLHeadingElement>(null);
  const stopExpiryTimer = useCallback(() => {
    if (expiryTimer.current !== null) {
      window.clearTimeout(expiryTimer.current);
      expiryTimer.current = null;
    }
  }, []);
  const scheduleExpiry = useCallback((startedAt: number) => {
    stopExpiryTimer();
    const remaining = Math.max(0, DRAFT_TTL_MS - (Date.now() - startedAt));
    expiryTimer.current = window.setTimeout(() => {
      clearStoredDraft();
      draftStartedAt.current = null;
      expiryTimer.current = null;
      setInput(emptyRegistration());
      setCategory('');
      setStep(0);
      setFiles({});
      setErrors({});
      setRequestError('Your previous session expired after 60 minutes. Please start again from Step 1.');
    }, remaining);
  }, [stopExpiryTimer]);
  useEffect(() => {
    let restoreTimer: number | null = null;
    try {
      const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<StoredRegistrationDraft>;
        const validStep = typeof parsed.step === 'number' && parsed.step >= 0 && parsed.step <= 3;
        const validTime = typeof parsed.startedAt === 'number' && Number.isFinite(parsed.startedAt);
        if (!parsed.input || typeof parsed.input !== 'object' || !validStep || !validTime) {
          clearStoredDraft();
        } else if (Date.now() - parsed.startedAt! >= DRAFT_TTL_MS) {
          clearStoredDraft();
          restoreTimer = window.setTimeout(() => {
            setRequestError('Your previous session expired after 60 minutes. Please start again from Step 1.');
          }, 0);
        } else {
          const base = emptyRegistration();
          const savedPerson = parsed.input.person && typeof parsed.input.person === 'object' ? parsed.input.person : {};
          const restoredSelections = (Array.isArray(parsed.input.selections) ? parsed.input.selections : []).filter(s => {
            const p = REGISTRATION_PRODUCTS.find(item => item.id === s.productId);
            return p ? isProductAvailable(p) : false;
          });
          const restoredInput: RegistrationInput = {
            ...base,
            ...parsed.input,
            person: { ...base.person, ...savedPerson },
            selections: restoredSelections,
            productId: restoredSelections[0]?.productId || '',
            dependents: Array.isArray(parsed.input.dependents) ? parsed.input.dependents : [],
            volunteerSkills: Array.isArray(parsed.input.volunteerSkills) ? parsed.input.volunteerSkills : [],
          };
          const restoredCategory = typeof parsed.category === 'string' ? parsed.category : '';
          const restoredStep = parsed.step!;
          const startedAt = parsed.startedAt!;
          draftStartedAt.current = startedAt;
          restoreTimer = window.setTimeout(() => {
            setInput(restoredInput);
            setCategory(restoredCategory);
            setStep(restoredStep);
            scheduleExpiry(startedAt);
          }, 0);
        }
      }
    } catch {
      clearStoredDraft();
    } finally {
      draftHydrated.current = true;
    }
    return () => {
      if (restoreTimer !== null) window.clearTimeout(restoreTimer);
      stopExpiryTimer();
    };
  }, [scheduleExpiry, stopExpiryTimer]);
  useEffect(() => {
    if (!draftHydrated.current || reference) return;
    if (!hasDraftContent(input, category, step)) return;
    if (draftStartedAt.current === null) {
      draftStartedAt.current = Date.now();
      scheduleExpiry(draftStartedAt.current);
    }
    try {
      const draft: StoredRegistrationDraft = { input, category, step, startedAt: draftStartedAt.current };
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
    } catch { /* Ignore storage quota or privacy restrictions. */ }
  }, [input, category, step, reference, scheduleExpiry]);
  useEffect(() => {
    let cancelled = false;
    fetch('/api/events', { cache: 'no-store' })
      .then(res => (res.ok ? res.json() : null))
      .then((data: { events?: EventRecord[] } | null) => {
        if (!cancelled && data && Array.isArray(data.events)) {
          setEvents(data.events);
        }
      })
      .catch(() => {
        // Keep form usable if events fail to load transiently.
      });
    return () => { cancelled = true; };
  }, []);
  const isProductSelectable = useCallback((p: (typeof REGISTRATION_PRODUCTS)[number], eventList: EventRecord[]) => {
    const isScheduledCategory = p.category === 'Chakra Meditation' || p.category === 'Healing Sessions' || p.category === 'Mahashivratri Programme';
    const matchedEvent = findMatchingEvent(p, eventList);
    const hasFutureDate = Boolean(matchedEvent) || (Boolean(p.startDate) && p.startDate > new Date().toISOString().slice(0, 10));
    return isProductAvailable(p) && (!isScheduledCategory || hasFutureDate);
  }, []);
  const products = selectedProducts(input), totals = registrationTotals(input);
  const inPerson = hasInPersonProgramme(input), volunteer = products.length === 1 && products[0].mode === 'Volunteer';
  const patch = (value: Partial<RegistrationInput>) => setInput(old => {
    const next = { ...old, ...value };
    if (value.selections) {
      const total = registrationTotals(next);
      next.paymentChoice = total.total === 0 ? 'none' : next.paymentChoice === 'none' || (next.paymentChoice === 'token' && !total.tokenAvailable) ? 'full' : next.paymentChoice;
    }
    return next;
  });
  const changePerson = (value: Partial<RegistrationInput['person']>) => setInput(old => ({ ...old, person: { ...old.person, ...value } }));
  const changeDependent = (index: number, value: Partial<RegistrationDependent>) => setInput(old => ({
    ...old,
    dependents: old.dependents.map((d, i) => {
      if (i !== index) return d;
      const next = { ...d, ...value };
      if ('firstName' in value || 'middleName' in value || 'lastName' in value) {
        next.fullName = [next.firstName, next.middleName, next.lastName].filter(Boolean).join(' ').trim();
      }
      return next;
    }),
  }));
  const props = (key: string) => ({ id: key, 'aria-invalid': Boolean(errors[key]), 'aria-describedby': errors[key] ? `${key}-error` : undefined });
  function changeDob(dob: string) {
    changePerson({ dob });
    setErrors(old => { const result = { ...old }; if (dob && ageOnDate(dob) < 18) result['person.dob'] = 'You must be 18+ to register. Add anyone under 18 as a minor attendee.'; else delete result['person.dob']; return result; });
  }
  function chooseCategory(value: string) {
    setCategory(value); setErrors({}); setFiles({});
    patch({ productId: value === 'Volunteer' ? 'volunteer' : '', selections: value === 'Volunteer' ? [{ productId: 'volunteer', sessionId: 'volunteer-session', havan: false }] : [], paymentChoice: value === 'Volunteer' ? 'none' : 'full', seat: '', balanceConsent: false, dependents: value === 'Volunteer' ? [] : input.dependents });
  }
  function toggleProduct(id: string) {
    const p = REGISTRATION_PRODUCTS.find(p => p.id === id)!;
    const sessions = productSessions(p).filter(s => isSessionAvailable(s));
    const next = input.selections.some(s => s.productId === id) ? input.selections.filter(s => s.productId !== id) : [...input.selections, { productId: id, sessionId: sessions.length === 1 ? sessions[0].id : '', havan: false }];
    patch({ selections: next, productId: next[0]?.productId || '', paymentChoice: registrationTotals({ ...input, selections: next, productId: next[0]?.productId || '' }).total === 0 ? 'none' : 'full', balanceConsent: false });
    setErrors({});
  }
  function goTo(next: number) {
    setStep(next); setErrors({}); setRequestError('');
    requestAnimationFrame(() => { heading.current?.focus({ preventScroll: true }); heading.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  }
  function resetForm() {
    if (sending || processing) return;
    stopExpiryTimer();
    clearStoredDraft();
    draftStartedAt.current = null;
    submissionKey.current = '';
    submissionToken.current = '';
    setInput(emptyRegistration());
    setCategory('');
    setStep(0);
    setFiles({});
    setErrors({});
    setRequestError('');
    setProcessing(false);
    requestAnimationFrame(() => { heading.current?.focus({ preventScroll: true }); window.scrollTo({ top: 0, behavior: 'smooth' }); });
  }
  function fileErrors() {
    const result: RegistrationErrors = {};
    if (inPerson) for (const key of ['mainId', ...input.dependents.flatMap((d, i) => d.attendeeType === 'adult' ? [`dependentId${i}`] : [])]) {
      if (!files[key]) result[key] = 'Upload an official photo ID for this adult attendee.';
      else if (files[key].size >= 1024 * 1024) result[key] = 'Please wait for a compressed copy below 1 MB.';
    }
    return result;
  }
  async function submit(event: FormEvent) {
    event.preventDefault(); if (sending || processing) return;
    const result = { ...validateRegistration(input, step < 3 ? step : undefined), ...(step >= 2 ? fileErrors() : {}) };
    if (Object.keys(result).length) { setErrors(result); requestAnimationFrame(() => document.getElementById(Object.keys(result)[0])?.focus()); return; }
    if (step < 3) { goTo(step + 1); return; }
    setSending(true); setRequestError('');
    try {
      if (!submissionKey.current) submissionKey.current = crypto.randomUUID();
      if (!submissionToken.current) submissionToken.current = Array.from(crypto.getRandomValues(new Uint8Array(32)), n => n.toString(16).padStart(2, '0')).join('');
      const body = new FormData(); body.set('payload', JSON.stringify(input));
      if (inPerson) for (const [key, file] of Object.entries(files)) body.set(key, file);
      const response = await fetch('/api/forms', { method: 'POST', headers: { 'Idempotency-Key': submissionKey.current, 'X-Registration-Token': submissionToken.current }, body });
      const data = await response.json();
      if (!response.ok) {
        if (data.errors) { setErrors(data.errors); const keys = Object.keys(data.errors); setStep(keys.some(k => k.startsWith('person.')) ? 0 : keys.some(k => k === 'selections' || k.startsWith('session.') || k === 'volunteerReason') ? 1 : keys.some(k => k.startsWith('dependent') || k === 'mainId' || k === 'seat') ? 2 : 3); }
        throw new Error(data.error || 'Unable to submit. Please try again.');
      }
      stopExpiryTimer(); clearStoredDraft(); draftStartedAt.current = null;
      setReference(data.refCode); setFiles({});
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) { setRequestError(error instanceof Error ? error.message : 'Connection interrupted. Please try again.'); }
    finally { setSending(false); }
  }
  function addressFields(prefix: string, value: RegistrationAddress, onChange: (key: string, value: string) => void) {
    return ([['address1', 'House / apartment and street', 'address-line1'], ['address2', 'Address line 2 (optional)', 'address-line2'], ['city', 'City / town', 'address-level2'], ['state', 'State / province / region', 'address-level1'], ['country', 'Country', 'country-name'], ['postalCode', value.country === 'India' ? 'PIN code' : 'ZIP / postal code', 'postal-code']] as const).map(([key, label, auto]) => <Field key={key} id={`${prefix}.${key}`} label={label} required={key !== 'address2'} error={errors[`${prefix}.${key}`]}><input {...props(`${prefix}.${key}`)} className="ds-input" value={value[key]} onChange={e => onChange(key, e.target.value)} autoComplete={`section-${prefix.replaceAll('.', '-')} ${auto}`} maxLength={key === 'postalCode' ? 20 : key.startsWith('address') ? 300 : 200} list={key === 'country' ? 'registration-countries' : undefined} inputMode={key === 'postalCode' && value.country === 'India' ? 'numeric' : undefined} /></Field>);
  }
  function upload(key: string, label: string) {
    return <IdentityUpload id={key} label={label} file={files[key]} error={errors[key]} onBusy={setProcessing} onChange={file => setFiles(old => { const next = { ...old }; if (file) next[key] = file; else delete next[key]; return next; })} />;
  }
  function seatField(key: string, value: string, onChange: (seat: string) => void) {
    const labelFor = (seat: string) => seat.toLowerCase().startsWith('sofa') ? 'Sofa' : 'Meditation Chair';
    return <Field id={key} label="Seat preference" required error={errors[key]}>
      <MobileSelect id={key} value={value} placeholder="Choose seat" sheetTitle="Select seat preference" options={SEAT_OPTIONS.map(s => ({ value: s, label: labelFor(s) }))} onChange={onChange} nativeProps={props(key)} />
      <small className="reg-seat-note"><strong>Meditation Chair:</strong> Back support · Front Section<br /><strong>Sofa:</strong> Back Section</small>
    </Field>;
  }
  function removeAttendee(index: number) {
    patch({ dependents: input.dependents.filter((_, i) => i !== index) });
    setFiles(old => Object.fromEntries(Object.entries(old).flatMap(([key, file]) => { if (key === 'mainId') return [[key, file]]; const i = Number(key.replace('dependentId', '')); return i === index ? [] : [[`dependentId${i > index ? i - 1 : i}`, file]]; })));
    setErrors({});
  }
  return <main className="registration-page"><div className="reg-shell ds-container">
    <header className="reg-brand-row"><Link className="reg-brand" href="/"><Image src="/resources/logo.png" width={40} height={40} alt="Shiva Science" /><span>Shiva Science<small>Registration portal</small></span></Link><Link className="reg-home" href="/"><ArrowLeft size={16} />Back to website</Link></header>
    {reference ? <section className="reg-success ds-card" aria-labelledby="reg-success-title">
      <div className="reg-success-banner">
        <span className="reg-success-icon" aria-hidden="true"><CheckCircle2 size={32} /></span>
        <div>
          <p className="ds-eyebrow">Registration received</p>
          <h1 id="reg-success-title" className="ds-h2">Thank you{input.person.firstName ? `, ${input.person.firstName}` : ''}!</h1>
          <p className="reg-success-lead">Your application has been submitted. Save your reference number below for future communication.</p>
        </div>
      </div>

      <div className="reg-success-ref">
        <div>
          <span>Reference number</span>
          <strong>{reference}</strong>
        </div>
        <button type="button" className="reg-copy-btn" onClick={() => { navigator.clipboard?.writeText(reference).then(() => { setCopiedRef(true); window.setTimeout(() => setCopiedRef(false), 2000); }).catch(() => {}); }}>
          {copiedRef ? <><Check size={14} />Copied</> : <><Copy size={14} />Copy</>}
        </button>
      </div>

      <div className="reg-success-grid">
        <div><span>Primary applicant</span><strong>{personFullName(input.person) || '—'}</strong></div>
        <div><span>Contact</span><strong>{input.person.email || '—'}</strong><small>{[input.person.phoneCode, input.person.phoneNumber].filter(Boolean).join(' ') || '—'}</small></div>
        <div><span>Attendees</span><strong>{totals.people} {totals.people === 1 ? 'person' : 'people'}</strong>{input.dependents.length > 0 && <small>{input.dependents.map((d, i) => [d.firstName, d.middleName, d.lastName].filter(Boolean).join(' ').trim() || d.fullName || `Attendee ${i + 1}`).join(', ')}</small>}</div>
        <div><span>Payment preference</span><strong>{totals.total === 0 ? 'No payment required' : input.paymentChoice === 'token' && totals.tokenAvailable ? `Token (${moneyInr(totals.due)} now)` : `Full (${moneyInr(totals.total)})`}</strong>{totals.balance > 0 && <small>Remaining balance: {moneyInr(totals.balance)}</small>}</div>
      </div>

      {totals.lines.length > 0 && (
        <div className="reg-success-programmes">
          <h2>Selected {totals.lines.length === 1 ? 'programme' : 'programmes'}</h2>
          {totals.lines.map(line => {
            const matchedProduct = REGISTRATION_PRODUCTS.find(p => p.id === line.productId);
            const matchedEvent = matchedProduct ? findMatchingEvent(matchedProduct, events) : null;
            const eventDate = matchedEvent ? formatRegistrationEventDate(matchedEvent.startDate, matchedEvent.endDate) : '';
            return (
              <div className="reg-success-prog-row" key={line.productId}>
                <div>
                  <strong>{line.name}</strong>
                  {eventDate && <span className="reg-summary-date"><Calendar size={12} aria-hidden="true" />{eventDate}</span>}
                  {line.havan > 0 && <small>Includes Havan ({moneyInr(line.havan)} / person)</small>}
                </div>
                <strong>{moneyInr(line.total)}</strong>
              </div>
            );
          })}
          <div className="reg-success-total"><span>Total programme fee</span><strong>{moneyInr(totals.total)}</strong></div>
        </div>
      )}

      <div className="reg-success-next">
        <h2>What happens next?</h2>
        <ol>
          <li><span>1</span><div><strong>Team review</strong><p>Our team verifies availability and your submitted registration details.</p></div></li>
          <li><span>2</span><div><strong>Payment & confirmation</strong><p>No payment has been collected by this form. Our team will share payment instructions via WhatsApp or email.</p></div></li>
          <li><span>3</span><div><strong>Joining details</strong><p>Once confirmed, you will receive timings, venue or online link, and preparation guidance.</p></div></li>
        </ol>
      </div>

      <div className="reg-success-actions">
        <Link className="ds-btn reg-primary" href="/">Return to website</Link>
        <a className="reg-back" href={`https://wa.me/918262882712?text=${encodeURIComponent(`Hello Shiva Science team, I have submitted my registration. Reference: ${reference}`)}`} target="_blank" rel="noopener noreferrer">Contact on WhatsApp <ArrowRight size={15} /></a>
      </div>
    </section> : <>
      <div className="reg-intro"><div><p className="reg-breadcrumb">Registration <ChevronRight size={12} aria-hidden="true" /><span>New application</span></p><h1>Programme Registration</h1><p>Complete the application below to join a programme or apply to volunteer.</p></div><span className="reg-intro-meta"><ClipboardList size={16} aria-hidden="true" />4 simple steps</span></div>
      <div className="reg-layout"><nav className="reg-sidebar" aria-label="Registration progress"><ol className="reg-steps">{steps.map((label, index) => <li key={label} className={`${index === step ? 'is-current' : ''}${index < step ? ' is-complete' : ''}`}><button type="button" disabled={index > step || sending || processing} onClick={() => goTo(index)} aria-current={index === step ? 'step' : undefined}><span className="reg-step-number">{index < step ? <Check size={16} /> : index + 1}</span><span>{label}<small>{index < step ? 'Completed' : index === step ? 'In progress' : 'Upcoming'}</small></span></button></li>)}</ol></nav>
        <form className="reg-form ds-card" onSubmit={submit} noValidate aria-busy={sending}>
          <div className="reg-form-head"><div><span className="reg-step-caption">Step {step + 1} of {steps.length}</span><h2 ref={heading} tabIndex={-1}>{steps[step]}</h2><p>{descriptions[step]}</p></div><span className="reg-required-note">* Required fields</span></div>
          {Object.keys(errors).length > 0 && <div className="reg-error-summary" role="alert">Please check the highlighted fields before continuing.</div>}{requestError && <div className="reg-error-summary" role="alert">{requestError}</div>}
          <fieldset className="reg-step-fields" disabled={sending || processing}><legend className="reg-sr-only">{steps[step]}</legend>

          {step === 0 && <>
            <section className="reg-field-section" aria-labelledby="reg-personal-heading">
              <div className="reg-section-heading"><h3 id="reg-personal-heading">Personal information</h3><p>First name is required. Middle and last names are optional.</p></div>
              <div className="reg-grid reg-name-grid">{(['firstName', 'middleName', 'lastName'] as const).map((key, i) => <Field key={key} id={`person.${key}`} label={['First name', 'Middle name (optional)', 'Last name (optional)'][i]} required={i === 0} error={errors[`person.${key}`]}><input {...props(`person.${key}`)} className="ds-input" value={input.person[key]} onChange={e => changePerson({ [key]: e.target.value })} autoComplete={['given-name', 'additional-name', 'family-name'][i]} maxLength={100} /></Field>)}</div>
              <div className="reg-grid reg-person-contact">
                <Field id="person.dob" label="Date of birth" required error={errors['person.dob']}><DobInput id="person.dob" value={input.person.dob} max={new Date().toISOString().slice(0, 10)} onChange={changeDob} inputProps={props('person.dob')} /></Field>
                <Field id="person.email" label="Email address" required error={errors['person.email']}><input {...props('person.email')} className="ds-input" type="email" value={input.person.email} onChange={e => changePerson({ email: e.target.value })} autoComplete="email" maxLength={254} /></Field>
                <Field id="person.phoneNumber" label="Phone number" required error={errors['person.phoneNumber']}><PhoneInput id="person.phoneNumber" value={input.person} onChange={changePerson} error={errors['person.phoneNumber']} /></Field>
                <Field id="person.gender" label="Gender" required error={errors['person.gender']}><MobileSelect id="person.gender" value={input.person.gender} placeholder="Select gender" sheetTitle="Select gender" options={GENDERS.map(v => ({ value: v, label: v }))} onChange={gender => changePerson({ gender })} nativeProps={props('person.gender')} /></Field>
                <Field id="person.maritalStatus" label="Marital status" required error={errors['person.maritalStatus']}><MobileSelect id="person.maritalStatus" value={input.person.maritalStatus} placeholder="Select marital status" sheetTitle="Select marital status" options={MARITAL_STATUSES.map(v => ({ value: v, label: v }))} onChange={maritalStatus => changePerson({ maritalStatus })} nativeProps={props('person.maritalStatus')} /></Field>
              </div>
            </section>
            <section className="reg-field-section" aria-labelledby="reg-address-heading"><div className="reg-section-heading"><h3 id="reg-address-heading">Address</h3><p>Your current residential address.</p></div><div className="reg-grid">{addressFields('person', input.person, (key, value) => changePerson({ [key]: value }))}</div></section>
            <details className="reg-optional-section" open={errors['person.emergencyPhone'] ? true : undefined}><summary>Emergency contact<span>Optional</span><ChevronRight size={16} aria-hidden="true" /></summary><div className="reg-grid"><Field id="person.emergencyName" label="Emergency contact name (optional)"><input {...props('person.emergencyName')} className="ds-input" value={input.person.emergencyName} onChange={e => changePerson({ emergencyName: e.target.value })} maxLength={200} /></Field><Field id="person.emergencyPhone" label="Emergency contact phone (optional)" error={errors['person.emergencyPhone']}><EmergencyPhoneInput id="person.emergencyPhone" value={input.person.emergencyPhone} defaultCountry={input.person.phoneCountry} defaultCode={input.person.phoneCode} onChange={emergencyPhone => changePerson({ emergencyPhone })} error={errors['person.emergencyPhone']} /></Field></div></details>
          </>}
          {step === 1 && <>
            <Field id="reg-category" label="Programme" required><MobileSelect id="reg-category" value={category} placeholder="Choose a programme" sheetTitle="Choose a programme" options={REGISTRATION_CATEGORIES.map(c => ({ value: c, label: c }))} onChange={chooseCategory} /></Field>
            {category && !volunteer && <fieldset className="reg-product-picker" id="selections"><legend>Choose products <span>Select all that apply</span></legend><div className="reg-products">{REGISTRATION_PRODUCTS.filter(p => p.category === category && !/bundle/i.test(p.name)).map(p => { const matchedEvent = findMatchingEvent(p, events); const available = isProductSelectable(p, events); const eventDate = available && matchedEvent ? formatRegistrationEventDate(matchedEvent.startDate, matchedEvent.endDate) : ''; return <label key={p.id} className={`reg-product-option${available && input.selections.some(s => s.productId === p.id) ? ' is-selected' : ''}${!available ? ' is-unavailable' : ''}`}><input type="checkbox" checked={available && input.selections.some(s => s.productId === p.id)} disabled={!available} onChange={() => toggleProduct(p.id)} /><span className="reg-product-content"><strong>{p.name}</strong><small>{available ? `${moneyInr(p.price)} / person` : 'Dates to be announced soon'}</small>{eventDate && <span className="reg-product-date"><Calendar size={12} aria-hidden="true" />{eventDate}</span>}</span></label>; })}</div></fieldset>}
            {errors.selections && <p className="reg-field-error" id="selections-error" role="alert">{errors.selections}</p>}
            {input.selections.map(s => { const p = REGISTRATION_PRODUCTS.find(p => p.id === s.productId); if (!p || !isProductSelectable(p, events)) return null; const dates = productSessions(p).filter(d => isSessionAvailable(d)); if (dates.length <= 1 && p.havan <= 0) return null; return <section className="reg-session" key={s.productId}><span className="ds-eyebrow">{p.mode}</span><h3>{p.name}</h3>{dates.length > 1 && <Field id={`session.${p.id}`} label="Choose your session date" required error={errors[`session.${p.id}`]}><MobileSelect id={`session.${p.id}`} value={s.sessionId} placeholder="Select a date" sheetTitle="Choose your session date" options={dates.map(d => ({ value: d.id, label: d.label }))} onChange={sessionId => patch({ selections: input.selections.map(item => item.productId === p.id ? { ...item, sessionId } : item) })} nativeProps={props(`session.${p.id}`)} /></Field>}{p.havan > 0 && <label className="reg-check"><input type="checkbox" checked={s.havan} onChange={e => patch({ selections: input.selections.map(item => item.productId === p.id ? { ...item, havan: e.target.checked } : item) })} /><span>Add Havan - {moneyInr(p.havan)} / person</span></label>}</section>; })}
            {volunteer && <><Field id="volunteerReason" label="Why would you like to volunteer?" required error={errors.volunteerReason}><textarea {...props('volunteerReason')} className="ds-input" rows={4} value={input.volunteerReason} onChange={e => patch({ volunteerReason: e.target.value })} maxLength={4000} /></Field><fieldset className="reg-check-group"><legend>Skills you can offer (optional)</legend><div className="reg-choice-grid">{VOLUNTEER_SKILLS.map(skill => <label className="reg-check" key={skill}><input type="checkbox" checked={input.volunteerSkills.includes(skill)} onChange={() => patch({ volunteerSkills: input.volunteerSkills.includes(skill) ? input.volunteerSkills.filter(s => s !== skill) : [...input.volunteerSkills, skill] })} /><span>{skill}</span></label>)}</div></fieldset></>}
            <Field id="message" label="Anything you would like us to know? (optional)"><textarea {...props('message')} className="ds-input" rows={3} value={input.message} onChange={e => patch({ message: e.target.value })} maxLength={4000} /></Field>
          </>}
          {step === 2 && <>{volunteer ? <div className="reg-notice">Volunteer applications are individual. No seat or photo ID is required.</div> : <>
            {inPerson ? <section className="reg-main-attendee reg-highlight-section"><div className="reg-highlight-head"><span className="reg-highlight-icon" aria-hidden="true"><UserCheck size={18} /></span><div><h3>Your attendance details</h3><p>Primary applicant — choose your seat preference and upload your official photo ID.</p></div></div><div className="reg-seat-id-grid">{seatField('seat', input.seat, seat => patch({ seat }))}{upload('mainId', 'Your official photo ID')}</div></section> : <div className="reg-notice">Your selected programme is online. No seat preference or photo ID is required.</div>}
            <section className="reg-attendee-section reg-highlight-section"><div className="reg-highlight-head"><span className="reg-highlight-icon" aria-hidden="true"><Users size={18} /></span><div><h3>Additional attendees</h3><p>Add a minor (-18) or an adult (+18). Each attendee joins all selected products.</p></div><span className="reg-attendee-count">{input.dependents.length} / 3 added</span></div><div className="reg-add-attendees"><button className="reg-back reg-add-btn" type="button" disabled={input.dependents.length >= 3} onClick={() => patch({ dependents: [...input.dependents, emptyDependent('minor')] })}><Plus size={16} />Minor (-18)</button><button className="reg-back reg-add-btn" type="button" disabled={input.dependents.length >= 3} onClick={() => patch({ dependents: [...input.dependents, emptyDependent('adult')] })}><Plus size={16} />Adult (+18)</button></div>{errors.dependents && <p className="reg-field-error" role="alert">{errors.dependents}</p>}</section>
            {input.dependents.map((d, index) => { const prefix = `dependents.${index}`, minor = d.attendeeType === 'minor', contact = d.guardianContact ? input.person : d; const first = d.firstName ?? (d.fullName ? d.fullName.split(' ')[0] : ''), middle = d.middleName ?? '', last = d.lastName ?? ''; return <section className="reg-dependent" key={`${index}-${d.attendeeType}`} aria-labelledby={`dependent-heading-${index}`}><div className="reg-attendee-heading"><h3 id={`dependent-heading-${index}`}><Users size={17} aria-hidden="true" />Attendee {index + 1}<span className="reg-attendee-badge">{minor ? 'Minor (-18)' : 'Adult (+18)'}</span></h3><button type="button" aria-label={`Remove attendee ${index + 1}`} onClick={() => removeAttendee(index)}><Trash2 size={15} />Remove</button></div>
            <div className="reg-grid reg-name-grid">
              <Field id={`${prefix}.fullName`} label="First name" required error={errors[`${prefix}.fullName`]}><input {...props(`${prefix}.fullName`)} className="ds-input" value={first} onChange={e => changeDependent(index, { firstName: e.target.value, middleName: middle, lastName: last })} maxLength={100} /></Field>
              <Field id={`${prefix}.middleName`} label="Middle name (optional)"><input id={`${prefix}.middleName`} className="ds-input" value={middle} onChange={e => changeDependent(index, { firstName: first, middleName: e.target.value, lastName: last })} maxLength={100} /></Field>
              <Field id={`${prefix}.lastName`} label="Last name (optional)"><input id={`${prefix}.lastName`} className="ds-input" value={last} onChange={e => changeDependent(index, { firstName: first, middleName: middle, lastName: e.target.value })} maxLength={100} /></Field>
            </div>
            <div className="reg-grid">
              <Field id={`${prefix}.dob`} label={`Date of birth (${minor ? 'under 18' : '18+'})`} required error={errors[`${prefix}.dob`]}><DobInput id={`${prefix}.dob`} value={d.dob} max={new Date().toISOString().slice(0, 10)} onChange={dob => changeDependent(index, { dob })} inputProps={props(`${prefix}.dob`)} /></Field>
              <Field id={`${prefix}.relationship`} label="Relationship" required error={errors[`${prefix}.relationship`]}><MobileSelect id={`${prefix}.relationship`} value={d.relationship} placeholder="Choose relationship" sheetTitle="Select relationship" options={RELATIONSHIPS.map(r => ({ value: r, label: r }))} onChange={relationship => changeDependent(index, { relationship })} nativeProps={props(`${prefix}.relationship`)} /></Field>
            </div>
            <div className="reg-dependent-group">
              <label className="reg-check reg-inline-toggle"><input type="checkbox" checked={d.guardianContact} onChange={e => changeDependent(index, { guardianContact: e.target.checked })} /><span>{minor ? 'Use my email and phone as the guardian contact' : 'Use same email and phone as me'}</span></label>
              <fieldset className="reg-contact-fields" disabled={d.guardianContact}><div className="reg-grid"><Field id={`${prefix}.email`} label={minor ? 'Email / guardian email' : 'Email address'} required error={errors[`${prefix}.email`]}><input {...props(`${prefix}.email`)} className="ds-input" type="email" value={contact.email} onChange={e => changeDependent(index, { email: e.target.value })} maxLength={254} /></Field><Field id={`${prefix}.phoneNumber`} label={minor ? 'Phone / guardian phone' : 'Phone number'} required error={errors[`${prefix}.phoneNumber`]}><PhoneInput id={`${prefix}.phoneNumber`} value={contact} onChange={value => changeDependent(index, value)} error={errors[`${prefix}.phoneNumber`]} /></Field></div></fieldset>
            </div>
            <div className="reg-dependent-group">
              <label className="reg-check reg-inline-toggle"><input type="checkbox" checked={d.sameAddress} onChange={e => changeDependent(index, { sameAddress: e.target.checked })} /><span>Same residential address as me</span></label>
              {!d.sameAddress && <div className="reg-grid">{addressFields(prefix, d, (key, value) => changeDependent(index, { [key]: value }))}</div>}
            </div>
            {inPerson ? <div className="reg-seat-id-grid">{seatField(`${prefix}.seat`, d.seat, seat => changeDependent(index, { seat }))}{!minor ? upload(`dependentId${index}`, 'Official photo ID') : <div className="reg-minor-id-note">No photo ID is required for a minor attendee (-18).</div>}</div> : minor && <small>No photo ID is required for a minor attendee (-18).</small>}
            </section>; })}
          </>}</>}
          {step === 3 && <>
            <section className="reg-review-unified" aria-labelledby="reg-calculation-title">
              <div className="reg-review-unified-head">
                <div>
                  <h3 id="reg-calculation-title">Application details & calculation</h3>
                  <p>Review all attendee details, selected programmes, and fee breakdown before submitting.</p>
                </div>
                <span className="reg-attendee-count">{totals.people} {totals.people === 1 ? 'attendee' : 'attendees'}</span>
              </div>

              <div className="reg-review-block">
                <div className="reg-review-block-head">
                  <h4>Primary applicant</h4>
                  <button type="button" aria-label="Edit primary applicant details" onClick={() => goTo(0)}><Pencil size={12} aria-hidden="true" />Edit</button>
                </div>
                <dl className="reg-review-grid">
                  <div><dt>Full name</dt><dd>{personFullName(input.person) || '—'}</dd></div>
                  <div><dt>Date of birth</dt><dd>{input.person.dob || '—'}</dd></div>
                  <div><dt>Email address</dt><dd>{input.person.email || '—'}</dd></div>
                  <div><dt>Phone number</dt><dd>{[input.person.phoneCode, input.person.phoneNumber].filter(Boolean).join(' ') || '—'}</dd></div>
                  <div><dt>Gender</dt><dd>{input.person.gender || '—'}</dd></div>
                  <div><dt>Marital status</dt><dd>{input.person.maritalStatus || '—'}</dd></div>
                  <div className="is-full"><dt>Address</dt><dd>{[input.person.address1, input.person.address2, input.person.city, input.person.state, input.person.country, input.person.postalCode].filter(Boolean).join(', ') || '—'}</dd></div>
                  {(input.person.emergencyName || input.person.emergencyPhone) && <div className="is-full"><dt>Emergency contact</dt><dd>{[input.person.emergencyName, input.person.emergencyPhone].filter(Boolean).join(' · ')}</dd></div>}
                  {inPerson && <>
                    <div><dt>Seat preference</dt><dd>{input.seat || '—'}</dd></div>
                    <div><dt>Photo ID</dt><dd>{files.mainId ? `${files.mainId.name} (${Math.ceil(files.mainId.size / 1024)} KB)` : 'Not uploaded'}</dd></div>
                  </>}
                </dl>
              </div>

              {!volunteer && (
                <div className="reg-review-block">
                  <div className="reg-review-block-head">
                    <h4>Additional attendees ({input.dependents.length})</h4>
                    <button type="button" aria-label="Edit additional attendees" onClick={() => goTo(2)}><Pencil size={12} aria-hidden="true" />Edit</button>
                  </div>
                  {input.dependents.length === 0 ? (
                    <p className="reg-review-empty">No additional attendees added. Only the primary applicant is registering.</p>
                  ) : (
                    <div className="reg-review-attendees">
                      {input.dependents.map((d, index) => {
                        const minor = d.attendeeType === 'minor';
                        const contact = d.guardianContact ? input.person : d;
                        const name = [d.firstName, d.middleName, d.lastName].filter(Boolean).join(' ').trim() || d.fullName || `Attendee ${index + 1}`;
                        const addr = d.sameAddress ? 'Same as primary applicant' : [d.address1, d.address2, d.city, d.state, d.country, d.postalCode].filter(Boolean).join(', ');
                        const idFile = files[`dependentId${index}`];
                        return (
                          <div className="reg-review-attendee" key={`${index}-${d.attendeeType}`}>
                            <div className="reg-review-attendee-top">
                              <strong>{name}</strong>
                              <span className="reg-attendee-badge">{minor ? 'Minor (-18)' : 'Adult (+18)'}</span>
                              {d.relationship && <small>{d.relationship}</small>}
                            </div>
                            <dl className="reg-review-grid">
                              <div><dt>Date of birth</dt><dd>{d.dob || '—'}</dd></div>
                              <div><dt>Contact</dt><dd>{contact.email || '—'} · {[contact.phoneCode, contact.phoneNumber].filter(Boolean).join(' ') || '—'}{d.guardianContact && <small>Same as primary applicant</small>}</dd></div>
                              <div className={inPerson ? '' : 'is-full'}><dt>Address</dt><dd>{addr || '—'}</dd></div>
                              {inPerson && <div><dt>Seat & ID</dt><dd>{d.seat || '—'}{minor ? <small>No ID required for minor</small> : <small>{idFile ? `ID: ${idFile.name}` : 'ID not uploaded'}</small>}</dd></div>}
                            </dl>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              <div className="reg-review-block reg-review-calc">
                <div className="reg-review-block-head">
                  <h4>Programmes & fee breakdown</h4>
                  <button type="button" aria-label="Edit selected programmes" onClick={() => goTo(1)}><Pencil size={12} aria-hidden="true" />Edit</button>
                </div>
                <div className="reg-review-lines">
                  {totals.lines.map(line => {
                    const matchedProduct = REGISTRATION_PRODUCTS.find(p => p.id === line.productId);
                    const matchedEvent = matchedProduct ? findMatchingEvent(matchedProduct, events) : null;
                    const eventDate = matchedEvent ? formatRegistrationEventDate(matchedEvent.startDate, matchedEvent.endDate) : '';
                    return (
                      <div className="reg-cost-line" key={line.productId}>
                        <div>
                          <strong>{line.name}</strong>
                          {eventDate ? <span className="reg-summary-date"><Calendar size={12} aria-hidden="true" />{eventDate}</span> : line.session && <small>{line.session}</small>}
                          <span>{moneyInr(line.price)}{line.havan > 0 ? ` + ${moneyInr(line.havan)} Havan` : ''} × {line.people} {line.people === 1 ? 'person' : 'people'}</span>
                        </div>
                        <strong>{moneyInr(line.total)}</strong>
                      </div>
                    );
                  })}
                </div>
                <div className="reg-cost-total"><span>Total programme fee</span><strong>{moneyInr(totals.total)}</strong></div>
              </div>
            </section>
            {totals.total > 0 && <Field id="paymentChoice" label="How would you like to pay online?" required error={errors.paymentChoice}><div className="reg-payment-options">{totals.tokenAvailable && <label className={`reg-payment-option${input.paymentChoice === 'token' ? ' is-selected' : ''}`}><input type="radio" name="paymentChoice" value="token" checked={input.paymentChoice === 'token'} onChange={() => patch({ paymentChoice: 'token' })} /><span><strong>Pay token amount online</strong><small>{moneyInr(totals.token)} now</small></span></label>}<label className={`reg-payment-option${input.paymentChoice === 'full' ? ' is-selected' : ''}`}><input type="radio" name="paymentChoice" value="full" checked={input.paymentChoice === 'full'} onChange={() => patch({ paymentChoice: 'full' })} /><span><strong>Pay full amount online</strong><small>{moneyInr(totals.total)} now</small></span></label></div></Field>}
            {totals.total > 0 && <div className="reg-payment-due"><div><span>Amount payable now</span><strong>{moneyInr(totals.due)}</strong></div><div><span>Remaining balance</span><strong>{moneyInr(totals.balance)}</strong></div></div>}
            {input.paymentChoice === 'token' && <Field id="balanceConsent" label="Balance agreement" required error={errors.balanceConsent}><label className="reg-check"><input {...props('balanceConsent')} type="checkbox" checked={input.balanceConsent} onChange={e => patch({ balanceConsent: e.target.checked })} /><span>I agree to pay the remaining {moneyInr(totals.balance)} before the programme.</span></label></Field>}
            {!totals.tokenAvailable && totals.total > 0 && <p className="reg-payment-note">A token option is not configured for these products. Full payment is available.</p>}
            {totals.total > 0 && <div className="reg-notice">This records your online payment preference. No payment is collected when you submit this form; our team will contact you to arrange payment.</div>}
            <div className="reg-grid"><Field id="referral" label="How did you hear about us? (optional)" error={errors.referral}><MobileSelect id="referral" value={input.referral} placeholder="Choose an option" sheetTitle="How did you hear about us?" options={REFERRAL_SOURCES.map(s => ({ value: s, label: s }))} onChange={referral => patch({ referral })} nativeProps={props('referral')} /></Field><Field id="registeringFrom" label="Registering from" required error={errors.registeringFrom}><MobileSelect id="registeringFrom" value={input.registeringFrom} sheetTitle="Registering from" options={[{ value: 'Within India', label: 'Within India' }, { value: 'Outside India', label: 'Outside India' }]} onChange={registeringFrom => patch({ registeringFrom })} nativeProps={props('registeringFrom')} /></Field></div>
            <div className="reg-consents">
              <div className={`reg-consent-item${errors.bookingConsent ? ' has-error' : ''}`}>
                <label className="reg-check" htmlFor="bookingConsent"><input {...props('bookingConsent')} type="checkbox" checked={input.bookingConsent} onChange={e => patch({ bookingConsent: e.target.checked })} /><span>I consent to contact about this registration by phone, SMS, WhatsApp and email. <span className="reg-req-mark" aria-hidden="true">*</span></span></label>
                {errors.bookingConsent && <small className="reg-field-error" id="bookingConsent-error">{errors.bookingConsent}</small>}
              </div>
              <div className="reg-consent-item">
                <label className="reg-check"><input type="checkbox" checked={input.marketingConsent} onChange={e => patch({ marketingConsent: e.target.checked })} /><span>I would also like programme news and offers. (Optional)</span></label>
              </div>
              <div className={`reg-consent-item${errors.termsConsent ? ' has-error' : ''}`}>
                <label className="reg-check" htmlFor="termsConsent"><input {...props('termsConsent')} type="checkbox" checked={input.termsConsent} onChange={e => patch({ termsConsent: e.target.checked })} /><span>I accept the <Link href="/terms" target="_blank">terms</Link>, <Link href="/privacy-policy" target="_blank">privacy policy</Link> and <Link href="/refund-policy" target="_blank">refund policy</Link>. <span className="reg-req-mark" aria-hidden="true">*</span></span></label>
                {errors.termsConsent && <small className="reg-field-error" id="termsConsent-error">{errors.termsConsent}</small>}
              </div>
            </div>
          </>}
          </fieldset>
          <footer className="reg-form-footer"><button type="button" className="reg-back" onClick={() => goTo(step - 1)} disabled={step === 0 || sending || processing}><ArrowLeft size={16} />Back</button><button type="button" className="reg-reset" onClick={resetForm} disabled={sending || processing || (!hasDraftContent(input, category, step) && Object.keys(files).length === 0)}><RotateCcw size={15} aria-hidden="true" />Reset</button><button className="ds-btn reg-primary" type="submit" disabled={sending || processing || (step === 0 && Boolean(input.person.dob) && ageOnDate(input.person.dob) < 18)}>{processing ? 'Preparing ID...' : sending ? 'Processing...' : step === 3 ? 'Submit' : 'Continue'}{!sending && step < 3 && <ArrowRight size={16} />}</button></footer><p className="reg-private-note"><LockKeyhole size={14} aria-hidden="true" />Your details are shared with our registration team.</p>
        </form>
        <aside className="reg-right-rail" aria-label="Application information"><section className="reg-summary ds-card" aria-labelledby="reg-summary-title"><div className="reg-summary-header"><ClipboardList size={18} /><h2 id="reg-summary-title">Application summary</h2><span className="reg-draft-badge">Draft</span></div>{products.length ? <div className="reg-selected-programme"><span className="reg-summary-label">{products.length} selected {products.length === 1 ? 'product' : 'products'}</span>{products.map(p => { const matchedEvent = findMatchingEvent(p, events); const eventDate = matchedEvent ? formatRegistrationEventDate(matchedEvent.startDate, matchedEvent.endDate) : ''; return <div className="reg-summary-programme-item" key={p.id}><h3>{p.name}</h3>{eventDate && <span className="reg-summary-date"><Calendar size={12} aria-hidden="true" />{eventDate}</span>}</div>; })}</div> : <div className="reg-summary-placeholder"><ClipboardList size={24} /><h3>No programme selected</h3><p>Choose your products in step 2 to see the fee calculation.</p></div>}{products.length > 0 && <div className="reg-summary-breakdown"><div className="reg-summary-line"><span>Attendees</span><strong>{totals.people}</strong></div>{totals.lines.map(line => <div className="reg-summary-line" key={line.productId}><span>{line.name}</span><strong>{moneyInr(line.total)}</strong></div>)}<div className="reg-summary-total"><span>Total fee</span><strong>{moneyInr(totals.total)}</strong></div><div className="reg-summary-line"><span>Payable now</span><strong>{moneyInr(totals.due)}</strong></div>{totals.balance > 0 && <div className="reg-summary-line"><span>Remaining balance</span><strong>{moneyInr(totals.balance)}</strong></div>}<p className="reg-fee-note">All amounts in INR. Seats are subject to availability.</p></div>}<div className="reg-summary-foot"><LockKeyhole size={15} /><span>Your information is shared only with our registration team.</span></div></section><section className="reg-help-card"><HeartHandshake size={20} /><div><h2>Need assistance?</h2><p>For programme guidance or more than three additional attendees, contact our team.</p><a href="https://wa.me/918262882712" target="_blank" rel="noopener noreferrer">Contact support <ArrowRight size={14} /></a></div></section></aside>
      </div></>}
    <datalist id="registration-countries">{countries.map(c => <option key={c} value={c} />)}</datalist><footer className="reg-page-footer">Shiva Science - <Link href="/privacy-policy">Privacy</Link> - <Link href="/contact">Contact us</Link></footer>
  </div></main>;
}
