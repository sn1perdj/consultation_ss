import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { deleteEnquiry, updateEnquiry } from '@/lib/events-store';
import { ENQUIRY_STATUSES, type EnquiryStatus } from '@/lib/events-types';
import { updateZohoEnquiryLeadStatus } from '@/lib/zoho-crm';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const VALID_STATUSES = new Set<EnquiryStatus>(ENQUIRY_STATUSES);

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401 });
  }

  const { id } = await context.params;
  let body: { status?: EnquiryStatus; adminNotes?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const status = body.status && VALID_STATUSES.has(body.status) ? body.status : undefined;

  try {
    const result = await updateEnquiry(id, { status, adminNotes: body.adminNotes });
    if (!result.enquiry) {
      return NextResponse.json({ error: 'Enquiry not found.' }, { status: 404 });
    }
    if (status) {
      const zoho = await updateZohoEnquiryLeadStatus(result.enquiry);
      if (!zoho.ok && !zoho.skipped) {
        console.error(`[Zoho CRM] Failed to update enquiry lead status for ${result.enquiry.refCode}: ${zoho.error}`);
      }
    }
    return NextResponse.json(result);
  } catch (error) {
    console.error('Failed to update enquiry:', error);
    return NextResponse.json({ error: 'Unable to update enquiry.' }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401 });
  }

  const { id } = await context.params;
  try {
    const result = await deleteEnquiry(id);
    if (!result.deleted) {
      return NextResponse.json({ error: 'Enquiry not found.' }, { status: 404 });
    }
    return NextResponse.json(result);
  } catch (error) {
    console.error('Failed to delete enquiry:', error);
    return NextResponse.json({ error: 'Unable to delete enquiry.' }, { status: 500 });
  }
}
