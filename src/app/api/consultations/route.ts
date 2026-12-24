import { NextResponse, type NextRequest } from 'next/server';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { createConsultation, listConsultations } from '@/lib/events-store';
import {
  CONSULTATION_TYPES,
  type ConsultationStatus,
  type ConsultationType,
} from '@/lib/events-types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const VALID_TYPES = new Set<string>(CONSULTATION_TYPES);
const VALID_STATUSES = new Set<ConsultationStatus>(['pending', 'scheduled', 'completed', 'cancelled']);

export async function GET(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401 });
  }

  const status = request.nextUrl.searchParams.get('status') ?? undefined;
  const type = request.nextUrl.searchParams.get('type') ?? undefined;
  const query = request.nextUrl.searchParams.get('q') ?? undefined;

  try {
    const result = await listConsultations({ status, type, query });
    return NextResponse.json(result);
  } catch (error) {
    console.error('Failed to list consultations:', error);
    return NextResponse.json({ error: 'Unable to load consultations.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  let body: {
    consultationType?: string;
    fullName?: string;
    email?: string;
    phone?: string;
    preferredDate?: string;
    preferredSlot?: string;
    mode?: string;
    concern?: string;
    adminNotes?: string;
    status?: ConsultationStatus;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const fullName = body.fullName?.trim() ?? '';
  const phone = body.phone?.trim() ?? '';
  const email = body.email?.trim() ?? '';

  if (fullName.length < 2) {
    return NextResponse.json({ error: 'Please enter the client full name.' }, { status: 400 });
  }
  if (!phone || phone.replace(/\D/g, '').length < 7) {
    return NextResponse.json({ error: 'Please enter a valid phone or WhatsApp number.' }, { status: 400 });
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
  }

  const isAdmin = await isAdminAuthenticated();
  const consultationType: ConsultationType =
    body.consultationType && VALID_TYPES.has(body.consultationType)
      ? (body.consultationType as ConsultationType)
      : 'Divine Session';
  const status: ConsultationStatus =
    isAdmin && body.status && VALID_STATUSES.has(body.status) ? body.status : 'pending';

  try {
    const result = await createConsultation({
      consultationType,
      fullName,
      email,
      phone,
      preferredDate: body.preferredDate?.trim() ?? '',
      preferredSlot: body.preferredSlot?.trim() || 'Flexible',
      mode: body.mode?.trim() || 'Online',
      concern: body.concern?.trim() ?? '',
      adminNotes: isAdmin ? (body.adminNotes?.trim() ?? '') : '',
      status,
    });
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error('Failed to create consultation:', error);
    return NextResponse.json({ error: 'Unable to save consultation booking.' }, { status: 500 });
  }
}
