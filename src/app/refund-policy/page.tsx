import type { Metadata } from 'next';
import Link from 'next/link';
import PolicyLayout from '@/components/policy-layout';

export const metadata: Metadata = {
  title: 'Refund & Cancellation Policy | Shiva Science Charitable Trust',
  description:
    'Refund, cancellation, and rescheduling policy for Shiva Science digital courses, products, scheduled programs, and online consultations.',
};

export default function RefundPolicyPage() {
  return (
    <PolicyLayout
      active="refund"
      eyebrow="Refunds & Cancellations"
      title="Refund Policy"
      subtitle="Transparent refund, cancellation, and rescheduling guidelines for Shiva Science digital resources, scheduled ashram/online programs, and personal consultations."
      updatedAt="Entity: Shiva Science Charitable Trust · Dhamse Village, Sattari, Goa — 403506"
    >
      <h2 data-num="01">Digital Courses, Products &amp; Online Materials</h2>
      <p>
        All sales for digital courses, recorded workshops, digital products, and educational materials are <strong>final</strong>. Because these purchases grant immediate access to proprietary content and intellectual property, Shiva Science does not offer refunds, exchanges, or cancellations for them.
      </p>

      <h2 data-num="02">Online Consultations</h2>
      <p>
        Online consultation fees are <strong>non-refundable</strong>, subject to applicable law. This covers the team&rsquo;s pre-consultation intake review, scheduling coordination, the private Google Meet session, the personalised written report delivered within 48 hours, and unlimited post-consultation follow-up questions.
      </p>
      <p>
        If you need to move your scheduled appointment time, please submit a rescheduling request through your <Link href="/consultation#track">verified consultation portal</Link>. Our team will review and approve or decline requests based on availability.
      </p>

      <h2 data-num="03">Scheduled Sessions, Events &amp; Ashram Courses</h2>
      <ul>
        <li>
          <strong>Rescheduling:</strong> Requests made at least 72 hours prior to a scheduled program are typically honored with session credits where applicable, subject to team confirmation.
        </li>
        <li>
          <strong>Cancellation Before Commencement:</strong> Where a refund request is approved prior to course or event commencement, nominal administrative/payment-gateway processing charges may be deducted, and refunds are typically processed within 7–10 business days.
        </li>
        <li>
          <strong>Near-Term Cancellations:</strong> Specific programs may apply stricter cutoffs (such as reduced or zero refunds when cancelled close to or within 24 hours of commencement).
        </li>
      </ul>

      <h2 data-num="04">Code of Conduct Violations</h2>
      <p>
        Registration fees are strictly non-refundable if a participant is removed from an online session, workshop, or residential ashram program due to a violation of ashram rules or code of conduct.
      </p>

      <div className="pol-callout">
        <strong>Payment or Refund Questions?</strong> Please email{' '}
        <a href="mailto:connect@shivascience.com">connect@shivascience.com</a> or{' '}
        <a href="mailto:shivasciencetrust@gmail.com">shivasciencetrust@gmail.com</a>, or call{' '}
        <a href="tel:+919359264077">+91 9359264077</a> /{' '}
        <a href="tel:+918830508724">+91 8830508724</a>.
      </div>
    </PolicyLayout>
  );
}
