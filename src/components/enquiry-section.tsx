'use client';

import { useState, type FormEvent } from 'react';
import {
  BedDouble,
  Calendar,
  CheckCircle2,
  GraduationCap,
  HeartPulse,
  Info,
  Lock,
  Mail,
  MessageSquare,
  Phone,
  Send,
  User,
  Users,
} from 'lucide-react';
import '@/styles/enquiry.css';

const ENQUIRY_TOPICS = [
  { id: 'course', label: 'Course Information', icon: 'lotus' },
  { id: 'events', label: 'Upcoming Events', icon: 'calendar' },
  { id: 'stay', label: 'Accommodation & Stay', icon: 'bed' },
  { id: 'healing', label: 'Healing Sessions', icon: 'heart' },
  { id: 'group', label: 'Group / Batch Registration', icon: 'users' },
  { id: 'general', label: 'General Enquiry', icon: 'info' },
] as const;

type TopicLabel = (typeof ENQUIRY_TOPICS)[number]['label'];

function EnquiryLotusOrnament({ width = 44, height = 26 }: { width?: number; height?: number }) {
  return (
    <svg viewBox="0 0 48 28" width={width} height={height} fill="none" aria-hidden="true">
      <path
        d="M24 3 C20.4 9.2, 20 16.4, 24 22.8 C28 16.4, 27.6 9.2, 24 3 Z"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinejoin="round"
      />
      <path
        d="M22.2 22.4 C16.2 19.4, 13.4 13.8, 13.4 7.8 C17.4 10.6, 20.6 15.6, 22.2 22.4 Z"
        stroke="currentColor"
        strokeWidth="1.55"
        strokeLinejoin="round"
      />
      <path
        d="M25.8 22.4 C31.8 19.4, 34.6 13.8, 34.6 7.8 C30.6 10.6, 27.4 15.6, 25.8 22.4 Z"
        stroke="currentColor"
        strokeWidth="1.55"
        strokeLinejoin="round"
      />
      <path
        d="M20.6 23.2 C13.2 22.6, 7.6 19, 4.8 13.6 C10.6 14.4, 16 17.6, 20.6 23.2 Z"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinejoin="round"
      />
      <path
        d="M27.4 23.2 C34.8 22.6, 40.4 19, 43.2 13.6 C37.4 14.4, 32 17.6, 27.4 23.2 Z"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CornerLotusWatermark({ side }: { side: 'left' | 'right' }) {
  return (
    <svg
      className={`enquiry-bg-lotus is-${side}`}
      viewBox="0 0 260 220"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M130 20 C104 68, 102 122, 130 176 C158 122, 156 68, 130 20 Z"
        fill="rgba(229, 204, 164, 0.24)"
        stroke="rgba(181, 136, 53, 0.14)"
        strokeWidth="1.2"
      />
      <path
        d="M122 172 C76 148, 52 106, 52 54 C84 78, 108 118, 122 172 Z"
        fill="rgba(229, 204, 164, 0.2)"
        stroke="rgba(181, 136, 53, 0.12)"
        strokeWidth="1.1"
      />
      <path
        d="M138 172 C184 148, 208 106, 208 54 C176 78, 152 118, 138 172 Z"
        fill="rgba(229, 204, 164, 0.2)"
        stroke="rgba(181, 136, 53, 0.12)"
        strokeWidth="1.1"
      />
      <path
        d="M112 178 C62 176, 22 152, 8 108 C48 112, 86 136, 112 178 Z"
        fill="rgba(229, 204, 164, 0.16)"
        stroke="rgba(181, 136, 53, 0.11)"
        strokeWidth="1"
      />
      <path
        d="M148 178 C198 176, 238 152, 252 108 C212 112, 174 136, 148 178 Z"
        fill="rgba(229, 204, 164, 0.16)"
        stroke="rgba(181, 136, 53, 0.11)"
        strokeWidth="1"
      />
    </svg>
  );
}

function TopicIcon({ icon }: { icon: (typeof ENQUIRY_TOPICS)[number]['icon'] }) {
  if (icon === 'lotus') return <EnquiryLotusOrnament width={38} height={24} />;
  if (icon === 'calendar') return <Calendar size={28} strokeWidth={1.85} aria-hidden="true" />;
  if (icon === 'bed') return <BedDouble size={30} strokeWidth={1.85} aria-hidden="true" />;
  if (icon === 'heart') return <HeartPulse size={29} strokeWidth={1.85} aria-hidden="true" />;
  if (icon === 'users') return <Users size={29} strokeWidth={1.85} aria-hidden="true" />;
  return <Info size={29} strokeWidth={1.85} aria-hidden="true" />;
}

function WhatsAppGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10.5" fill="#25D366" />
      <path
        d="M16.9 14.3c-.26-.13-1.56-.77-1.8-.86-.24-.09-.42-.13-.6.13-.18.26-.69.86-.84 1.03-.15.18-.31.2-.57.07-.26-.13-1.12-.41-2.13-1.31-.79-.7-1.32-1.57-1.47-1.83-.15-.26-.02-.4.11-.53.12-.12.26-.31.4-.46.13-.15.18-.26.26-.44.09-.18.04-.33-.02-.46-.07-.13-.6-1.45-.82-1.99-.22-.52-.44-.45-.6-.46h-.51c-.18 0-.46.07-.7.33-.24.26-.92.9-.92 2.2s.95 2.55 1.08 2.73c.13.18 1.86 2.84 4.5 3.98.63.27 1.12.43 1.5.56.63.2 1.2.17 1.66.1.51-.08 1.56-.64 1.78-1.25.22-.62.22-1.14.15-1.25-.06-.11-.24-.18-.5-.31Z"
        fill="#fff"
      />
    </svg>
  );
}

