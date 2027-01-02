import type { Metadata } from 'next';
import Link from 'next/link';
import PolicyLayout from '@/components/policy-layout';

export const metadata: Metadata = {
  title: 'Privacy Policy | Shiva Science Charitable Trust',
  description:
    'How Shiva Science Charitable Trust collects, uses, stores, and protects personal information across meditation programs, workshops, and online consultations.',
};

export default function PrivacyPolicyPage() {
  return (
    <PolicyLayout
      active="privacy"
      eyebrow="Legal & Privacy"
      title="Privacy Policy"
      subtitle="How Shiva Science Charitable Trust collects, uses, and safeguards your personal information across our website, meditation programs, and online consultations."
      updatedAt="Entity: Shiva Science Charitable Trust · Dhamse Village, Sattari, Goa — 403506"
    >
      <p>
        Shiva Science Charitable Trust (&ldquo;Shiva Science&rdquo;, &ldquo;we&rdquo;, &ldquo;our&rdquo;, or &ldquo;us&rdquo;) respects your privacy and is committed to protecting the personal information you share when visiting shivascience.com, registering for meditation programs or workshops, or booking an online consultation.
      </p>

      <h2 data-num="01">Information We Collect</h2>
      <ul>
        <li>
          <strong>Personal Information:</strong> Your name, email address, phone/WhatsApp number, country, preferred language, and billing details provided when registering for programs, workshops, newsletters, or online consultations.
        </li>
        <li>
          <strong>Usage Data:</strong> Basic device type, browser information, IP address, and interaction details collected to maintain site reliability and improve user experience.
        </li>
        <li>
          <strong>Voluntarily Shared Sensitive Information:</strong> Health-related or personal background details are generally not collected unless you voluntarily share them during specific sessions or consultation intakes to receive personalised spiritual guidance.
        </li>
      </ul>

      <h2 data-num="02">How We Use Your Information</h2>
      <ul>
        <li>To provide access to meditation programs, online consultations, written consultation reports, and spiritual resources.</li>
        <li>To schedule appointments, send Google Meet links, event updates, reminders, and follow-up notifications.</li>
        <li>To improve our website, services, and community experience.</li>
        <li>To maintain platform safety, verify ownership of consultation bookings, and uphold community integrity.</li>
      </ul>

      <h2 data-num="03">Data Sharing &amp; Confidentiality</h2>
      <p>
        We do <strong>not</strong> sell, rent, or trade your personal information. Information is only shared with trusted service providers (such as payment gateways, transactional email platforms, calendar/meeting providers, and technical infrastructure) bound by strict confidentiality obligations to deliver the services you request.
      </p>

      <h2 data-num="04">Cookies &amp; Tracking</h2>
      <p>
        We may use essential cookies and basic analytics to maintain authenticated portal sessions, remember preferences (such as selected currency), analyze general trends, and optimize content delivery. You may disable non-essential cookies through your browser settings.
      </p>

      <h2 data-num="05">Data Security &amp; Private Uploads</h2>
      <p>
        We use industry-standard encryption, authenticated sessions, private file storage, and short-lived signed links for uploaded consultation documents. While we take strong precautions to protect user data, no method of online transmission or storage can be guaranteed 100% secure.
      </p>

      <h2 data-num="06">Your Rights</h2>
      <p>
        You may request access to, correction of, or deletion of your personal data at any time (subject to legal and accounting retention obligations). You can also opt out of promotional communications via unsubscribe links in our emails.
      </p>

      <div className="pol-callout">
        <strong>Privacy Requests:</strong> Contact Shiva Science Charitable Trust at{' '}
        <a href="mailto:connect@shivascience.com">connect@shivascience.com</a> or{' '}
        <a href="mailto:shivasciencetrust@gmail.com">shivasciencetrust@gmail.com</a>, or call{' '}
        <a href="tel:+919359264077">+91 9359264077</a>. View full{' '}
        <Link href="/contact">Contact details</Link>.
      </div>
    </PolicyLayout>
  );
}
