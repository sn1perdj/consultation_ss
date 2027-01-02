import crypto from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { findRegistrationByZoho, setRegistrationZohoLeadId, updateRegistration } from '@/lib/registration-store';
import { mapZohoToStatus } from '@/lib/zoho-crm';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function isAuthorized(request: NextRequest): boolean {
  const configured = process.env.ZOHO_WEBHOOK_SECRET?.trim() ?? '';
  if (!configured) return false;
  const provided =
    request.headers.get('x-zoho-webhook-secret')?.trim() ||
    request.nextUrl.searchParams.get('secret')?.trim() ||
    '';
  if (!provided) return false;
  const a = Buffer.from(configured);
  const b = Buffer.from(provided);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

interface WebhookBody {
  id?: string;
  lead_id?: string;
  leadId?: string;
  Reference_Code?: string;
  refCode?: string;
  Registration_Status?: string;
  status?: string;
}

export async function POST(request: NextRequest) {
  if (!process.env.ZOHO_WEBHOOK_SECRET?.trim()) {
    return NextResponse.json({ error: 'Zoho webhook secret is not configured.' }, { status: 503 });
  }
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized webhook request.' }, { status: 401 });
  }

  let body: WebhookBody = {};
  const contentType = request.headers.get('content-type') || '';
  try {
    if (contentType.includes('application/json')) {
      body = (await request.json()) as WebhookBody;
    } else if (contentType.includes('application/x-www-form-urlencoded') || contentType.includes('multipart/form-data')) {
      const form = await request.formData();
      body = Object.fromEntries([...form.entries()].map(([k, v]) => [k, typeof v === 'string' ? v : ''])) as WebhookBody;
    }
  } catch {
    return NextResponse.json({ error: 'Invalid webhook payload.' }, { status: 400 });
  }

  const sp = request.nextUrl.searchParams;
  const zohoLeadId = (body.id || body.lead_id || body.leadId || sp.get('id') || sp.get('lead_id') || '').trim();
  const refCode = (body.Reference_Code || body.refCode || sp.get('Reference_Code') || sp.get('refCode') || '').trim();
  const zohoStatus = (body.Registration_Status || body.status || sp.get('Registration_Status') || sp.get('status') || '').trim();

  if (!zohoLeadId && !refCode) {
    return NextResponse.json({ error: 'Missing Registration ID or Reference Code.' }, { status: 400 });
  }

  const mappedStatus = mapZohoToStatus(zohoStatus);
  if (!mappedStatus) {
    return NextResponse.json({ ignored: true, reason: `Unmapped Registration_Status: ${zohoStatus || 'empty'}` });
  }

  try {
    const record = await findRegistrationByZoho({ zohoLeadId, refCode });
    if (!record) {
      return NextResponse.json({ matched: false, reason: 'No matching submission found.' }, { status: 404 });
    }
    if (zohoLeadId && !record.zohoLeadId) {
      await setRegistrationZohoLeadId(record.id, zohoLeadId);
    }
    if (record.status === mappedStatus) {
      return NextResponse.json({ updated: false, id: record.id, refCode: record.refCode, status: record.status });
    }
    const updated = await updateRegistration(record.id, mappedStatus, record.adminNotes);
    return NextResponse.json({
      updated: Boolean(updated),
      id: record.id,
      refCode: record.refCode,
      previousStatus: record.status,
      status: mappedStatus,
    });
  } catch (error) {
    console.error('[Zoho Webhook] Sync failed:', error);
    return NextResponse.json({ error: 'Unable to process webhook update.' }, { status: 500 });
  }
}
