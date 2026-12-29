import { NextResponse } from 'next/server';
import {
  getAuthenticatedClientSession,
  signDocumentDownloadUrl,
} from '@/lib/client-auth';
import {
  getBookingById,
  toPublicClientBooking,
} from '@/lib/consultation-store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await getAuthenticatedClientSession();
  if (!session) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }

  const booking = await getBookingById(session.bookingRecordId);
  if (!booking || booking.paymentStatus !== 'confirmed') {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }

  const publicBooking = toPublicClientBooking(booking);

  const signedUrls: Record<string, string> = {};
  for (const doc of publicBooking.documents) {
    signedUrls[doc.id] = signDocumentDownloadUrl(doc.id).url;
  }
  if (publicBooking.report) {
    for (const doc of publicBooking.report.attachments) {
      signedUrls[doc.id] = signDocumentDownloadUrl(doc.id).url;
    }
  }

  return NextResponse.json({
    authenticated: true,
    booking: publicBooking,
    signedUrls,
  });
}
