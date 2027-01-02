'use client';

import { useEffect, useState } from 'react';
import { Check, ChevronDown, X } from 'lucide-react';

export interface MobileSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

interface MobileSelectProps {
  id?: string;
  className?: string;
  value: string;
  placeholder?: string;
  sheetTitle: string;
  options: MobileSelectOption[];
  disabled?: boolean;
  invalid?: boolean;
  ariaLabel?: string;
  onChange: (value: string) => void;
  nativeProps?: Record<string, unknown>;
}

export default function MobileSelect({
  id,
  className = '',
  value,
  placeholder = 'Select an option',
  sheetTitle,
  options,
  disabled = false,
  invalid = false,
  ariaLabel,
  onChange,
  nativeProps,
}: MobileSelectProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const selectedOption = options.find(opt => opt.value === value);
  const displayText = selectedOption ? selectedOption.label : placeholder;
  const isPlaceholder = !selectedOption;

  return (
    <>
      <select
        id={id}
        {...nativeProps}
        className={`ds-input reg-mselect-native${isPlaceholder ? ' is-placeholder' : ''}${className ? ` ${className}` : ''}`}
        value={value}
        disabled={disabled}
        aria-label={ariaLabel}
        onChange={e => onChange(e.target.value)}
      >
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {options.map(opt => (
          <option key={opt.value} value={opt.value} disabled={opt.disabled}>
            {opt.label}
          </option>
        ))}
      </select>

      <button
        type="button"
        className={`ds-input reg-mselect-trigger${isPlaceholder ? ' is-placeholder' : ''}${invalid ? ' is-invalid' : ''}${className ? ` ${className}` : ''}`}
        aria-label={ariaLabel ?? sheetTitle}
        aria-haspopup="listbox"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen(true)}
      >
        <span className="reg-mselect-value">{displayText}</span>
        <ChevronDown size={15} strokeWidth={2.1} className="reg-mselect-chevron" aria-hidden="true" />
      </button>

      {open && (
        <div
          className="reg-mselect-backdrop"
          role="presentation"
          onClick={() => setOpen(false)}
        >
          <div
            className="reg-mselect-sheet"
            role="dialog"
            aria-modal="true"
            aria-label={sheetTitle}
            onClick={e => e.stopPropagation()}
          >
            <div className="reg-mselect-handle" aria-hidden="true" />
            <div className="reg-mselect-header">
              <span className="reg-mselect-title">{sheetTitle}</span>
              <button
                type="button"
                className="reg-mselect-close"
                aria-label="Close options"
                onClick={() => setOpen(false)}
              >
                <X size={16} strokeWidth={2.2} aria-hidden="true" />
              </button>
            </div>
            <ul className="reg-mselect-list" role="listbox" aria-label={sheetTitle}>
              {options.map(opt => {
                const active = opt.value === value;
                return (
                  <li key={opt.value} role="none">
                    <button
                      type="button"
                      role="option"
                      aria-selected={active}
                      disabled={opt.disabled}
                      className={`reg-mselect-option${active ? ' is-selected' : ''}`}
                      onClick={() => {
                        onChange(opt.value);
                        setOpen(false);
                      }}
                    >
                      <span>{opt.label}</span>
                      {active && <Check size={16} strokeWidth={2.4} className="reg-mselect-check" aria-hidden="true" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}
