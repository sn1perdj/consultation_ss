import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { getDb } from '@/lib/db';
import { isEmailConfigured } from '@/lib/consultation-email';
import { isPayPalConfigured, isRazorpayConfigured } from '@/lib/consultation-payments';
import { isGoogleCalendarConfigured } from '@/lib/google-calendar';
import {
  DEFAULT_CONSULTATION_CATEGORIES,
  deriveWorkflowStage,
  type ActivityLogEntry,
  type ConsultationBooking,
  type ConsultationCurrency,
  type ConsultationDocument,
  type ConsultationSettings,
  type EmailOutboxEntry,
  type FollowUpMessage,
  type FollowUpThread,
  type InternalNote,
  type PaymentGateway,
  type PublicClientBooking,
  type RescheduleRequest,
} from '@/lib/consultation-types';

export const UPLOADS_DIR = path.join(process.cwd(), 'data', 'consultation-uploads');
const STORE_PATH = path.join(process.cwd(), 'data', 'consultation-platform-store.json');

interface OtpRecord {
  id: string;
  bookingRecordId: string;
  bookingId: string;
  email: string;
  codeHash: string;
  expiresAt: number;
  attempts: number;
  consumedAt: number | null;
  createdAt: string;
}

interface LocalConsultationStore {
  settings: Omit<ConsultationSettings, 'integrations'>;
  bookings: ConsultationBooking[];
  documents: ConsultationDocument[];
  otps: OtpRecord[];
  outbox: EmailOutboxEntry[];
}

export function defaultSettings(): Omit<ConsultationSettings, 'integrations'> {
  return {
    feeInr: Number(process.env.CONSULTATION_FEE_INR || 5100),
    feeUsd: Number(process.env.CONSULTATION_FEE_USD || 100),
    reservationDurationMinutes: 60,
    maxUploadSizeMb: 10,
    maxUploadsPerBooking: 8,
    categories: DEFAULT_CONSULTATION_CATEGORIES.map(c => ({ ...c })),
    contact: {
      whatsappNumber: '+91 9359264077',
      whatsappUrl: 'https://wa.me/919359264077',
      phoneDisplay: '+91 9359264077',
      phoneHref: 'tel:+919359264077',
      email: 'connect@shivascience.com',
    },
    policies: {
      privacyPolicyUrl: '/consultation#privacy-policy',
      termsUrl: '/consultation#terms',
      consultationPolicyUrl: '/consultation#consultation-policy',
      refundPolicyUrl: '/consultation#refund-policy',
    },
    reviews: [],
  };
}

function attachIntegrations(
  settings: Omit<ConsultationSettings, 'integrations'>,
): ConsultationSettings {
  return {
    ...settings,
    integrations: {
      razorpayConfigured: isRazorpayConfigured(),
      paypalConfigured: isPayPalConfigured(),
      googleCalendarConfigured: isGoogleCalendarConfigured(),
      emailConfigured: isEmailConfigured(),
    },
  };
}

function makeEmptyStore(): LocalConsultationStore {
  return {
    settings: defaultSettings(),
    bookings: [],
    documents: [],
    otps: [],
    outbox: [],
  };
}

let pgSchemaReady: Promise<void> | null = null;
let pgLastFailAt = 0;
const PG_RETRY_COOLDOWN_MS = 15_000;

async function ensurePgSchema(): Promise<boolean> {
  if (!process.env.DATABASE_URL?.trim()) return false;
  if (Date.now() - pgLastFailAt < PG_RETRY_COOLDOWN_MS) return false;

  try {
    if (!pgSchemaReady) {
      pgSchemaReady = (async () => {
        const db = getDb();
        await db.query(`
          CREATE TABLE IF NOT EXISTS consultation_platform_store (
            store_key TEXT PRIMARY KEY,
            payload JSONB NOT NULL,
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          );
        `);
      })();
    }
    await pgSchemaReady;
    return true;
  } catch (err) {
    pgSchemaReady = null;
    pgLastFailAt = Date.now();
    console.warn('Consultation Postgres unavailable, using local JSON store:', err instanceof Error ? err.message : err);
    return false;
  }
}

