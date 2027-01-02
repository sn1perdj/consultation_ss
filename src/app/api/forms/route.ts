import { createHash, randomUUID } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { NextResponse, type NextRequest } from 'next/server';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { hasInPersonProgramme, normalizeRegistration, parseRegistration, productSessions, registrationSelections, selectedProducts, REGISTRATION_STATUSES, registrationTotals, validateRegistration, type RegistrationDocument, type RegistrationRecord } from '@/lib/registration';
import { getRegistration, listRegistrations, saveRegistration, setRegistrationZohoLeadId, validRegistrationId } from '@/lib/registration-store';
import { addRegistrationNoteToZoho, syncRegistrationToZohoLead, uploadRegistrationDocumentsToZoho } from '@/lib/zoho-crm';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const privateHeaders = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' };

export async function GET(request: NextRequest) {
  if (!(await isAdminAuthenticated())) return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401, headers: privateHeaders });
  const query = (request.nextUrl.searchParams.get('q') || '').trim().slice(0, 200);
  const status = request.nextUrl.searchParams.get('status') || 'all';
  const programme = (request.nextUrl.searchParams.get('programme') || '').trim().slice(0, 120);
  const level = (request.nextUrl.searchParams.get('level') || '').trim().slice(0, 60);
  const rawDateStart = (request.nextUrl.searchParams.get('dateStart') || '').trim();
  const rawDateEnd = (request.nextUrl.searchParams.get('dateEnd') || '').trim();
  const datePattern = /^\d{4}-\d{2}-\d{2}$/;
  const dateStart = datePattern.test(rawDateStart) ? rawDateStart : '';
  const dateEnd = dateStart && datePattern.test(rawDateEnd) ? rawDateEnd : '';
  const page = Math.min(100000, Math.max(1, Number(request.nextUrl.searchParams.get('page')) || 1));
  if (status !== 'all' && !REGISTRATION_STATUSES.some(s => s === status)) return NextResponse.json({ error: 'Invalid status.' }, { status: 400 });
  if (rawDateStart && !dateStart) return NextResponse.json({ error: 'Invalid start date filter.' }, { status: 400 });
  if (rawDateEnd && !dateEnd) return NextResponse.json({ error: 'Invalid end date filter.' }, { status: 400 });
  try { return NextResponse.json(await listRegistrations(query, status, Math.floor(page), { programme, level, dateStart, dateEnd }), { headers: privateHeaders }); }
  catch { return NextResponse.json({ error: 'Unable to load submissions. Check the registration database and migrations.' }, { status: 503, headers: privateHeaders }); }
}

async function boundedFormData(request: Request) {
  const max = 4 * 1024 * 1024 + 100 * 1024;
  if (Number(request.headers.get('content-length')) > max) throw new Error('Files and form details exceed the upload limit.');
  const reader = request.body?.getReader();
  if (!reader) throw new Error('No form details received.');
  const chunks: Uint8Array[] = []; let size = 0;
  try {
    while (true) { const { done, value } = await reader.read(); if (done) break; size += value.byteLength; if (size > max) { await reader.cancel(); throw new Error('Files and form details exceed the upload limit.'); } chunks.push(value); }
  } finally { reader.releaseLock(); }
  return new Response(Buffer.concat(chunks), { headers: { 'Content-Type': request.headers.get('content-type') || '' } }).formData();
}

