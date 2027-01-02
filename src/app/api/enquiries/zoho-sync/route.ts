import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { listEnquiries, updateEnquiry } from '@/lib/events-store';
import {
  fetchZohoEnquiryLeadsForSync,
  isZohoCrmConfigured,
  mapZohoToEnquiryStatus,
} from '@/lib/zoho-crm';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401 });
  }
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }
  if (!isZohoCrmConfigured()) {
    return NextResponse.json({ error: 'Zoho CRM credentials are not configured.' }, { status: 503 });
  }

  try {
    const [zohoLeads, { enquiries }] = await Promise.all([
      fetchZohoEnquiryLeadsForSync(),
      listEnquiries(),
    ]);

    const byRefCode = new Map(enquiries.map(e => [e.refCode, e]));
    let updatedCount = 0;

    for (const lead of zohoLeads) {
      if (!lead.refCode) continue;
      const enquiry = byRefCode.get(lead.refCode);
      if (!enquiry) continue;

      const mappedStatus = mapZohoToEnquiryStatus(lead.leadStatus);
      if (mappedStatus && mappedStatus !== enquiry.status) {
        await updateEnquiry(enquiry.id, { status: mappedStatus });
        updatedCount += 1;
      }
    }

    return NextResponse.json(
      { ok: true, checked: zohoLeads.length, updated: updatedCount },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch (error) {
    console.error('[Zoho Enquiry Pull Sync] Failed:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Unable to sync enquiries from Zoho CRM.' },
      { status: 502 },
    );
  }
}
