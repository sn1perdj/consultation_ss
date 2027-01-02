import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ExternalLink,
  Globe,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Sparkles,
} from 'lucide-react';
import PolicyLayout from '@/components/policy-layout';

export const metadata: Metadata = {
  title: 'Contact Us | Shiva Science Charitable Trust',
  description:
    'Contact Shiva Science Charitable Trust at Dhamse Ashram, Sattari, Goa. Phone, WhatsApp, email, and support links for consultations and programs.',
};

export default function ContactPage() {
  return (
    <PolicyLayout
      active="contact"
      eyebrow="Get in Touch"
      title="Contact Shiva Science"
      subtitle="Connect with the Shiva Science Charitable Trust team for assistance with online consultations, payments, scheduling, courses, or ashram visits."
      updatedAt="Dhamse Ashram · Sattari Taluka, North Goa, India"
    >
      <p>
        We are here to assist seekers regarding upcoming Chakra Meditation courses, healing programs, residential stays at Dhamse Ashram, and online spiritual consultations.
      </p>

      <div className="pol-contact-grid">
        <div className="pol-contact-card">
          <div className="pol-contact-card-head">
            <span className="pol-contact-icon" aria-hidden="true"><Phone size={18} /></span>
            <div className="pol-contact-card-label">Phone &amp; WhatsApp</div>
          </div>
          <a href="tel:+919359264077">+91 9359264077</a>
          <a href="tel:+918830508724">+91 8830508724</a>
          <a
            href="https://wa.me/919359264077"
            target="_blank"
            rel="noopener noreferrer"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--color-gold-btn)', marginTop: 4 }}
          >
            <MessageCircle size={14} /> Chat on WhatsApp
          </a>
        </div>

        <div className="pol-contact-card">
          <div className="pol-contact-card-head">
            <span className="pol-contact-icon" aria-hidden="true"><Mail size={18} /></span>
            <div className="pol-contact-card-label">Email</div>
          </div>
          <a href="mailto:connect@shivascience.com">connect@shivascience.com</a>
          <a href="mailto:shivasciencetrust@gmail.com">shivasciencetrust@gmail.com</a>
        </div>

        <div className="pol-contact-card">
          <div className="pol-contact-card-head">
            <span className="pol-contact-icon" aria-hidden="true"><MapPin size={18} /></span>
            <div className="pol-contact-card-label">Ashram Address</div>
          </div>
          <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.6, color: 'var(--color-text)' }}>
            Shiva Science Charitable Trust
            <br />
            House No. 01, Dhamse Village,
            <br />
            P.O. Guleli, Sattari Taluka,
            <br />
            Goa — 403506 (near Valpoi, North Goa)
          </p>
        </div>

        <div className="pol-contact-card">
          <div className="pol-contact-card-head">
            <span className="pol-contact-icon" aria-hidden="true"><Sparkles size={18} /></span>
            <div className="pol-contact-card-label">Consultation Portal</div>
          </div>
          <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55, color: 'var(--color-text-muted)' }}>
            Already booked a session? Access your Google Meet link, written report, or follow-up questions.
          </p>
          <Link href="/consultation#track" style={{ color: 'var(--color-gold-btn)', marginTop: 4 }}>
            Open Consultation Portal →
          </Link>
        </div>
      </div>

      <h2>Official Channels</h2>
      <div className="pol-social-row">
        <a
          href="https://shivascience.com"
          target="_blank"
          rel="noopener noreferrer"
          className="pol-social-pill"
        >
          <Globe size={15} /> shivascience.com <ExternalLink size={12} />
        </a>
        <a
          href="https://www.youtube.com/@shiva.science"
          target="_blank"
          rel="noopener noreferrer"
          className="pol-social-pill"
        >
          YouTube (@shiva.science) <ExternalLink size={12} />
        </a>
        <a
          href="https://www.instagram.com/shiva.science/"
          target="_blank"
          rel="noopener noreferrer"
          className="pol-social-pill"
        >
          Instagram (@shiva.science) <ExternalLink size={12} />
        </a>
        <a
          href="https://www.facebook.com/shiva.science/"
          target="_blank"
          rel="noopener noreferrer"
          className="pol-social-pill"
        >
          Facebook <ExternalLink size={12} />
        </a>
      </div>

      <div className="pol-callout">
        Looking to submit a general program enquiry? Visit the{' '}
        <Link href="/#contact">homepage enquiry form</Link> or book an online session directly on the{' '}
        <Link href="/consultation">Online Consultation page</Link>.
      </div>
    </PolicyLayout>
  );
}
