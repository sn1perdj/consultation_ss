import { NextResponse, type NextRequest } from 'next/server';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { listAllBookings, listEmailOutbox } from '@/lib/consultation-store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401 });
  }

  const statusFilter = request.nextUrl.searchParams.get('status') || 'all';
  const q = (request.nextUrl.searchParams.get('q') || '').trim().toLowerCase();

  const bookings = await listAllBookings();
  const threads = bookings.flatMap(b =>
    b.followUps.map(thread => ({
      bookingRecordId: b.id,
      bookingId: b.bookingId || 'PENDING',
      clientName: b.fullName,
      clientEmail: b.email,
      category: b.category,
      thread,
    })),
  );

  const filtered = threads
    .filter(item => {
      if (statusFilter !== 'all' && item.thread.status !== statusFilter) return false;
      if (q) {
        const hay = `${item.bookingId} ${item.clientName} ${item.thread.subject}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => b.thread.updatedAt.localeCompare(a.thread.updatedAt));

  const outbox = await listEmailOutbox();

  return NextResponse.json({ threads: filtered, outbox: outbox.slice(0, 40) });
}