export async function POST(request: Request) {
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  let form: FormData;
  let input: ReturnType<typeof parseRegistration>;
  try {
    form = await boundedFormData(request);
    const payload = form.get('payload');
    if (typeof payload !== 'string' || payload.length > 30000) throw new Error('Invalid registration details.');
    input = parseRegistration(JSON.parse(payload));
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : 'Invalid form details.' }, { status: 400 }); }
  const errors = validateRegistration(input);
  if (Object.keys(errors).length) return NextResponse.json({ error: 'Please correct the highlighted details.', errors }, { status: 400 });
  input = normalizeRegistration(input);
  const products = selectedProducts(input).map(product => {
    const selection = registrationSelections(input).find(s => s.productId === product.id)!;
    const session = productSessions(product).find(s => s.id === selection.sessionId)!;
    return { ...product, session: session.label, startDate: session.startDate, endDate: session.endDate };
  });
  const product = products[0];
  const documents: RegistrationDocument[] = [], files = new Map<string, Buffer>();
  const requiredKeys = hasInPersonProgramme(input) ? ['mainId', ...input.dependents.flatMap((d, i) => d.attendeeType === 'adult' ? [`dependentId${i}`] : [])] : [];
  for (const key of requiredKeys) {
    const file = form.get(key);
    if (!(file instanceof File) || file.size < 1) { errors[key] = 'Upload an official photo ID for this adult attendee.'; continue; }
    if (file.size > 1024 * 1024) { errors[key] = 'Each ID must be 1 MB or smaller.'; continue; }
    const buffer = Buffer.from(await file.arrayBuffer());
    const matches = (file.type === 'application/pdf' && /\.pdf$/i.test(file.name) && buffer.subarray(0, 5).toString() === '%PDF-') ||
      (file.type === 'image/jpeg' && /\.jpe?g$/i.test(file.name) && buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) ||
      (file.type === 'image/png' && /\.png$/i.test(file.name) && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])));
    if (!matches) { errors[key] = 'Upload a valid JPG, PNG or PDF file.'; continue; }
    documents.push({ key, name: file.name.replace(/[^a-zA-Z0-9._ ()-]/g, '_').slice(0, 120), mime: file.type, size: buffer.length });
    files.set(key, buffer);
  }
  if (Object.keys(errors).length) return NextResponse.json({ error: 'Please check the photo IDs.', errors }, { status: 400 });
  // A random per-form key prevents duplicate records if a successful response is lost.
  const key = request.headers.get('Idempotency-Key');
  if (key && !validRegistrationId(key)) return NextResponse.json({ error: 'Invalid submission key. Reload the form.' }, { status: 400 });
  const id = key || randomUUID();
  const accessToken = request.headers.get('X-Registration-Token') || '';
  if (!/^[a-f0-9]{64}$/.test(accessToken)) return NextResponse.json({ error: 'Invalid form session. Please reload and try again.' }, { status: 400 });
  const submissionAccessHash = createHash('sha256').update(accessToken).digest('hex');
  const now = new Date().toISOString();
  const source = { page: '/registration', utmSource: '', utmMedium: '', utmCampaign: '' };
  try {
    const referrer = new URL(request.headers.get('referer') || '');
    if (referrer.origin === new URL(request.url).origin) {
      source.utmSource = (referrer.searchParams.get('utm_source') || '').slice(0, 200);
      source.utmMedium = (referrer.searchParams.get('utm_medium') || '').slice(0, 200);
      source.utmCampaign = (referrer.searchParams.get('utm_campaign') || '').slice(0, 200);
    }
  } catch { /* A missing referrer does not prevent registration. */ }
  const totals = registrationTotals(input);
  const record: RegistrationRecord = { id, refCode: `SS-F-${id.replaceAll('-', '').slice(0, 12).toUpperCase()}`, createdAt: now, updatedAt: now, status: 'pending', adminNotes: '', input, product: { ...product }, products, totals, documents, source, submissionAccessHash, paymentStatus: totals.total === 0 ? 'not_required' : 'pending' };
  try {
    const existing = await getRegistration(id);
    if (existing && existing.submissionAccessHash !== submissionAccessHash) return NextResponse.json({ error: 'This submission key is already in use. Reload the form.' }, { status: 409 });
    if (existing && !isDeepStrictEqual(existing.input, record.input)) return NextResponse.json({ error: 'This application was already saved with different details. Please reload to begin a new registration.' }, { status: 409 });
    if (!existing) {
      await saveRegistration(record, files);
      const zoho = await syncRegistrationToZohoLead(record);
      if (zoho.ok && zoho.leadId) {
        await setRegistrationZohoLeadId(record.id, zoho.leadId).catch(() => {});
        const noteResult = await addRegistrationNoteToZoho(zoho.leadId, record);
        if (!noteResult.ok && !noteResult.skipped) {
          console.error(`[Zoho CRM] Note creation failed for ${record.refCode}: ${noteResult.error}`);
        }
        if (documents.length > 0) {
          const uploadResult = await uploadRegistrationDocumentsToZoho(zoho.leadId, documents, files);
          if (uploadResult.failed.length > 0) {
            console.error(`[Zoho CRM] Attachment upload failed for ${record.refCode}: ${uploadResult.failed.join('; ')}`);
          }
        }
      } else if (!zoho.ok && !zoho.skipped) {
        console.error(`[Zoho CRM] Failed to sync ${record.refCode}: ${zoho.error}`);
      }
    }
    return NextResponse.json({ id, refCode: record.refCode, totals: existing?.totals || totals }, { status: existing ? 200 : 201, headers: privateHeaders });
  } catch (error) {
    // Another request with the same key may have completed concurrently.
    if ((error as { code?: string }).code === '23505' || (error as NodeJS.ErrnoException).code === 'EEXIST') {
      const existing = await getRegistration(id);
      if (existing?.submissionAccessHash === submissionAccessHash && isDeepStrictEqual(existing.input, record.input)) return NextResponse.json({ id, refCode: existing.refCode, totals: existing.totals }, { status: 200, headers: privateHeaders });
      return NextResponse.json({ error: 'Submission key conflict. Please reload the form.' }, { status: 409 });
    }
    return NextResponse.json({ error: 'We could not save your registration. Please try again; your details are still on this page.' }, { status: 503, headers: privateHeaders });
  }
}
