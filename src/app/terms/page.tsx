import type { Metadata } from 'next';
import Link from 'next/link';
import PolicyLayout from '@/components/policy-layout';

export const metadata: Metadata = {
  title: 'Terms & Conditions | Shiva Science Charitable Trust',
  description:
    'Terms and conditions governing use of the Shiva Science website, meditation courses, ashram programs, and online consultation services.',
};

export default function TermsPage() {
  return (
    <PolicyLayout
      active="terms"
      eyebrow="Legal & Terms"
      title="Terms & Conditions"
      subtitle="General terms governing your access to shivascience.com, participation in Shiva Science Charitable Trust programs, and use of our online consultation portal."
      updatedAt="Entity: Shiva Science Charitable Trust · Dhamse Village, Sattari, Goa — 403506"
    >
      <p>
        These Terms &amp; Conditions govern your use of the website operated by <strong>Shiva Science Charitable Trust</strong> (Dhamse Village, P.O. Guleli, Sattari Taluka, Goa — 403506) and all programs, digital content, events, and online consultations offered through it. By accessing our website or completing a registration, you agree to these terms.
      </p>

      <h2 data-num="01">Nature of Services &amp; Spiritual Disclaimer</h2>
      <p>
        Shiva Science offers classical Vedic meditation programs, chakra purification practices, spiritual workshops, ashram retreats, and personalised spiritual consultations. All spiritual guidance and educational resources are complementary in nature and do <strong>not</strong> constitute professional medical, psychological, psychiatric, legal, or financial advice, diagnosis, or treatment. Always consult a qualified professional for medical or mental health concerns.
      </p>

      <h2 data-num="02">Registration, Accounts &amp; Accuracy</h2>
      <p>
        When registering for any program or booking a consultation, you agree to provide accurate and complete contact information (name, email address, phone number, and country). Access to private consultation records requires both your Booking ID and verified registered email ownership.
      </p>

      <h2 data-num="03">Payments &amp; Fees</h2>
      <p>
        Fees are displayed transparently before checkout in INR (for Indian payments via Razorpay) or USD (for international payments via PayPal). A booking is confirmed only upon verified server-side payment confirmation. Fees contribute toward the trust&rsquo;s charitable, educational, and operational activities.
      </p>

      <h2 data-num="04">Intellectual Property</h2>
      <p>
        All website content, course materials, guided meditations, written consultation reports, logos, artwork, and videos are the proprietary intellectual property of Shiva Science Charitable Trust. You may not record, redistribute, resell, or publicly share paid content or private session materials without prior written permission.
      </p>

      <h2 data-num="05">Code of Conduct</h2>
      <p>
        Participants attending online sessions, workshops, or residential programs at Dhamse Ashram agree to maintain respectful conduct and follow program guidelines. Registration fees are non-refundable if a participant is removed due to a violation of ashram rules or code of conduct.
      </p>

      <h2 data-num="06">Limitation of Liability &amp; Governing Law</h2>
      <p>
        To the fullest extent permitted by applicable law, Shiva Science Charitable Trust shall not be liable for indirect or consequential damages arising from use of the website or programs. These terms are governed by the laws of India, with jurisdiction in Goa.
      </p>

      <div className="pol-callout">
        Related policies: <Link href="/privacy-policy">Privacy Policy</Link> ·{' '}
        <Link href="/consultation-policy">Consultation Policy</Link> ·{' '}
        <Link href="/refund-policy">Refund Policy</Link> ·{' '}
        <Link href="/contact">Contact Us</Link>
      </div>
    </PolicyLayout>
  );
}
