import { NextResponse, type NextRequest } from 'next/server';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { getConsultationSettings, updateConsultationSettings } from '@/lib/consultation-store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const settings = await getConsultationSettings();
    const countryHeader =
      request.headers.get('x-vercel-ip-country') ||
      request.headers.get('cf-ipcountry') ||
      '';
    const detectedCountry = countryHeader.trim().toUpperCase() || 'IN';
    const suggestedCurrency = detectedCountry === 'IN' ? 'INR' : 'USD';

    return NextResponse.json({
      settings,
      detectedCountry,
      suggestedCurrency,
    });
  } catch (error) {
    console.error('Failed to load consultation settings:', error);
    return NextResponse.json({ error: 'Unable to load consultation settings.' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  try {
    const updated = await updateConsultationSettings({
      feeInr: typeof body.feeInr === 'number' ? body.feeInr : undefined,
      feeUsd: typeof body.feeUsd === 'number' ? body.feeUsd : undefined,
      reservationDurationMinutes:
        typeof body.reservationDurationMinutes === 'number'
          ? body.reservationDurationMinutes
          : undefined,
      maxUploadSizeMb:
        typeof body.maxUploadSizeMb === 'number' ? body.maxUploadSizeMb : undefined,
      maxUploadsPerBooking:
        typeof body.maxUploadsPerBooking === 'number' ? body.maxUploadsPerBooking : undefined,
      categories: Array.isArray(body.categories) ? (body.categories as never) : undefined,
      contact: body.contact && typeof body.contact === 'object' ? (body.contact as never) : undefined,
      policies: body.policies && typeof body.policies === 'object' ? (body.policies as never) : undefined,
      reviews: Array.isArray(body.reviews) ? (body.reviews as never) : undefined,
    });
    return NextResponse.json({ settings: updated });
  } catch (error) {
    console.error('Failed to update consultation settings:', error);
    return NextResponse.json({ error: 'Unable to save consultation settings.' }, { status: 500 });
  }
}
