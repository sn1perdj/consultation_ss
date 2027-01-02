import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { listAllRegistrationsForSync, setRegistrationZohoLeadId, updateRegistration } from '@/lib/registration-store';
import { fetchZohoLeadsForSync, isZohoCrmConfigured, mapZohoToStatus } from '@/lib/zoho-crm';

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
    const [zohoLeads, localRecords] = await Promise.all([
      fetchZohoLeadsForSync(),
      listAllRegistrationsForSync(),
    ]);

    const byLeadId = new Map(localRecords.filter(r => r.zohoLeadId).map(r => [r.zohoLeadId!, r]));
    const byRefCode = new Map(localRecords.map(r => [r.refCode, r]));

    let updatedCount = 0;
    let linkedCount = 0;

    for (const lead of zohoLeads) {
      const record = byLeadId.get(lead.id) || (lead.refCode ? byRefCode.get(lead.refCode) : undefined);
      if (!record) continue;

      if (!record.zohoLeadId) {
        await setRegistrationZohoLeadId(record.id, lead.id);
        record.zohoLeadId = lead.id;
        linkedCount += 1;
      }

      const mappedStatus = mapZohoToStatus(lead.leadStatus);
      if (mappedStatus && mappedStatus !== record.status) {
        await updateRegistration(record.id, mappedStatus, record.adminNotes);
        updatedCount += 1;
      }
    }

    return NextResponse.json(
      { ok: true, checked: zohoLeads.length, linked: linkedCount, updated: updatedCount },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch (error) {
    console.error('[Zoho Pull Sync] Failed:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Unable to sync from Zoho CRM.' },
      { status: 502 },
    );
  }
}
