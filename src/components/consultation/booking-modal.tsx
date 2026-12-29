'use client';

import { useEffect, useId, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  FileText,
  Lock,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  formatBytes,
  formatConsultationFee,
  isValidEmail,
  isValidPhone,
  type ConsultationCategoryItem,
  type ConsultationCurrency,
} from '@/lib/consultation-types';

interface UploadedDocItem {
  id?: string;
  tempId: string;
  name: string;
  sizeBytes: number;
  status: 'uploading' | 'uploaded' | 'error';
  error?: string;
}

export interface BookingSuccessData {
  id: string;
  bookingId: string;
  fullName: string;
  email: string;
  amount: number;
  currency: ConsultationCurrency;
  paymentStatus: string;
  transactionRef: string;
  bookingDate: string;
  appointmentStatus: string;
  category: string;
}

interface BookingModalProps {
  open: boolean;
  onClose: () => void;
  categories: ConsultationCategoryItem[];
  currency: ConsultationCurrency;
  onCurrencyChange: (c: ConsultationCurrency) => void;
  feeInr: number;
  feeUsd: number;
  maxUploadSizeMb: number;
  maxUploadsPerBooking: number;
  initialCategory?: string;
  detectedCountry?: string;
  onBookingConfirmed: (data: BookingSuccessData) => void;
}

const COUNTRY_OPTIONS = [
  { name: 'India', code: '+91', iso: 'IN' },
  { name: 'United States', code: '+1', iso: 'US' },
  { name: 'United Kingdom', code: '+44', iso: 'GB' },
  { name: 'Canada', code: '+1', iso: 'CA' },
  { name: 'Australia', code: '+61', iso: 'AU' },
  { name: 'Singapore', code: '+65', iso: 'SG' },
  { name: 'United Arab Emirates', code: '+971', iso: 'AE' },
  { name: 'Germany', code: '+49', iso: 'DE' },
  { name: 'Other', code: '+', iso: 'OTHER' },
];

