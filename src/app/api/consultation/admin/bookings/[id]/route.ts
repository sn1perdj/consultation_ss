import { NextResponse } from 'next/server';
import { getAdminUsername, isAdminAuthenticated } from '@/lib/admin-auth';
import { dispatchConsultationEmail } from '@/lib/consultation-email';
import {
  appendInternalNote,
  getBookingById,
  recordAdminActivity,
  recordOutboxEmail,
  updateBookingAsAdmin,
} from '@/lib/consultation-store';
import { createGoogleMeetEvent } from '@/lib/google-calendar';
import {
  deriveWorkflowStage,
  formatUtcForZone,
  getDeadlineState,
} from '@/lib/consultation-types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401 });
  }
  const { id } = await context.params;
  const booking = await getBookingById(id);
  if (!booking) {
    return NextResponse.json({ error: 'Booking not found.' }, { status: 404 });
  }
  return NextResponse.json({
    booking: {
      ...booking,
      workflowStage: deriveWorkflowStage(booking),
      deadlineState: getDeadlineState(booking),
    },
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401 });
  }
  const { id } = await context.params;
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const action = String(body.action || '');
  const existing = await getBookingById(id);
  if (!existing) {
    return NextResponse.json({ error: 'Booking not found.' }, { status: 404 });
  }

  const adminName = getAdminUsername();
  const origin = request.headers.get('origin') || '';

  if (action === 'schedule' || action === 'reschedule') {
    const startIstRaw = String(body.startDateTimeIst || '').trim();
    const durationMinutes = Math.max(15, Number(body.reservationDurationMinutes || existing.reservationDurationMinutes || 60));
    const instructions = String(body.instructions || '').trim();
    const manualMeetLink = String(body.manualMeetLink || '').trim();

    if (!startIstRaw) {
      return NextResponse.json({ error: 'Please select an appointment date and time (IST).' }, { status: 400 });
    }

    // Interpret YYYY-MM-DDTHH:mm as IST (+05:30) and store UTC
    const parsedIst = new Date(`${startIstRaw}:00+05:30`);
    if (Number.isNaN(parsedIst.getTime())) {
      return NextResponse.json({ error: 'Invalid date or time format.' }, { status: 400 });
    }
    const startUtcIso = parsedIst.toISOString();
    const endUtcIso = new Date(parsedIst.getTime() + durationMinutes * 60_000).toISOString();

    let meetResult = {
      calendarEventId: existing.googleCalendarEventId || '',
      meetLink: manualMeetLink || existing.googleMeetLink || '',
      mode: 'manual_required' as 'live' | 'manual_required',
      message: '',
    };

    try {
      const gcal = await createGoogleMeetEvent({
        summary: `Shiva Science Consultation — ${existing.fullName} (${existing.bookingId || existing.id})`,
        description: `Private online consultation (${existing.category}).\nBooking ID: ${existing.bookingId || 'N/A'}\nReservation duration is for calendar management only.`,
        startUtcIso,
        endUtcIso,
        attendeeEmail: existing.email,
        existingEventId: action === 'reschedule' ? existing.googleCalendarEventId : null,
      });
      meetResult = {
        calendarEventId: gcal.calendarEventId,
        meetLink: gcal.meetLink || manualMeetLink || existing.googleMeetLink || '',
        mode: gcal.mode,
        message: gcal.message || '',
      };
    } catch (error) {
      return NextResponse.json(
        { error: error instanceof Error ? error.message : 'Google Calendar scheduling failed.' },
        { status: 502 },
      );
    }

    const updated = await updateBookingAsAdmin(id, booking => {
      booking.appointmentStatus = 'scheduled';
      booking.scheduledStartUtc = startUtcIso;
      booking.scheduledEndUtc = endUtcIso;
      booking.reservationDurationMinutes = durationMinutes;
      booking.googleCalendarEventId = meetResult.calendarEventId;
      booking.googleMeetLink = meetResult.meetLink || null;
      booking.appointmentInstructions = instructions;
      recordAdminActivity(
        booking,
        action === 'reschedule' ? 'Appointment Rescheduled' : 'Appointment Scheduled',
        `Scheduled for ${formatUtcForZone(startUtcIso, 'Asia/Kolkata')} IST.`,
      );
    });

    if (updated) {
      const mail = await dispatchConsultationEmail({
        to: updated.email,
        subject:
          action === 'reschedule'
            ? `Appointment Rescheduled (${updated.bookingId})`
            : `Appointment Scheduled (${updated.bookingId})`,
        template: action === 'reschedule' ? 'appointment_rescheduled' : 'appointment_scheduled',
        bookingId: updated.bookingId,
        heading:
          action === 'reschedule' ? 'Appointment Rescheduled' : 'Your Consultation Is Scheduled',
        bodyLines: [
          `Namaste ${updated.fullName},`,
          `Your consultation (${updated.bookingId}) is scheduled for ${formatUtcForZone(startUtcIso, 'Asia/Kolkata')} IST.`,
          updated.googleMeetLink
            ? 'Your private Google Meet link is available inside your consultation portal.'
            : 'Please check your consultation portal for updated joining details.',
        ],
        ctaLabel: 'Open Consultation Portal',
        ctaUrl: origin ? `${origin}/consultation#track` : undefined,
      });
      await recordOutboxEmail(mail);
    }

    return NextResponse.json({
      booking: updated ? { ...updated, workflowStage: deriveWorkflowStage(updated), deadlineState: getDeadlineState(updated) } : null,
      googleCalendarMode: meetResult.mode,
      googleCalendarMessage: meetResult.message,
    });
  }

  if (action === 'mark_completed') {
    const updated = await updateBookingAsAdmin(id, booking => {
      const nowMs = Date.now();
      booking.appointmentStatus = 'completed';
      booking.completedAt = new Date(nowMs).toISOString();
      booking.reportDeadlineUtc = new Date(nowMs + 48 * 60 * 60 * 1000).toISOString();
      if (booking.reportStatus === 'not_started') {
        booking.reportStatus = 'draft';
      }
      recordAdminActivity(
        booking,
        'Consultation Completed',
        '48-hour personalised consultation report deadline started.',
      );
    });
    return NextResponse.json({
      booking: updated ? { ...updated, workflowStage: deriveWorkflowStage(updated), deadlineState: getDeadlineState(updated) } : null,
    });
  }

  if (action === 'save_report' || action === 'publish_report') {
    const publish = action === 'publish_report';
    const title = String(body.title || 'Personalised Consultation Report').trim();
    const summary = String(body.summary || '').trim();
    const guidance = String(body.guidance || '').trim();
    const practices = String(body.practices || '').trim();
    const additionalInstructions = String(body.additionalInstructions || '').trim();
    const attachmentIds = Array.isArray(body.attachmentIds) ? (body.attachmentIds as string[]) : [];

    const updated = await updateBookingAsAdmin(id, (booking, store) => {
      const existingAttachments = booking.report?.attachments || [];
      const newDocs = store.documents.filter(
        d => attachmentIds.includes(d.id) && !existingAttachments.some(e => e.id === d.id),
      );
      for (const doc of newDocs) {
        doc.bookingRecordId = booking.id;
      }

      const now = new Date().toISOString();
      booking.report = {
        title,
        publishedAt: publish ? now : booking.report?.publishedAt || null,
        summary,
        guidance,
        practices,
        additionalInstructions,
        attachments: [...existingAttachments, ...newDocs],
        updatedAt: now,
      };
      booking.reportStatus = publish ? 'published' : 'draft';
      recordAdminActivity(
        booking,
        publish ? 'Report Published' : 'Report Draft Saved',
        title,
      );
    });

    if (publish && updated) {
      const mail = await dispatchConsultationEmail({
        to: updated.email,
        subject: `Your Consultation Report Is Ready (${updated.bookingId})`,
        template: 'report_published',
        bookingId: updated.bookingId,
        heading: 'Your Consultation Report Is Published',
        bodyLines: [
          `Namaste ${updated.fullName},`,
          `Your personalised report for consultation ${updated.bookingId} is now available inside your private portal.`,
          'You may also continue submitting unlimited follow-up questions anytime.',
        ],
        ctaLabel: 'View Report',
        ctaUrl: origin ? `${origin}/consultation#track` : undefined,
      });
      await recordOutboxEmail(mail);
    }

    return NextResponse.json({
      booking: updated ? { ...updated, workflowStage: deriveWorkflowStage(updated), deadlineState: getDeadlineState(updated) } : null,
    });
  }

  if (action === 'add_internal_note') {
    const noteBody = String(body.body || '').trim();
    if (!noteBody) {
      return NextResponse.json({ error: 'Note text cannot be empty.' }, { status: 400 });
    }
    const updated = await updateBookingAsAdmin(id, booking => {
      appendInternalNote(booking, adminName, noteBody);
    });
    return NextResponse.json({
      booking: updated ? { ...updated, workflowStage: deriveWorkflowStage(updated), deadlineState: getDeadlineState(updated) } : null,
    });
  }

  if (action === 'resolve_reschedule') {
    const requestId = String(body.requestId || '');
    const decision = body.decision === 'approved' ? 'approved' : 'declined';
    const adminNote = String(body.adminNote || '').trim();
    const revisedIstRaw = String(body.revisedStartDateTimeIst || '').trim();
    let revisedStartUtc: string | null = null;
    let revisedEndUtc: string | null = null;

    if (decision === 'approved' && revisedIstRaw) {
      const parsed = new Date(`${revisedIstRaw}:00+05:30`);
      if (Number.isNaN(parsed.getTime())) {
        return NextResponse.json({ error: 'Invalid revised date/time.' }, { status: 400 });
      }
      revisedStartUtc = parsed.toISOString();
      revisedEndUtc = new Date(
        parsed.getTime() + existing.reservationDurationMinutes * 60_000,
      ).toISOString();
    }

    const updated = await updateBookingAsAdmin(id, booking => {
      const req = booking.rescheduleRequests.find(r => r.id === requestId);
      if (!req) return;
      req.status = decision;
      req.adminNote = adminNote;
      req.updatedAt = new Date().toISOString();
      if (decision === 'approved' && revisedStartUtc && revisedEndUtc) {
        req.revisedStartUtc = revisedStartUtc;
        booking.scheduledStartUtc = revisedStartUtc;
        booking.scheduledEndUtc = revisedEndUtc;
        booking.appointmentStatus = 'scheduled';
      }
      recordAdminActivity(
        booking,
        decision === 'approved' ? 'Reschedule Approved' : 'Reschedule Declined',
        adminNote || req.reason,
      );
    });

    if (updated) {
      const mail = await dispatchConsultationEmail({
        to: updated.email,
        subject:
          decision === 'approved'
            ? `Rescheduling Request Approved (${updated.bookingId})`
            : `Rescheduling Request Update (${updated.bookingId})`,
        template: decision === 'approved' ? 'reschedule_approved' : 'reschedule_declined',
        bookingId: updated.bookingId,
        heading:
          decision === 'approved' ? 'Rescheduling Approved' : 'Rescheduling Request Declined',
        bodyLines: [
          `Namaste ${updated.fullName},`,
          decision === 'approved' && revisedStartUtc
            ? `Your consultation (${updated.bookingId}) has been rescheduled to ${formatUtcForZone(revisedStartUtc, 'Asia/Kolkata')} IST.`
            : `We could not approve your rescheduling request for ${updated.bookingId}. Your existing appointment remains active.`,
          ...(adminNote ? [`Note from our team: ${adminNote}`] : []),
        ],
        ctaLabel: 'Open Consultation Portal',
        ctaUrl: origin ? `${origin}/consultation#track` : undefined,
      });
      await recordOutboxEmail(mail);
    }

    return NextResponse.json({
      booking: updated ? { ...updated, workflowStage: deriveWorkflowStage(updated), deadlineState: getDeadlineState(updated) } : null,
    });
  }

  return NextResponse.json({ error: 'Unknown admin action.' }, { status: 400 });
}
