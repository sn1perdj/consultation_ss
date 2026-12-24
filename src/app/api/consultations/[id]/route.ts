import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { deleteConsultation, updateConsultation } from '@/lib/events-store';
import {
  CONSULTATION_TYPES,
  type ConsultationStatus,
  type ConsultationType,
} from '@/lib/events-types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const VALID_TYPES = new Set<string>(CONSULTATION_TYPES);
const VALID_STATUSES = new Set<ConsultationStatus>(['pending', 'scheduled', 'completed', 'cancelled']);

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401 });
  }

  const { id } = await context.params;
  let body: {
    status?: ConsultationStatus;
    consultationType?: ConsultationType;
    fullName?: string;
    email?: string;
    phone?: string;
    preferredDate?: string;
    preferredSlot?: string;
    mode?: string;
    concern?: string;
    adminNotes?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  if (body.status !== undefined && !VALID_STATUSES.has(body.status)) {
    return NextResponse.json({ error: 'Invalid consultation status.' }, { status: 400 });
  }
  if (body.consultationType !== undefined && !VALID_TYPES.has(body.consultationType)) {
    return NextResponse.json({ error: 'Invalid consultation type.' }, { status: 400 });
  }
  if (body.fullName !== undefined && body.fullName.trim().length < 2) {
    return NextResponse.json({ error: 'Please enter the client full name.' }, { status: 400 });
  }
  if (body.phone !== undefined && body.phone.replace(/\D/g, '').length < 7) {
    return NextResponse.json({ error: 'Please enter a valid phone or WhatsApp number.' }, { status: 400 });
  }
  if (body.email !== undefined && body.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim())) {
    return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
  }

  try {
    const result = await updateConsultation(id, body);
    if (!result.consultation) {
      return NextResponse.json({ error: 'Consultation not found.' }, { status: 404 });
    }
    return NextResponse.json(result);
  } catch (error) {
    console.error('Failed to update consultation:', error);
    return NextResponse.json({ error: 'Unable to update consultation.' }, { status: 500 });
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
    const result = await deleteConsultation(id);
    if (!result.deleted) {
      return NextResponse.json({ error: 'Consultation not found.' }, { status: 404 });
    }
    return NextResponse.json(result);
  } catch (error) {
    console.error('Failed to delete consultation:', error);
    return NextResponse.json({ error: 'Unable to delete consultation.' }, { status: 500 });
  }
}
