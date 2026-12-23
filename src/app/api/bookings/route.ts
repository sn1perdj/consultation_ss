import { NextResponse, type NextRequest } from 'next/server';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { createBooking, listBookings } from '@/lib/events-store';
import type { BookingStatus } from '@/lib/events-types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const VALID_STATUSES = new Set<BookingStatus>(['pending', 'confirmed', 'cancelled']);

export async function GET(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401 });
  }

  const eventId = request.nextUrl.searchParams.get('eventId') ?? undefined;
  const status = request.nextUrl.searchParams.get('status') ?? undefined;
  const query = request.nextUrl.searchParams.get('q') ?? undefined;

  try {
    const result = await listBookings({ eventId, status, query });
    return NextResponse.json(result);
  } catch (error) {
    console.error('Failed to list bookings:', error);
    return NextResponse.json({ error: 'Unable to load bookings.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  let body: {
    eventId?: string;
    fullName?: string;
    email?: string;
    phone?: string;
    mode?: string;
    seats?: number;
    notes?: string;
    status?: BookingStatus;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const eventId = body.eventId?.trim();
  const fullName = body.fullName?.trim();
  const phone = body.phone?.trim();
  const email = body.email?.trim() ?? '';

  if (!eventId) {
    return NextResponse.json({ error: 'Please select an event.' }, { status: 400 });
  }
  if (!fullName || fullName.length < 2) {
    return NextResponse.json({ error: 'Please enter your full name.' }, { status: 400 });
  }
  if (!phone || phone.replace(/\D/g, '').length < 7) {
    return NextResponse.json({ error: 'Please enter a valid phone or WhatsApp number.' }, { status: 400 });
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
  }

  const isAdmin = await isAdminAuthenticated();
  const status: BookingStatus = isAdmin && body.status && VALID_STATUSES.has(body.status)
    ? body.status
    : 'pending';

  try {
    const result = await createBooking({
      eventId,
      fullName,
      email,
      phone,
      mode: body.mode?.trim() || 'Online',
      seats: Number(body.seats ?? 1),
      notes: body.notes?.trim() || '',
      status,
      allowDraft: isAdmin,
    });

    if (result.error) {
      return NextResponse.json(
        { error: result.error },
        { status: result.statusCode ?? 400 },
      );
    }

    return NextResponse.json(
      {
        booking: result.booking,
        remainingSeats: result.remainingSeats,
        storage: result.storage,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error('Failed to create booking:', error);
    return NextResponse.json({ error: 'Unable to submit booking.' }, { status: 500 });
  }
}