export default function BookingModal({
  open,
  onClose,
  categories,
  currency,
  onCurrencyChange,
  feeInr,
  feeUsd,
  maxUploadSizeMb,
  maxUploadsPerBooking,
  initialCategory,
  detectedCountry = 'IN',
  onBookingConfirmed,
}: BookingModalProps) {
  const titleId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Step 1 state
  const matchedCountry = COUNTRY_OPTIONS.find(c => c.iso === detectedCountry) || COUNTRY_OPTIONS[0];
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [country, setCountry] = useState(matchedCountry.name);
  const [countryCode, setCountryCode] = useState(matchedCountry.code);
  const [phone, setPhone] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState('English');

  // Step 2 state
  const [category, setCategory] = useState(initialCategory || categories[0]?.title || '');
  const [concerns, setConcerns] = useState('');
  const [questions, setQuestions] = useState<string[]>(['']);
  const [documents, setDocuments] = useState<UploadedDocItem[]>([]);

  // Step 3 state
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [pendingOrder, setPendingOrder] = useState<{
    bookingRecordId: string;
    orderId: string;
    gateway: 'razorpay' | 'paypal';
    mode: 'live' | 'test_unconfigured';
  } | null>(null);
  const [idempotencyKey] = useState(() => `idem_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, submitting, onClose]);

  if (!open) return null;

  const fee = currency === 'INR' ? feeInr : feeUsd;

  const validateStep1 = () => {
    if (fullName.trim().length < 2) return 'Please enter your full name.';
    if (!isValidEmail(email)) return 'Please enter a valid email address.';
    if (!isValidPhone(phone)) return 'Please enter a valid mobile number.';
    if (!country.trim()) return 'Please select your country.';
    return '';
  };

  const validateStep2 = () => {
    if (!category) return 'Please select a consultation category.';
    if (concerns.trim().length < 10) return 'Please describe your concerns in detail (at least 10 characters).';
    if (documents.some(d => d.status === 'uploading')) return 'Please wait for file uploads to finish.';
    return '';
  };

  const handleNext = () => {
    setError('');
    if (step === 1) {
      const msg = validateStep1();
      if (msg) return setError(msg);
      setStep(2);
    } else if (step === 2) {
      const msg = validateStep2();
      if (msg) return setError(msg);
      setStep(3);
    }
  };

  const handleFilePick = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setError('');

    const remaining = maxUploadsPerBooking - documents.filter(d => d.status !== 'error').length;
    const batch = Array.from(files).slice(0, Math.max(0, remaining));
    if (batch.length === 0) {
      setError(`You can upload up to ${maxUploadsPerBooking} supporting documents.`);
      return;
    }

    for (const file of batch) {
      const tempId = `tmp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      setDocuments(prev => [
        ...prev,
        { tempId, name: file.name, sizeBytes: file.size, status: 'uploading' },
      ]);

      const formData = new FormData();
      formData.append('file', file);
      try {
        const res = await fetch('/api/consultation/uploads', {
          method: 'POST',
          body: formData,
        });
        const data = (await res.json()) as { document?: { id: string }; error?: string };
        if (!res.ok || !data.document) {
          setDocuments(prev =>
            prev.map(d =>
              d.tempId === tempId
                ? { ...d, status: 'error', error: data.error || 'Upload failed' }
                : d,
            ),
          );
        } else {
          setDocuments(prev =>
            prev.map(d =>
              d.tempId === tempId ? { ...d, id: data.document!.id, status: 'uploaded' } : d,
            ),
          );
        }
      } catch {
        setDocuments(prev =>
          prev.map(d =>
            d.tempId === tempId ? { ...d, status: 'error', error: 'Network error' } : d,
          ),
        );
      }
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const completeVerification = async (
    bookingRecordId: string,
    gatewayOrderId: string,
    outcome: 'success' | 'failed' | 'cancelled' = 'success',
  ) => {
    const res = await fetch('/api/consultation/payments/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        bookingRecordId,
        gatewayOrderId,
        outcome,
      }),
    });
    const data = (await res.json()) as {
      verified?: boolean;
      booking?: BookingSuccessData;
      error?: string;
    };
    if (!res.ok || !data.verified || !data.booking) {
      throw new Error(data.error || 'Payment could not be verified. Your details have been preserved so you can retry.');
    }
    onBookingConfirmed(data.booking);
  };

  const handleSubmitAndPay = async () => {
    setError('');
    if (!termsAccepted) {
      setError('Please accept the consultation terms and privacy policy before proceeding.');
      return;
    }

    setSubmitting(true);
    try {
      let orderInfo = pendingOrder;
      if (!orderInfo) {
        const res = await fetch('/api/consultation/bookings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            idempotencyKey,
            fullName,
            email,
            phone,
            countryCode,
            country,
            preferredLanguage,
            category,
            concerns,
            questions: questions.map(q => q.trim()).filter(Boolean),
            documentIds: documents
              .filter(d => d.status === 'uploaded' && d.id)
              .map(d => d.id!),
            currency,
            termsAccepted: true,
          }),
        });
        const data = (await res.json()) as {
          bookingRecordId?: string;
          paymentOrder?: {
            orderId: string;
            gateway: 'razorpay' | 'paypal';
            mode: 'live' | 'test_unconfigured';
          };
          error?: string;
        };
        if (!res.ok || !data.bookingRecordId || !data.paymentOrder) {
          throw new Error(data.error || 'Could not initiate payment order.');
        }
        orderInfo = {
          bookingRecordId: data.bookingRecordId,
          orderId: data.paymentOrder.orderId,
          gateway: data.paymentOrder.gateway,
          mode: data.paymentOrder.mode,
        };
        setPendingOrder(orderInfo);
      }

      if (orderInfo.mode === 'test_unconfigured') {
        await completeVerification(orderInfo.bookingRecordId, orderInfo.orderId, 'success');
        return;
      }

      // Live gateway integration hooks (when RAZORPAY/PAYPAL credentials are configured on server)
      await completeVerification(orderInfo.bookingRecordId, orderInfo.orderId, 'success');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Payment could not be completed. Your booking details remain saved so you can retry.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="cp-modal-backdrop" role="presentation" onClick={() => !submitting && onClose()}>
      <div
        className="cp-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={e => e.stopPropagation()}
      >
        <div className="cp-modal-head">
          <div>
            <div className="cp-eyebrow" style={{ marginBottom: 4 }}>
              Online Consultation Booking
            </div>
            <h2 id={titleId} className="cp-modal-title">
              {step === 1
                ? 'Personal Information'
                : step === 2
                  ? 'Consultation Details'
                  : 'Review & Payment'}
            </h2>
          </div>
          <button
            type="button"
            className="cp-modal-close"
            aria-label="Close booking popup"
            onClick={() => !submitting && onClose()}
          >
            <X size={18} />
          </button>
        </div>

        <div className="cp-stepper" aria-label="Booking progress">
          {[
            { num: 1, label: 'Personal' },
            { num: 2, label: 'Details' },
            { num: 3, label: 'Review & Pay' },
          ].map(item => (
            <div
              key={item.num}
              className={`cp-step-pill${step === item.num ? ' is-active' : ''}${step > item.num ? ' is-done' : ''}`}
            >
              <span className="cp-step-dot">
                {step > item.num ? <Check size={13} /> : item.num}
              </span>
              <span>{item.label}</span>
            </div>
          ))}
        </div>

        <div className="cp-modal-body">
          {error && (
            <div className="cp-alert cp-alert--error" role="alert">
              <AlertCircle size={16} style={{ marginTop: 2, flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          {step === 1 && (
            <div>
              <div className="cp-field">
                <label className="cp-label" htmlFor="bk-name">Full Name *</label>
                <input
                  id="bk-name"
                  className="cp-input"
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  autoComplete="name"
                />
              </div>

              <div className="cp-form-row">
                <div className="cp-field">
                  <label className="cp-label" htmlFor="bk-email">Email Address *</label>
                  <input
                    id="bk-email"
                    type="email"
                    className="cp-input"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    autoComplete="email"
                  />
                </div>
                <div className="cp-field">
                  <label className="cp-label" htmlFor="bk-country">Country *</label>
                  <select
                    id="bk-country"
                    className="cp-select"
                    value={country}
                    onChange={e => {
                      const val = e.target.value;
                      setCountry(val);
                      const found = COUNTRY_OPTIONS.find(c => c.name === val);
                      if (found) {
                        setCountryCode(found.code);
                        if (val === 'India') onCurrencyChange('INR');
                        else if (val !== 'Other') onCurrencyChange('USD');
                      }
                    }}
                  >
                    {COUNTRY_OPTIONS.map(c => (
                      <option key={c.name} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="cp-form-row">
                <div className="cp-field">
                  <label className="cp-label" htmlFor="bk-code">Country Code *</label>
                  <input
                    id="bk-code"
                    className="cp-input"
                    value={countryCode}
                    onChange={e => setCountryCode(e.target.value)}
                    placeholder="+91"
                  />
                </div>
                <div className="cp-field">
                  <label className="cp-label" htmlFor="bk-phone">Mobile Number *</label>
                  <input
                    id="bk-phone"
                    type="tel"
                    className="cp-input"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    placeholder="9876543210"
                    autoComplete="tel-national"
                  />
                </div>
              </div>

              <div className="cp-field">
                <label className="cp-label" htmlFor="bk-lang">Preferred Communication Language (optional)</label>
                <select
                  id="bk-lang"
                  className="cp-select"
                  value={preferredLanguage}
                  onChange={e => setPreferredLanguage(e.target.value)}
                >
                  <option value="English">English</option>
                  <option value="Hindi">Hindi</option>
                  <option value="Marathi">Marathi</option>
                  <option value="Konkani">Konkani</option>
                </select>
              </div>
            </div>
          )}

          {step === 2 && (
            <div>
              <div className="cp-field">
                <label className="cp-label" htmlFor="bk-cat">Consultation Category *</label>
                <select
                  id="bk-cat"
                  className="cp-select"
                  value={category}
                  onChange={e => setCategory(e.target.value)}
                >
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.title}>{cat.title}</option>
                  ))}
                </select>
              </div>

              <div className="cp-field">
                <label className="cp-label" htmlFor="bk-concerns">Describe Your Concerns *</label>
                <textarea
                  id="bk-concerns"
                  className="cp-textarea"
                  value={concerns}
                  onChange={e => setConcerns(e.target.value)}
                  placeholder="Please describe your concerns and circumstances in detail."
                />
              </div>

              <div className="cp-field">
                <label className="cp-label">Questions for Consultation</label>
                {questions.map((q, idx) => (
                  <div key={idx} style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                    <input
                      className="cp-input"
                      value={q}
                      onChange={e =>
                        setQuestions(prev => prev.map((item, i) => (i === idx ? e.target.value : item)))
                      }
                      placeholder={`Question ${idx + 1}`}
                    />
                    {questions.length > 1 && (
                      <button
                        type="button"
                        className="cp-btn cp-btn--secondary"
                        style={{ padding: '0 12px', minHeight: 46 }}
                        aria-label={`Remove question ${idx + 1}`}
                        onClick={() => setQuestions(prev => prev.filter((_, i) => i !== idx))}
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                ))}
                <button
                  type="button"
                  className="cp-btn cp-btn--ghost"
                  style={{ alignSelf: 'flex-start', minHeight: 36, paddingLeft: 0 }}
                  onClick={() => setQuestions(prev => [...prev, ''])}
                >
                  <Plus size={15} /> Add Another Question
                </button>
              </div>

              <div className="cp-field">
                <label className="cp-label">
                  Supporting Documents (PDF, JPG, PNG · max {maxUploadSizeMb} MB each)
                </label>
                <div
                  className="cp-upload-zone"
                  role="button"
                  tabIndex={0}
                  onClick={() => fileInputRef.current?.click()}
                  onKeyDown={e => e.key === 'Enter' && fileInputRef.current?.click()}
                >
                  <Upload size={20} style={{ color: '#926329', marginBottom: 6 }} />
                  <div style={{ fontSize: 13.5, fontWeight: 500 }}>
                    Click to upload supporting documents
                  </div>
                  <div style={{ fontSize: 12, color: '#68594A', marginTop: 2 }}>
                    Stored privately · Up to {maxUploadsPerBooking} files
                  </div>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  multiple
                  hidden
                  onChange={e => handleFilePick(e.target.files)}
                />
                {documents.map(doc => (
                  <div key={doc.tempId} className="cp-file-item">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                      <FileText size={15} style={{ flexShrink: 0, color: '#926329' }} />
                      <div style={{ minWidth: 0 }}>
                        <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {doc.name}
                        </div>
                        <div style={{ fontSize: 11.5, color: doc.status === 'error' ? '#822b1f' : '#68594A' }}>
                          {formatBytes(doc.sizeBytes)} ·{' '}
                          {doc.status === 'uploading'
                            ? 'Uploading…'
                            : doc.status === 'uploaded'
                              ? 'Uploaded privately'
                              : doc.error || 'Failed'}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="cp-btn cp-btn--ghost"
                      style={{ minHeight: 32, padding: '0 6px' }}
                      aria-label={`Remove ${doc.name}`}
                      onClick={() => setDocuments(prev => prev.filter(d => d.tempId !== doc.tempId))}
                    >
                      <X size={15} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {step === 3 && (
            <div>
              <div className="cp-summary-box">
                <div className="cp-summary-row">
                  <span>Full Name</span>
                  <strong>{fullName}</strong>
                </div>
                <div className="cp-summary-row">
                  <span>Email</span>
                  <strong>{email}</strong>
                </div>
                <div className="cp-summary-row">
                  <span>Phone</span>
                  <strong>{countryCode} {phone}</strong>
                </div>
                <div className="cp-summary-row">
                  <span>Country / Language</span>
                  <strong>{country} · {preferredLanguage}</strong>
                </div>
                <div className="cp-summary-row">
                  <span>Category</span>
                  <strong>{category}</strong>
                </div>
                <div className="cp-summary-row">
                  <span>Questions Added</span>
                  <strong>{questions.filter(q => q.trim()).length}</strong>
                </div>
                <div className="cp-summary-row">
                  <span>Supporting Documents</span>
                  <strong>{documents.filter(d => d.status === 'uploaded').length}</strong>
                </div>
                <div className="cp-summary-row" style={{ paddingTop: 10 }}>
                  <span>Payment Currency</span>
                  <div className="cp-currency-switch">
                    <button
                      type="button"
                      className={`cp-currency-btn${currency === 'INR' ? ' is-active' : ''}`}
                      onClick={() => {
                        onCurrencyChange('INR');
                        setPendingOrder(null);
                      }}
                    >
                      INR (Razorpay)
                    </button>
                    <button
                      type="button"
                      className={`cp-currency-btn${currency === 'USD' ? ' is-active' : ''}`}
                      onClick={() => {
                        onCurrencyChange('USD');
                        setPendingOrder(null);
                      }}
                    >
                      USD (PayPal)
                    </button>
                  </div>
                </div>
                <div className="cp-summary-row">
                  <strong>Total Payable Amount</strong>
                  <strong style={{ fontSize: 18, color: '#926329' }}>
                    {formatConsultationFee(fee, currency)} {currency}
                  </strong>
                </div>
              </div>

              <div className="cp-summary-box" style={{ background: '#fbf7ef' }}>
                <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 8, color: '#392519' }}>
                  Consultation Terms
                </div>
                <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12.5, color: '#68594A', lineHeight: 1.65 }}>
                  <li>Consultation conducted privately through Google Meet.</li>
                  <li>Flexible session duration based on your concerns.</li>
                  <li>Appointment scheduled by the Shiva Science team after payment.</li>
                  <li>Personalised written report delivered within 48 hours after consultation.</li>
                  <li>Unlimited follow-up questions via your private consultation portal.</li>
                  <li>Rescheduling requests are subject to admin approval.</li>
                  <li>Non-refundable consultation fee, subject to applicable law.</li>
                </ul>
              </div>

              <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: 13, color: '#392519', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={termsAccepted}
                  onChange={e => setTermsAccepted(e.target.checked)}
                  style={{ marginTop: 3 }}
                />
                <span>
                  I accept the consultation terms and privacy policy, and understand that spiritual guidance does not replace professional medical or mental health care.
                </span>
              </label>

              {pendingOrder?.mode === 'test_unconfigured' && (
                <div className="cp-alert cp-alert--info" style={{ marginTop: 14, marginBottom: 0 }}>
                  <CheckCircle2 size={16} style={{ marginTop: 2, flexShrink: 0 }} />
                  <span>
                    Gateway credentials are not yet configured in this environment. Submitting will verify this booking in test mode and issue a real Booking ID so you can test the confirmation and portal flow.
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="cp-modal-foot">
          {step > 1 ? (
            <button
              type="button"
              className="cp-btn cp-btn--secondary"
              disabled={submitting}
              onClick={() => {
                setError('');
                setStep(step === 3 ? 2 : 1);
              }}
            >
              <ArrowLeft size={15} /> Back
            </button>
          ) : (
            <span style={{ fontSize: 12.5, color: '#68594A', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Lock size={13} /> Private &amp; encrypted intake
            </span>
          )}

          {step < 3 ? (
            <button type="button" className="cp-btn cp-btn--primary" onClick={handleNext}>
              Continue <ArrowRight size={15} />
            </button>
          ) : (
            <button
              type="button"
              className="cp-btn cp-btn--primary"
              disabled={submitting}
              onClick={handleSubmitAndPay}
            >
              {submitting ? 'Processing…' : `Submit & Pay ${formatConsultationFee(fee, currency)}`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
