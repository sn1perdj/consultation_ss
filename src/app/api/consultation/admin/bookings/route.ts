import { NextResponse, type NextRequest } from 'next/server';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { listAllBookings, listEmailOutbox } from '@/lib/consultation-store';
import { deriveWorkflowStage, getDeadlineState } from '@/lib/consultation-types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function csvEscape(value: string | number | null | undefined): string {
  const s = String(value ?? '');
  if (/[",\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export async function GET(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401 });
  }

  const sp = request.nextUrl.searchParams;
  const q = (sp.get('q') || '').trim().toLowerCase();
  const paymentFilter = sp.get('paymentStatus') || 'all';
  const appointmentFilter = sp.get('appointmentStatus') || 'all';
  const reportFilter = sp.get('reportStatus') || 'all';
  const categoryFilter = sp.get('category') || 'all';
  const format = sp.get('format') || 'json';

  const all = await listAllBookings();
  const now = Date.now();
  const todayStr = new Date().toISOString().slice(0, 10);

  const stats = {
    totalBookings: all.length,
    paidConsultations: all.filter(b => b.paymentStatus === 'confirmed').length,
    awaitingScheduling: all.filter(
      b => b.paymentStatus === 'confirmed' && b.appointmentStatus === 'awaiting_scheduling',
    ).length,
    todaysAppointments: all.filter(
      b => b.appointmentStatus === 'scheduled' && b.scheduledStartUtc?.slice(0, 10) === todayStr,
    ).length,
    upcomingConsultations: all.filter(
      b =>
        b.appointmentStatus === 'scheduled' &&
        b.scheduledStartUtc &&
        new Date(b.scheduledStartUtc).getTime() >= now,
    ).length,
    completedConsultations: all.filter(b => b.appointmentStatus === 'completed').length,
    reportsPending: all.filter(
      b => b.appointmentStatus === 'completed' && b.reportStatus !== 'published',
    ).length,
    reportsApproachingDeadline: all.filter(b => getDeadlineState(b, now) === 'approaching').length,
    overdueReports: all.filter(b => getDeadlineState(b, now) === 'overdue').length,
    unansweredFollowUps: all.reduce(
      (sum, b) => sum + b.followUps.filter(t => t.status === 'unanswered').length,
      0,
    ),
    pendingReschedules: all.reduce(
      (sum, b) => sum + b.rescheduleRequests.filter(r => r.status === 'pending').length,
      0,
    ),
    revenueInr: all
      .filter(b => b.paymentStatus === 'confirmed' && b.currency === 'INR')
      .reduce((sum, b) => sum + b.amount, 0),
    revenueUsd: all
      .filter(b => b.paymentStatus === 'confirmed' && b.currency === 'USD')
      .reduce((sum, b) => sum + b.amount, 0),
  };

  let filtered = all.filter(b => {
    if (paymentFilter !== 'all' && b.paymentStatus !== paymentFilter) return false;
    if (appointmentFilter !== 'all' && b.appointmentStatus !== appointmentFilter) return false;
    if (reportFilter !== 'all' && b.reportStatus !== reportFilter) return false;
    if (categoryFilter !== 'all' && b.category !== categoryFilter) return false;
    if (q) {
      const hay = [
        b.bookingId || '',
        b.fullName,
        b.email,
        b.country,
        b.category,
        b.phone,
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  filtered = filtered.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  if (format === 'csv') {
    const header = [
      'Booking ID',
      'Client Name',
      'Email',
      'Phone',
      'Country',
      'Category',
      'Booking Date',
      'Amount',
      'Currency',
      'Payment Status',
      'Appointment Status',
      'Scheduled Start (UTC)',
      'Report Status',
      'Workflow Stage',
    ];
    const rows = filtered.map(b => [
      csvEscape(b.bookingId || 'PENDING'),
      csvEscape(b.fullName),
      csvEscape(b.email),
      csvEscape(`${b.countryCode} ${b.phone}`),
      csvEscape(b.country),
      csvEscape(b.category),
      csvEscape(b.paidAt || b.createdAt),
      csvEscape(b.amount),
      csvEscape(b.currency),
      csvEscape(b.paymentStatus),
      csvEscape(b.appointmentStatus),
      csvEscape(b.scheduledStartUtc || ''),
      csvEscape(b.reportStatus),
      csvEscape(deriveWorkflowStage(b)),
    ]);
    const csv = [header.join(','), ...rows.map(r => r.join(','))].join('\n');
    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="shiva-science-consultations-${todayStr}.csv"`,
      },
    });
  }

  const outbox = await listEmailOutbox();

  return NextResponse.json({
    stats,
    bookings: filtered.map(b => ({
      ...b,
      workflowStage: deriveWorkflowStage(b),
      deadlineState: getDeadlineState(b, now),
    })),
    outboxCount: outbox.length,
  });
}