export default function EnquirySection() {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState<TopicLabel | ''>('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const handleTopicPick = (label: TopicLabel) => {
    setTopic(label);
    setError('');
    setSubmittedRef(null);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setSubmittedRef(null);

    if (fullName.trim().length < 2) {
      setError('Please enter your name.');
      return;
    }
    if (phone.replace(/\D/g, '').length < 7) {
      setError('Please enter a valid mobile number.');
      return;
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!topic) {
      setError('Please select what your enquiry is for.');
      return;
    }
    if (message.trim().length < 5) {
      setError('Please enter a short message.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic,
          fullName: fullName.trim(),
          phone: phone.trim(),
          email: email.trim(),
          message: message.trim(),
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        enquiry?: { refCode?: string };
      };

      if (!res.ok) {
        setError(data.error || 'Could not submit your enquiry. Please try again.');
        return;
      }

      setSubmittedRef(data.enquiry?.refCode || 'RECEIVED');
      setFullName('');
      setPhone('');
      setEmail('');
      setTopic('');
      setMessage('');
    } catch {
      setError('Network error while sending your enquiry. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="enquiry"
      className="enquiry-section"
      aria-labelledby="enquiry-heading"
    >
      <CornerLotusWatermark side="left" />
      <CornerLotusWatermark side="right" />

      <div className="enquiry-inner">
        <div className="enquiry-grid">
          {/* Left Column */}
          <div className="enquiry-left">
            <header className="enquiry-header">
              <div className="enquiry-ornament" aria-hidden="true">
                <span className="enquiry-ornament-line" />
                <span className="enquiry-lotus-icon">
                  <EnquiryLotusOrnament />
                </span>
                <span className="enquiry-ornament-line" />
              </div>

              <p className="enquiry-eyebrow">Get in Touch</p>

              <h2 id="enquiry-heading" className="enquiry-title">
                Enquiry &amp; Registration
              </h2>

              <p className="enquiry-subtitle">
                Have questions about our courses, events, accommodation or healings? We&rsquo;re here to help you.
              </p>
            </header>

            {/* 6 Quick Enquiry Topic Pills */}
            <div className="enquiry-topics" role="group" aria-label="Select enquiry topic">
              {ENQUIRY_TOPICS.map(item => {
                const isActive = topic === item.label;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={isActive}
                    className={`enquiry-topic-pill${isActive ? ' is-active' : ''}`}
                    onClick={() => handleTopicPick(item.label)}
                  >
                    <span className="enquiry-topic-icon">
                      <TopicIcon icon={item.icon} />
                    </span>
                    <span className="enquiry-topic-label">{item.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Bottom Contact Bar */}
            <div className="enquiry-contact-bar">
              <a
                href="https://wa.me/919359264077"
                target="_blank"
                rel="noopener noreferrer"
                className="enquiry-contact-item"
              >
                <WhatsAppGlyph />
                <span className="enquiry-contact-text">
                  <strong>Chat on WhatsApp</strong>
                  <span>+91 9359264077</span>
                </span>
              </a>

              <a href="tel:+919359264077" className="enquiry-contact-item">
                <span className="enquiry-contact-icon is-gold" aria-hidden="true">
                  <Phone size={20} strokeWidth={2} />
                </span>
                <span className="enquiry-contact-text">
                  <strong>Call Us</strong>
                  <span>+91 9359264077</span>
                </span>
              </a>

              <a href="mailto:connect@shivascience.com" className="enquiry-contact-item">
                <span className="enquiry-contact-icon is-gold" aria-hidden="true">
                  <Mail size={20} strokeWidth={2} />
                </span>
                <span className="enquiry-contact-text">
                  <strong>Email Us</strong>
                  <span>connect@shivascience.com</span>
                </span>
              </a>
            </div>
          </div>

          {/* Right Column: Enquiry Form Card */}
          <div className="enquiry-card">
            <h3 className="enquiry-card-title">
              <Send size={18} strokeWidth={2.1} className="enquiry-card-title-icon" aria-hidden="true" />
              <span>Send an Enquiry</span>
            </h3>

            <form className="enquiry-form" onSubmit={handleSubmit} noValidate>
              <div className="enquiry-form-row">
                <label className="enquiry-field">
                  <User size={16} strokeWidth={1.9} className="enquiry-field-icon" aria-hidden="true" />
                  <input
                    type="text"
                    name="fullName"
                    value={fullName}
                    onChange={e => setFullName(e.target.value)}
                    placeholder="Your Name *"
                    autoComplete="name"
                    required
                  />
                </label>

                <label className="enquiry-field">
                  <Phone size={16} strokeWidth={1.9} className="enquiry-field-icon" aria-hidden="true" />
                  <input
                    type="tel"
                    name="phone"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    placeholder="Mobile Number *"
                    autoComplete="tel"
                    required
                  />
                </label>
              </div>

              <label className="enquiry-field">
                <Mail size={16} strokeWidth={1.9} className="enquiry-field-icon" aria-hidden="true" />
                <input
                  type="email"
                  name="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="Email Address"
                  autoComplete="email"
                />
              </label>

              <label className="enquiry-field is-select">
                <GraduationCap size={17} strokeWidth={1.9} className="enquiry-field-icon" aria-hidden="true" />
                <select
                  name="topic"
                  value={topic}
                  onChange={e => setTopic(e.target.value as TopicLabel | '')}
                  required
                >
                  <option value="">Enquiry For *</option>
                  {ENQUIRY_TOPICS.map(item => (
                    <option key={item.id} value={item.label}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="enquiry-field is-textarea">
                <MessageSquare size={16} strokeWidth={1.9} className="enquiry-field-icon" aria-hidden="true" />
                <textarea
                  name="message"
                  rows={4}
                  value={message}
                  onChange={e => setMessage(e.target.value)}
                  placeholder="Your Message *"
                  required
                />
              </label>

              {error && (
                <p className="enquiry-feedback is-error" role="alert">
                  {error}
                </p>
              )}

              {submittedRef && (
                <p className="enquiry-feedback is-success" role="status">
                  <CheckCircle2 size={16} aria-hidden="true" />
                  <span>
                    Thank you! Your enquiry has been received
                    {submittedRef !== 'RECEIVED' ? ` (Ref: ${submittedRef})` : ''}. Our team will contact you shortly.
                  </span>
                </p>
              )}

              <button
                type="submit"
                className="enquiry-submit"
                disabled={submitting}
              >
                <Send size={16} strokeWidth={2.1} aria-hidden="true" />
                <span>{submitting ? 'Sending Enquiry…' : 'Submit Enquiry'}</span>
              </button>

              <p className="enquiry-privacy">
                <Lock size={14} strokeWidth={1.9} aria-hidden="true" />
                <span>Your information is kept private and will be used only to respond to your enquiry.</span>
              </p>
            </form>
          </div>

          {/* Mobile-only privacy note placed below contact bar */}
          <p className="enquiry-mobile-privacy">
            <Lock size={13} strokeWidth={1.9} aria-hidden="true" />
            <span>Your information is kept private and will be used only to respond to your enquiry.</span>
          </p>
        </div>
      </div>
    </section>
  );
}
