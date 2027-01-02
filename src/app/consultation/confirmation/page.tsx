import type { Metadata } from 'next';
import { Suspense } from 'react';
import ConfirmationView from '@/components/consultation/confirmation-view';
import '@/styles/confirmation.css';

export const metadata: Metadata = {
  title: 'Consultation Confirmed | Shiva Science',
  description:
    'Your online spiritual consultation booking and payment have been confirmed. View your reference ID, receipt, and next steps.',
};

export default function ConfirmationPage() {
  return (
    <Suspense
      fallback={
        <div className="conf-shell" style={{ alignItems: 'center', justifyContent: 'center', padding: 32 }}>
          <p style={{ color: 'var(--color-text-muted)', fontSize: 15 }}>
            Loading your booking confirmation…
          </p>
        </div>
      }
    >
      <ConfirmationView />
    </Suspense>
  );
}
