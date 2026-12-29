import type { Metadata } from 'next';
import { headers } from 'next/headers';
import ConsultationPage from '@/components/consultation/consultation-page';
import { getConsultationSettings } from '@/lib/consultation-store';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Online Spiritual Consultation | Shiva Science',
  description:
    'Book a private online spiritual consultation with Shiva Science. Includes personalised assessment, flexible Google Meet session, written report within 48 hours and unlimited follow-up questions.',
  openGraph: {
    title: 'Find Clarity. Receive Guidance. | Shiva Science Online Consultation',
    description:
      'Private online spiritual consultation with personalised guidance, written report within 48 hours and unlimited follow-up support.',
    type: 'website',
  },
};

export default async function ConsultationRoute() {
  const settings = await getConsultationSettings();
  const h = await headers();
  const country = (h.get('x-vercel-ip-country') || h.get('cf-ipcountry') || 'IN').toUpperCase();
  const suggestedCurrency = country === 'IN' ? 'INR' : 'USD';

  return (
    <ConsultationPage
      initialSettings={settings}
      suggestedCurrency={suggestedCurrency}
      detectedCountry={country}
    />
  );
}
