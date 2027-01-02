import type { Metadata } from 'next';
import FormManagePage from '@/components/admin/form-manage-page';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Manage Form Submission — Shiva Science Admin',
  description: 'Review registrant details, programme selections, photo IDs, status, and internal notes.',
};

export default async function AdminFormDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <FormManagePage recordId={id} />;
}