async function readStore(): Promise<LocalConsultationStore> {
  if (await ensurePgSchema()) {
    const db = getDb();
    const res = await db.query<{ payload: LocalConsultationStore }>(
      `SELECT payload FROM consultation_platform_store WHERE store_key = 'main'`,
    );
    if (res.rows[0]?.payload) {
      const data = res.rows[0].payload;
      return {
        settings: { ...defaultSettings(), ...(data.settings || {}) },
        bookings: Array.isArray(data.bookings) ? data.bookings : [],
        documents: Array.isArray(data.documents) ? data.documents : [],
        otps: Array.isArray(data.otps) ? data.otps : [],
        outbox: Array.isArray(data.outbox) ? data.outbox : [],
      };
    }
    const fresh = makeEmptyStore();
    await db.query(
      `INSERT INTO consultation_platform_store (store_key, payload, updated_at)
       VALUES ('main', $1::jsonb, NOW())
       ON CONFLICT (store_key) DO NOTHING`,
      [JSON.stringify(fresh)],
    );
    return fresh;
  }

  try {
    const raw = await fs.readFile(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<LocalConsultationStore>;
    return {
      settings: { ...defaultSettings(), ...(parsed.settings || {}) },
      bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
      documents: Array.isArray(parsed.documents) ? parsed.documents : [],
      otps: Array.isArray(parsed.otps) ? parsed.otps : [],
      outbox: Array.isArray(parsed.outbox) ? parsed.outbox : [],
    };
  } catch {
    return makeEmptyStore();
  }
}

async function writeStore(store: LocalConsultationStore): Promise<void> {
  if (await ensurePgSchema()) {
    const db = getDb();
    await db.query(
      `INSERT INTO consultation_platform_store (store_key, payload, updated_at)
       VALUES ('main', $1::jsonb, NOW())
       ON CONFLICT (store_key)
       DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
      [JSON.stringify(store)],
    );
    return;
  }

  await fs.mkdir(path.dirname(STORE_PATH), { recursive: true });
  const tempPath = `${STORE_PATH}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(store, null, 2), 'utf8');
  await fs.rename(tempPath, STORE_PATH);
}

export function generateUniqueBookingId(): string {
  const year = new Date().getFullYear();
  const code = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `SSC-${year}-${code}`;
}

export function toPublicClientBooking(booking: ConsultationBooking): PublicClientBooking {
  const unreadReplies = booking.followUps.reduce((acc, thread) => {
    const last = thread.messages[thread.messages.length - 1];
    return acc + (last && last.sender === 'admin' ? 1 : 0);
  }, 0);

  const { internalNotes: _notes, activityLog: _log, ...rest } = booking;
  void _notes;
  void _log;

  return {
    ...rest,
    workflowStage: deriveWorkflowStage(booking),
    unreadReplies,
  };
}

function addActivity(
  booking: ConsultationBooking,
  actor: ActivityLogEntry['actor'],
  action: string,
  detail: string,
) {
  booking.activityLog.unshift({
    id: `act_${crypto.randomBytes(5).toString('hex')}`,
    actor,
    action,
    detail,
    createdAt: new Date().toISOString(),
  });
}

export async function getConsultationSettings(): Promise<ConsultationSettings> {
  const store = await readStore();
  return attachIntegrations(store.settings);
}

export async function updateConsultationSettings(
  patch: Partial<Omit<ConsultationSettings, 'integrations'>>,
): Promise<ConsultationSettings> {
  const store = await readStore();
  const current = store.settings;

  store.settings = {
    ...current,
    ...(typeof patch.feeInr === 'number' && patch.feeInr > 0 ? { feeInr: Math.round(patch.feeInr) } : {}),
    ...(typeof patch.feeUsd === 'number' && patch.feeUsd > 0 ? { feeUsd: Number(patch.feeUsd.toFixed(2)) } : {}),
    ...(typeof patch.reservationDurationMinutes === 'number' && patch.reservationDurationMinutes >= 15
      ? { reservationDurationMinutes: Math.round(patch.reservationDurationMinutes) }
      : {}),
    ...(typeof patch.maxUploadSizeMb === 'number' && patch.maxUploadSizeMb >= 1
      ? { maxUploadSizeMb: Math.min(50, Math.round(patch.maxUploadSizeMb)) }
      : {}),
    ...(typeof patch.maxUploadsPerBooking === 'number' && patch.maxUploadsPerBooking >= 1
      ? { maxUploadsPerBooking: Math.min(20, Math.round(patch.maxUploadsPerBooking)) }
      : {}),
    ...(Array.isArray(patch.categories) && patch.categories.length > 0
      ? { categories: patch.categories }
      : {}),
    ...(patch.contact ? { contact: { ...current.contact, ...patch.contact } } : {}),
    ...(patch.policies ? { policies: { ...current.policies, ...patch.policies } } : {}),
    ...(Array.isArray(patch.reviews) ? { reviews: patch.reviews } : {}),
  };

  await writeStore(store);
  return attachIntegrations(store.settings);
}

export async function registerUploadedDocument(
  doc: Omit<ConsultationDocument, 'createdAt'>,
): Promise<ConsultationDocument> {
  const store = await readStore();
  const record: ConsultationDocument = {
    ...doc,
    createdAt: new Date().toISOString(),
  };
  store.documents.push(record);
  await writeStore(store);
  return record;
}

export async function getDocumentById(docId: string): Promise<ConsultationDocument | null> {
  const store = await readStore();
  const standalone = store.documents.find(d => d.id === docId);
  if (standalone) return standalone;
  for (const booking of store.bookings) {
    const found = booking.documents.find(d => d.id === docId);
    if (found) return found;
    const repFound = booking.report?.attachments.find(d => d.id === docId);
    if (repFound) return repFound;
  }
  return null;
}

export async function createPendingBooking(input: {
  idempotencyKey: string;
  fullName: string;
  email: string;
  phone: string;
  countryCode: string;
  country: string;
  preferredLanguage: string;
  category: string;
  concerns: string;
  questions: string[];
  documentIds: string[];
  currency: ConsultationCurrency;
  amount: number;
  gateway: PaymentGateway;
  gatewayOrderId: string;
}): Promise<ConsultationBooking> {
  const store = await readStore();

  const existing = store.bookings.find(
    b => b.idempotencyKey === input.idempotencyKey && b.paymentStatus !== 'failed',
  );
  if (existing) {
    return existing;
  }

  const now = new Date().toISOString();
  const id = `cb_${crypto.randomBytes(6).toString('hex')}`;

  const matchedDocs = store.documents.filter(d => input.documentIds.includes(d.id));
  for (const doc of matchedDocs) {
    doc.bookingRecordId = id;
  }

  const booking: ConsultationBooking = {
    id,
    bookingId: null, // Only generated after verified payment
    idempotencyKey: input.idempotencyKey,
    fullName: input.fullName,
    email: input.email.toLowerCase(),
    phone: input.phone,
    countryCode: input.countryCode,
    country: input.country,
    preferredLanguage: input.preferredLanguage,
    category: input.category,
    concerns: input.concerns,
    questions: input.questions.filter(q => q.trim().length > 0),
    documents: matchedDocs,
    currency: input.currency,
    amount: input.amount,
    gateway: input.gateway,
    gatewayOrderId: input.gatewayOrderId,
    gatewayPaymentId: '',
    paymentStatus: 'pending',
    paidAt: null,
    termsAcceptedAt: now,
    appointmentStatus: 'awaiting_scheduling',
    scheduledStartUtc: null,
    scheduledEndUtc: null,
    reservationDurationMinutes: store.settings.reservationDurationMinutes,
    googleCalendarEventId: null,
    googleMeetLink: null,
    appointmentInstructions: '',
    completedAt: null,
    reportStatus: 'not_started',
    reportDeadlineUtc: null,
    report: null,
    followUps: [],
    rescheduleRequests: [],
    internalNotes: [],
    activityLog: [],
    createdAt: now,
    updatedAt: now,
  };

  addActivity(booking, 'client', 'Booking Submitted', `Intake submitted for ${input.category} (${input.currency} ${input.amount}).`);
  store.bookings.unshift(booking);
  await writeStore(store);
  return booking;
}

export async function confirmBookingPayment(params: {
  bookingRecordId?: string;
  gatewayOrderId?: string;
  gatewayPaymentId: string;
}): Promise<ConsultationBooking | null> {
  const store = await readStore();
  const booking = store.bookings.find(
    b =>
      (params.bookingRecordId && b.id === params.bookingRecordId) ||
      (params.gatewayOrderId && b.gatewayOrderId === params.gatewayOrderId),
  );
  if (!booking) return null;

  if (booking.paymentStatus === 'confirmed' && booking.bookingId) {
    return booking;
  }

  const now = new Date().toISOString();
  booking.paymentStatus = 'confirmed';
  booking.gatewayPaymentId = params.gatewayPaymentId;
  booking.paidAt = now;
  booking.bookingId = booking.bookingId || generateUniqueBookingId();
  booking.appointmentStatus = 'awaiting_scheduling';
  booking.updatedAt = now;

  addActivity(
    booking,
    'system',
    'Payment Confirmed',
    `Verified payment (${booking.gatewayPaymentId}). Assigned Booking ID ${booking.bookingId}.`,
  );

  await writeStore(store);
  return booking;
}

export async function markBookingPaymentFailed(params: {
  bookingRecordId?: string;
  gatewayOrderId?: string;
  status: 'failed' | 'cancelled';
  reason?: string;
}): Promise<ConsultationBooking | null> {
  const store = await readStore();
  const booking = store.bookings.find(
    b =>
      (params.bookingRecordId && b.id === params.bookingRecordId) ||
      (params.gatewayOrderId && b.gatewayOrderId === params.gatewayOrderId),
  );
  if (!booking || booking.paymentStatus === 'confirmed') return booking ?? null;

  booking.paymentStatus = params.status;
  booking.updatedAt = new Date().toISOString();
  addActivity(
    booking,
    'system',
    params.status === 'cancelled' ? 'Payment Cancelled' : 'Payment Failed',
    params.reason || 'Client may retry payment with preserved booking details.',
  );
  await writeStore(store);
  return booking;
}

export async function listAllBookings(): Promise<ConsultationBooking[]> {
  const store = await readStore();
  return store.bookings;
}

export async function getBookingById(id: string): Promise<ConsultationBooking | null> {
  const store = await readStore();
  return store.bookings.find(b => b.id === id) ?? null;
}

export async function getBookingByCodeAndEmail(
  bookingId: string,
  email: string,
): Promise<ConsultationBooking | null> {
  const store = await readStore();
  const code = bookingId.trim().toUpperCase();
  const mail = email.trim().toLowerCase();
  return (
    store.bookings.find(
      b =>
        b.paymentStatus === 'confirmed' &&
        b.bookingId?.toUpperCase() === code &&
        b.email.toLowerCase() === mail,
    ) ?? null
  );
}

export async function findConfirmedBookingsByEmail(email: string): Promise<ConsultationBooking[]> {
  const store = await readStore();
  const mail = email.trim().toLowerCase();
  return store.bookings.filter(
    b => b.paymentStatus === 'confirmed' && b.bookingId && b.email.toLowerCase() === mail,
  );
}

export async function saveOtpRecord(input: {
  bookingRecordId: string;
  bookingId: string;
  email: string;
  codeHash: string;
  ttlMinutes?: number;
}): Promise<void> {
  const store = await readStore();
  const now = Date.now();
  store.otps = store.otps.filter(o => o.expiresAt > now && !o.consumedAt);
  store.otps.push({
    id: `otp_${crypto.randomBytes(5).toString('hex')}`,
    bookingRecordId: input.bookingRecordId,
    bookingId: input.bookingId,
    email: input.email.toLowerCase(),
    codeHash: input.codeHash,
    expiresAt: now + (input.ttlMinutes ?? 10) * 60_000,
    attempts: 0,
    consumedAt: null,
    createdAt: new Date(now).toISOString(),
  });
  await writeStore(store);
}

export async function consumeOtpRecord(params: {
  bookingId: string;
  email: string;
  verify: (hash: string) => boolean;
}): Promise<{ ok: true; bookingRecordId: string; bookingId: string; email: string } | { ok: false; error: string }> {
  const store = await readStore();
  const code = params.bookingId.trim().toUpperCase();
  const mail = params.email.trim().toLowerCase();
  const now = Date.now();

  const otp = [...store.otps]
    .reverse()
    .find(
      o =>
        o.bookingId.toUpperCase() === code &&
        o.email.toLowerCase() === mail &&
        !o.consumedAt,
    );

  if (!otp) {
    return { ok: false, error: 'No active verification code found. Please request a new code.' };
  }
  if (otp.expiresAt < now) {
    return { ok: false, error: 'This verification code has expired. Please request a new code.' };
  }
  if (otp.attempts >= 5) {
    return { ok: false, error: 'Too many invalid attempts. Please request a new verification code.' };
  }

  if (!params.verify(otp.codeHash)) {
    otp.attempts += 1;
    await writeStore(store);
    return { ok: false, error: 'Invalid verification code. Please check and try again.' };
  }

  otp.consumedAt = now;
  await writeStore(store);
  return {
    ok: true,
    bookingRecordId: otp.bookingRecordId,
    bookingId: otp.bookingId,
    email: otp.email,
  };
}

export async function recordOutboxEmail(entry: EmailOutboxEntry): Promise<void> {
  const store = await readStore();
  store.outbox.unshift(entry);
  store.outbox = store.outbox.slice(0, 200);
  await writeStore(store);
}

export async function listEmailOutbox(): Promise<EmailOutboxEntry[]> {
  const store = await readStore();
  return store.outbox;
}

export async function addFollowUpMessage(params: {
  bookingRecordId: string;
  threadId?: string;
  subject?: string;
  sender: 'client' | 'admin';
  senderName: string;
  body: string;
}): Promise<{ booking: ConsultationBooking; thread: FollowUpThread } | null> {
  const store = await readStore();
  const booking = store.bookings.find(b => b.id === params.bookingRecordId);
  if (!booking) return null;

  const now = new Date().toISOString();
  const message: FollowUpMessage = {
    id: `msg_${crypto.randomBytes(5).toString('hex')}`,
    sender: params.sender,
    senderName: params.senderName,
    body: params.body.trim(),
    createdAt: now,
  };

  let thread = params.threadId
    ? booking.followUps.find(t => t.id === params.threadId)
    : undefined;

  if (!thread) {
    thread = {
      id: `thr_${crypto.randomBytes(5).toString('hex')}`,
      subject: params.subject?.trim() || 'Follow-up Question',
      status: params.sender === 'client' ? 'unanswered' : 'answered',
      messages: [message],
      createdAt: now,
      updatedAt: now,
    };
    booking.followUps.unshift(thread);
  } else {
    thread.messages.push(message);
    thread.status = params.sender === 'client' ? 'unanswered' : 'answered';
    thread.updatedAt = now;
  }

  booking.updatedAt = now;
  addActivity(
    booking,
    params.sender,
    params.sender === 'client' ? 'Follow-up Question Submitted' : 'Follow-up Reply Published',
    thread.subject,
  );

  await writeStore(store);
  return { booking, thread };
}

export async function createRescheduleRequest(params: {
  bookingRecordId: string;
  reason: string;
  preferredDate: string;
  preferredTime: string;
}): Promise<{ booking: ConsultationBooking; request: RescheduleRequest } | null> {
  const store = await readStore();
  const booking = store.bookings.find(b => b.id === params.bookingRecordId);
  if (!booking) return null;

  const now = new Date().toISOString();
  const request: RescheduleRequest = {
    id: `rsc_${crypto.randomBytes(5).toString('hex')}`,
    reason: params.reason.trim(),
    preferredDate: params.preferredDate.trim(),
    preferredTime: params.preferredTime.trim(),
    status: 'pending',
    previousStartUtc: booking.scheduledStartUtc,
    revisedStartUtc: null,
    adminNote: '',
    createdAt: now,
    updatedAt: now,
  };

  booking.rescheduleRequests.unshift(request);
  booking.updatedAt = now;
  addActivity(
    booking,
    'client',
    'Reschedule Requested',
    `Preferred: ${params.preferredDate || 'Flexible'} ${params.preferredTime || ''}`.trim(),
  );
  // IMPORTANT: Do NOT overwrite consultation/appointment status when a rescheduling request is submitted.
  await writeStore(store);
  return { booking, request };
}

export async function updateBookingAsAdmin(
  bookingRecordId: string,
  mutator: (booking: ConsultationBooking, store: LocalConsultationStore) => void,
): Promise<ConsultationBooking | null> {
  const store = await readStore();
  const booking = store.bookings.find(b => b.id === bookingRecordId);
  if (!booking) return null;

  mutator(booking, store);
  booking.updatedAt = new Date().toISOString();
  await writeStore(store);
  return booking;
}

export function appendInternalNote(
  booking: ConsultationBooking,
  author: string,
  body: string,
) {
  const note: InternalNote = {
    id: `note_${crypto.randomBytes(5).toString('hex')}`,
    author,
    body: body.trim(),
    createdAt: new Date().toISOString(),
  };
  booking.internalNotes.unshift(note);
  addActivity(booking, 'admin', 'Internal Note Added', 'Private admin note saved.');
}

export function recordAdminActivity(
  booking: ConsultationBooking,
  action: string,
  detail: string,
) {
  addActivity(booking, 'admin', action, detail);
}
