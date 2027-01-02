'use client';

import { getCountries, getCountryCallingCode, type CountryCode } from 'libphonenumber-js';
import { Check, ChevronDown, Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { RegistrationPhone } from '@/lib/registration';

const names = new Intl.DisplayNames(['en'], { type: 'region' });
const countries = getCountries().map(country => ({ country, name: names.of(country) || country, code: '+' + getCountryCallingCode(country) })).sort((a, b) => a.name.localeCompare(b.name));
export default function PhoneInput({ id, value, onChange, error }: { id: string; value: RegistrationPhone; onChange: (value: Partial<RegistrationPhone>) => void; error?: string }) {
  const [open, setOpen] = useState(false), [query, setQuery] = useState('');
  const [placement, setPlacement] = useState({ left: 0, top: 0, width: 320 });
  const root = useRef<HTMLDivElement>(null), search = useRef<HTMLInputElement>(null), trigger = useRef<HTMLButtonElement>(null);
  const selected = countries.find(c => c.country === value.phoneCountry) || countries.find(c => c.country === 'IN')!;
  useEffect(() => {
    if (!open) return;
    search.current?.focus();
    const close = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    const move = (event: Event) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', close);
    window.addEventListener('scroll', move, true);
    window.addEventListener('resize', move);
    return () => { document.removeEventListener('pointerdown', close); window.removeEventListener('scroll', move, true); window.removeEventListener('resize', move); };
  }, [open]);
  function choose(country: CountryCode) { onChange({ phoneCountry: country, phoneCode: '+' + getCountryCallingCode(country) }); setOpen(false); setQuery(''); trigger.current?.focus(); }
  const filtered = countries.filter(c => `${c.name} ${c.code} ${c.country}`.toLowerCase().includes(query.toLowerCase().trim()));
  return <div className="reg-phone" ref={root} onKeyDown={e => { if (e.key === 'Escape') { setOpen(false); trigger.current?.focus(); } }}>
    <button className="reg-phone-code" ref={trigger} type="button" aria-label={`Country code: ${selected.name} ${selected.code}`} aria-expanded={open} aria-controls={`${id}-countries`} onClick={() => { const rect = trigger.current!.getBoundingClientRect(), width = Math.min(360, innerWidth - 32); setPlacement({ left: Math.max(16, Math.min(rect.left, innerWidth - width - 16)), top: innerHeight - rect.bottom >= 320 ? rect.bottom + 4 : Math.max(16, rect.top - 316), width }); setOpen(v => !v); }}><span>{selected.country} {selected.code}</span><ChevronDown size={14} aria-hidden="true" /></button>
    <input id={id} className="ds-input" type="tel" inputMode="tel" autoComplete="tel-national" placeholder="Phone number" value={value.phoneNumber} onChange={e => onChange({ phoneNumber: e.target.value.replace(/[^\d ()-]/g, '') })} maxLength={25} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} />
    {open && <div className="reg-phone-dropdown" style={placement} id={`${id}-countries`}><label className="reg-phone-search"><Search size={15} aria-hidden="true" /><span className="reg-sr-only">Search country or calling code</span><input ref={search} value={query} onChange={e => setQuery(e.target.value)} placeholder="Search country or code" onKeyDown={e => { if (e.key === 'ArrowDown') { e.preventDefault(); root.current?.querySelector<HTMLButtonElement>('.reg-phone-country')?.focus(); } }} /></label><div className="reg-phone-options" role="group" aria-label="Phone country codes">{filtered.map(c => <button className="reg-phone-country" type="button" key={c.country} aria-pressed={c.country === selected.country} onClick={() => choose(c.country)} onKeyDown={e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const next = e.key === 'ArrowDown' ? e.currentTarget.nextElementSibling : e.currentTarget.previousElementSibling; (next as HTMLElement | null)?.focus(); } }}><span>{c.name}</span><span>{c.code}{c.country === selected.country && <Check size={13} aria-hidden="true" />}</span></button>)}{!filtered.length && <p>No matching countries.</p>}</div></div>}
  </div>;
}
