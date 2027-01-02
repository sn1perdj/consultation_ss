import { NextResponse, type NextRequest } from 'next/server';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { createEnquiry, listEnquiries } from '@/lib/events-store';
import { ENQUIRY_TOPICS, type EnquiryTopic } from '@/lib/events-types';
import { syncEnquiryToZohoLead } from '@/lib/zoho-crm';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const VALID_TOPICS = new Set<string>(ENQUIRY_TOPICS);

export async function GET(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401 });
  }

  const status = request.nextUrl.searchParams.get('status') ?? undefined;
  const query = request.nextUrl.searchParams.get('q') ?? undefined;

  try {
    const result = await listEnquiries({ status, query });
    return NextResponse.json(result);
  } catch (error) {
    console.error('Failed to list enquiries:', error);
    return NextResponse.json({ error: 'Unable to load enquiries.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  let body: {
    topic?: string;
    fullName?: string;
    email?: string;
    phone?: string;
    message?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const fullName = body.fullName?.trim() ?? '';
  const phone = body.phone?.trim() ?? '';
  const email = body.email?.trim() ?? '';
  const message = body.message?.trim() ?? '';

  if (fullName.length < 2) {
    return NextResponse.json({ error: 'Please enter your name.' }, { status: 400 });
  }
  if (!phone || phone.replace(/\D/g, '').length < 7) {
    return NextResponse.json({ error: 'Please enter a valid mobile number.' }, { status: 400 });
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
  }
  if (message.length < 5) {
    return NextResponse.json({ error: 'Please enter a short message.' }, { status: 400 });
  }

  const topic: EnquiryTopic =
    body.topic && VALID_TOPICS.has(body.topic)
      ? (body.topic as EnquiryTopic)
      : 'General Enquiry';

  try {
    const result = await createEnquiry({ topic, fullName, email, phone, message });
    const zoho = await syncEnquiryToZohoLead(result.enquiry);
    if (!zoho.ok && !zoho.skipped) {
      console.error(`[Zoho CRM] Failed to sync enquiry ${result.enquiry.refCode}: ${zoho.error}`);
    }
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error('Failed to create enquiry:', error);
    return NextResponse.json({ error: 'Unable to save enquiry.' }, { status: 500 });
  }
}
