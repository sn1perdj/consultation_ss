import type { Metadata } from 'next';
import ConsultationManagePage from '@/components/admin/consultation-manage-page';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Manage Consultation — Shiva Science Admin',
  description: 'Review client details, schedule Google Meet, publish report, and manage internal notes.',
};

export default async function AdminConsultationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ConsultationManagePage recordId={id} />;
}
