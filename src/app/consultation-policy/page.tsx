import type { Metadata } from 'next';
import Link from 'next/link';
import PolicyLayout from '@/components/policy-layout';

export const metadata: Metadata = {
  title: 'Consultation Policy | Shiva Science',
  description:
    'Guidelines for Shiva Science online spiritual consultations, scheduling, Google Meet sessions, 48-hour written reports, rescheduling, and unlimited follow-up questions.',
};

export default function ConsultationPolicyPage() {
  return (
    <PolicyLayout
      active="consultation"
      eyebrow="Consultation Guidelines"
      title="Consultation Policy"
      subtitle="Everything you need to know about booking, scheduling, attending your Google Meet session, receiving your written report, and asking follow-up questions."
      updatedAt="Applies to all bookings made at /consultation"
    >
      <h2 data-num="01">Booking &amp; Intake Review</h2>
      <p>
        To book an online consultation, complete the three-step intake form with your personal details, consultation category, concerns, optional questions, and any relevant supporting documents (PDF, JPG, or PNG). Payment is verified server-side, after which a unique Booking ID is issued.
      </p>

      <h2 data-num="02">Scheduling &amp; Private Google Meet</h2>
      <p>
        Appointments are scheduled by the Shiva Science team after reviewing your verified booking. Once scheduled, you will receive your appointment date, time (displayed in your local timezone inside the client portal), and private Google Meet link via your registered email.
      </p>

      <h2 data-num="03">Flexible Session Duration</h2>
      <p>
        Consultations do not have a rigid, predetermined time limit. Session length depends naturally on the depth and nature of the concerns being discussed. Any calendar reservation duration shown on the invite is solely for internal calendar management.
      </p>

      <h2 data-num="04">Personalised Written Report (Within 48 Hours)</h2>
      <p>
        Within 48 hours after completion of your consultation session, your personalised written report—including a summary, guidance, and suggested spiritual practices where appropriate—is published inside your verified client consultation portal.
      </p>

      <h2 data-num="05">Unlimited Follow-up Questions</h2>
      <p>
        After your consultation, you may submit unlimited follow-up questions related to your consultation through the threaded Q&amp;A tab in your private portal. Email notifications are sent whenever a reply is published.
      </p>

      <h2 data-num="06">Rescheduling Requests</h2>
      <p>
        Clients cannot change appointment times directly. If you need to reschedule, submit a request through your consultation portal with your reason and optional preferred date/time. Our team reviews every request and approves or declines it. Your existing appointment remains active until a revised slot is confirmed.
      </p>

      <h2 data-num="07">Privacy of Documents &amp; Health Information</h2>
      <p>
        Uploaded documents are stored privately outside the public web root and are accessible only via authenticated session checks or short-lived signed URLs. Internal admin notes are never visible to clients.
      </p>

      <h2 data-num="08">Spiritual Guidance Disclaimer</h2>
      <p>
        Online spiritual consultations are complementary and do <strong>not</strong> replace qualified medical, psychological, or mental health advice, diagnosis, or treatment.
      </p>

      <div className="pol-callout">
        Ready to book or track an existing session? Visit the{' '}
        <Link href="/consultation">Online Consultation page</Link>, review our{' '}
        <Link href="/refund-policy">Refund Policy</Link>, or reach out via{' '}
        <Link href="/contact">Contact Us</Link>.
      </div>
    </PolicyLayout>
  );
}
