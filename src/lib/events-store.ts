import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { getDb } from '@/lib/db';
import { INITIAL_EVENTS } from '@/lib/events-seed';
import {
  slugifyEventId,
  type BookingRecord,
  type BookingStatus,
  type ConsultationRecord,
  type ConsultationStatus,
  type ConsultationType,
  type EnquiryRecord,
  type EnquiryStatus,
  type EnquiryTopic,
  type EventCategory,
  type EventMode,
  type EventRecord,
  type EventStatus,
} from '@/lib/events-types';

export type StorageBackend = 'postgres' | 'local';

interface LocalStoreData {
  events: EventRecord[];
  bookings: BookingRecord[];
  consultations: ConsultationRecord[];
  enquiries: EnquiryRecord[];
}

const LOCAL_STORE_PATH = path.join(process.cwd(), 'data', 'events-store.json');

let pgSchemaReady: Promise<void> | null = null;
let pgLastFailAt = 0;
const PG_RETRY_COOLDOWN_MS = 15_000;

function generateRefCode(): string {
  const num = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `SS-${num}`;
}

function sortEvents(list: EventRecord[]): EventRecord[] {
  return [...list].sort((a, b) => {
    if (a.featured !== b.featured) return a.featured ? -1 : 1;
    if (a.startDate !== b.startDate) return a.startDate.localeCompare(b.startDate);
    return a.title.localeCompare(b.title);
  });
}

function rowToEvent(row: Record<string, unknown>): EventRecord {
  const rawModes = row.modes;
  const rawHighlights = row.highlights;
  return {
    id: String(row.id),
    title: String(row.title),
    category: (row.category as EventCategory) || 'healing',
    categoryLabel: String(row.category_label || 'Event'),
    startDate: String(row.start_date),
    endDate: String(row.end_date),
    timeLabel: String(row.time_label || ''),
    description: String(row.description || ''),
    image: String(row.image || '/resources/journey-meditation.jpg'),
    modes: Array.isArray(rawModes) ? (rawModes as EventMode[]) : [],
    ctaLayout: row.cta_layout === 'single' ? 'single' : 'dual',
    capacity: Number(row.capacity ?? 0),
    priceLabel: String(row.price_label || 'On Request'),
    externalUrl: String(row.external_url || ''),
    registerUrl: String(row.register_url || ''),
    status: (row.status as EventStatus) || 'published',
    featured: Boolean(row.featured),
    highlights: Array.isArray(rawHighlights) ? (rawHighlights as string[]) : [],
    guidanceNote: String(row.guidance_note || ''),
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at || ''),
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at || ''),
    bookedSeats: row.booked_seats !== undefined ? Number(row.booked_seats) : 0,
    bookingCount: row.booking_count !== undefined ? Number(row.booking_count) : 0,
  };
}

function rowToBooking(row: Record<string, unknown>): BookingRecord {
  return {
    id: String(row.id),
    refCode: String(row.ref_code),
    eventId: String(row.event_id),
    eventTitle: String(row.event_title),
    fullName: String(row.full_name),
    email: String(row.email || ''),
    phone: String(row.phone),
    mode: String(row.mode || 'Online'),
    seats: Number(row.seats ?? 1),
    notes: String(row.notes || ''),
    status: (row.status as BookingStatus) || 'pending',
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at || ''),
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at || ''),
  };
}

function rowToEnquiry(row: Record<string, unknown>): EnquiryRecord {
  return {
    id: String(row.id),
    refCode: String(row.ref_code),
    topic: (row.topic as EnquiryTopic) || 'General Enquiry',
    fullName: String(row.full_name),
    email: String(row.email || ''),
    phone: String(row.phone),
    message: String(row.message || ''),
    status: (row.status as EnquiryStatus) || 'new',
    adminNotes: String(row.admin_notes || ''),
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at || ''),
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at || ''),
  };
}

function rowToConsultation(row: Record<string, unknown>): ConsultationRecord {
  return {
    id: String(row.id),
    refCode: String(row.ref_code),
    consultationType: (row.consultation_type as ConsultationType) || 'Divine Session',
    fullName: String(row.full_name),
    email: String(row.email || ''),
    phone: String(row.phone),
    preferredDate: String(row.preferred_date || ''),
    preferredSlot: String(row.preferred_slot || 'Flexible'),
    mode: String(row.mode || 'Online'),
    concern: String(row.concern || ''),
    status: (row.status as ConsultationStatus) || 'pending',
    adminNotes: String(row.admin_notes || ''),
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at || ''),
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at || ''),
  };
}

async function tryEnsurePgSchema(): Promise<boolean> {
  if (!process.env.DATABASE_URL) return false;
  if (Date.now() - pgLastFailAt < PG_RETRY_COOLDOWN_MS) return false;

  try {
    if (!pgSchemaReady) {
      pgSchemaReady = (async () => {
        const db = getDb();
        await db.query(`
          CREATE TABLE IF NOT EXISTS events (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            category TEXT NOT NULL CHECK (category IN ('meditation', 'healing', 'divine')),
            category_label TEXT NOT NULL,
            start_date TEXT NOT NULL,
            end_date TEXT NOT NULL,
            time_label TEXT NOT NULL DEFAULT '',
            description TEXT NOT NULL DEFAULT '',
            image TEXT NOT NULL,
            modes JSONB NOT NULL DEFAULT '[]'::jsonb,
            cta_layout TEXT NOT NULL DEFAULT 'dual' CHECK (cta_layout IN ('dual', 'single')),
            capacity INTEGER NOT NULL DEFAULT 0,
            price_label TEXT NOT NULL DEFAULT 'On Request',
            external_url TEXT NOT NULL DEFAULT '',
            register_url TEXT NOT NULL DEFAULT '',
            status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'draft', 'archived', 'completed')),
            featured BOOLEAN NOT NULL DEFAULT FALSE,
            highlights JSONB NOT NULL DEFAULT '[]'::jsonb,
            guidance_note TEXT NOT NULL DEFAULT '',
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          );

          CREATE TABLE IF NOT EXISTS event_bookings (
            id UUID PRIMARY KEY,
            ref_code TEXT NOT NULL UNIQUE,
            event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
            event_title TEXT NOT NULL,
            full_name TEXT NOT NULL,
            email TEXT NOT NULL DEFAULT '',
            phone TEXT NOT NULL,
            mode TEXT NOT NULL DEFAULT 'Online',
            seats INTEGER NOT NULL DEFAULT 1 CHECK (seats >= 1),
            notes TEXT NOT NULL DEFAULT '',
            status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'cancelled')),
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          );

          CREATE INDEX IF NOT EXISTS idx_event_bookings_event_id ON event_bookings(event_id);
          CREATE INDEX IF NOT EXISTS idx_event_bookings_status ON event_bookings(status);

          CREATE TABLE IF NOT EXISTS consultation_bookings (
            id UUID PRIMARY KEY,
            ref_code TEXT NOT NULL UNIQUE,
            consultation_type TEXT NOT NULL DEFAULT 'Divine Session',
            full_name TEXT NOT NULL,
            email TEXT NOT NULL DEFAULT '',
            phone TEXT NOT NULL,
            preferred_date TEXT NOT NULL DEFAULT '',
            preferred_slot TEXT NOT NULL DEFAULT 'Flexible',
            mode TEXT NOT NULL DEFAULT 'Online',
            concern TEXT NOT NULL DEFAULT '',
            status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'scheduled', 'completed', 'cancelled')),
            admin_notes TEXT NOT NULL DEFAULT '',
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          );

          CREATE INDEX IF NOT EXISTS idx_consultations_status ON consultation_bookings(status);

          CREATE TABLE IF NOT EXISTS enquiries (
            id UUID PRIMARY KEY,
            ref_code TEXT NOT NULL UNIQUE,
            topic TEXT NOT NULL DEFAULT 'General Enquiry',
            full_name TEXT NOT NULL,
            email TEXT NOT NULL DEFAULT '',
            phone TEXT NOT NULL,
            message TEXT NOT NULL DEFAULT '',
            status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'follow_up', 'converted', 'resolved', 'junk')),
            admin_notes TEXT NOT NULL DEFAULT '',
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          );

          CREATE INDEX IF NOT EXISTS idx_enquiries_status ON enquiries(status);
        `);

        await db.query(`
          ALTER TABLE events DROP CONSTRAINT IF EXISTS events_status_check;
          ALTER TABLE events ADD CONSTRAINT events_status_check CHECK (status IN ('published', 'draft', 'archived', 'completed'));
          ALTER TABLE enquiries DROP CONSTRAINT IF EXISTS enquiries_status_check;
          ALTER TABLE enquiries ADD CONSTRAINT enquiries_status_check CHECK (status IN ('new', 'contacted', 'follow_up', 'converted', 'resolved', 'junk'));
        `);

        const { rows } = await db.query('SELECT COUNT(*)::int AS cnt FROM events');
        if (Number(rows[0]?.cnt ?? 0) === 0) {
          for (const ev of INITIAL_EVENTS) {
            await db.query(
              `INSERT INTO events (
                id, title, category, category_label, start_date, end_date, time_label,
                description, image, modes, cta_layout, capacity, price_label,
                external_url, register_url, status, featured, highlights, guidance_note
              ) VALUES (
                $1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11,$12,$13,$14,$15,$16,$17,$18::jsonb,$19
              ) ON CONFLICT (id) DO NOTHING`,
              [
                ev.id, ev.title, ev.category, ev.categoryLabel, ev.startDate, ev.endDate,
                ev.timeLabel, ev.description, ev.image, JSON.stringify(ev.modes), ev.ctaLayout,
                ev.capacity, ev.priceLabel, ev.externalUrl ?? '', ev.registerUrl ?? '',
                ev.status, ev.featured, JSON.stringify(ev.highlights), ev.guidanceNote,
              ],
            );
          }
        }
      })();
    }

    await pgSchemaReady;
    return true;
  } catch {
    pgSchemaReady = null;
    pgLastFailAt = Date.now();
    return false;
  }
}

async function readLocalStore(): Promise<LocalStoreData> {
  try {
    const raw = await fs.readFile(LOCAL_STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<LocalStoreData>;
    return {
      events: Array.isArray(parsed.events) ? parsed.events : [...INITIAL_EVENTS],
      bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
      consultations: Array.isArray(parsed.consultations) ? parsed.consultations : [],
      enquiries: Array.isArray(parsed.enquiries) ? parsed.enquiries : [],
    };
  } catch {
    const seeded: LocalStoreData = {
      events: [...INITIAL_EVENTS],
      bookings: [],
      consultations: [],
      enquiries: [],
    };
    await writeLocalStore(seeded);
    return seeded;
  }
}

async function writeLocalStore(data: LocalStoreData): Promise<void> {
  await fs.mkdir(path.dirname(LOCAL_STORE_PATH), { recursive: true });
  const tmp = `${LOCAL_STORE_PATH}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(data, null, 2), 'utf8');
  await fs.rename(tmp, LOCAL_STORE_PATH);
}

function attachLocalCounts(events: EventRecord[], bookings: BookingRecord[]): EventRecord[] {
  const counts = new Map<string, { seats: number; count: number }>();
  for (const b of bookings) {
    if (b.status === 'cancelled') continue;
    const prev = counts.get(b.eventId) ?? { seats: 0, count: 0 };
    counts.set(b.eventId, { seats: prev.seats + b.seats, count: prev.count + 1 });
  }
  return events.map(ev => {
    const agg = counts.get(ev.id) ?? { seats: 0, count: 0 };
    return { ...ev, bookedSeats: agg.seats, bookingCount: agg.count };
  });
}

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export async function listEvents(options: {
  includeAll?: boolean;
  category?: string;
} = {}): Promise<{ events: EventRecord[]; storage: StorageBackend }> {
  const today = todayIsoDate();
  const usePg = await tryEnsurePgSchema();
  if (usePg) {
    // Auto-mark published events that have started (start_date <= today) as completed.
    await getDb().query(
      `UPDATE events SET status = 'completed', updated_at = NOW() WHERE status = 'published' AND start_date <= $1`,
      [today],
    );

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (!options.includeAll) {
      params.push('published');
      conditions.push(`e.status = $${params.length}`);
      params.push(today);
      conditions.push(`e.start_date > $${params.length}`);
    }
    if (options.category && ['meditation', 'healing', 'divine'].includes(options.category)) {
      params.push(options.category);
      conditions.push(`e.category = $${params.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const { rows } = await getDb().query(
      `SELECT
        e.*,
        COALESCE(SUM(CASE WHEN b.status <> 'cancelled' THEN b.seats ELSE 0 END), 0)::int AS booked_seats,
        COALESCE(SUM(CASE WHEN b.status <> 'cancelled' THEN 1 ELSE 0 END), 0)::int AS booking_count
       FROM events e
       LEFT JOIN event_bookings b ON b.event_id = e.id
       ${whereClause}
       GROUP BY e.id
       ORDER BY e.featured DESC, e.start_date ASC, e.title ASC`,
      params,
    );
    return { events: rows.map(rowToEvent), storage: 'postgres' };
  }

  const store = await readLocalStore();
  let changed = false;
  const now = new Date().toISOString();
  store.events = store.events.map(ev => {
    if (ev.status === 'published' && ev.startDate && ev.startDate <= today) {
      changed = true;
      return { ...ev, status: 'completed', updatedAt: now };
    }
    return ev;
  });
  if (changed) {
    await writeLocalStore(store);
  }
  let list = attachLocalCounts(store.events, store.bookings);
  if (!options.includeAll) {
    list = list.filter(ev => ev.status === 'published' && (!ev.startDate || ev.startDate > today));
  }
  if (options.category && ['meditation', 'healing', 'divine'].includes(options.category)) {
    list = list.filter(ev => ev.category === options.category);
  }
  return { events: sortEvents(list), storage: 'local' };
}

export async function getEventById(id: string): Promise<{ event: EventRecord | null; storage: StorageBackend }> {
  const usePg = await tryEnsurePgSchema();
  if (usePg) {
    const { rows } = await getDb().query(
      `SELECT
        e.*,
        COALESCE(SUM(CASE WHEN b.status <> 'cancelled' THEN b.seats ELSE 0 END), 0)::int AS booked_seats,
        COALESCE(SUM(CASE WHEN b.status <> 'cancelled' THEN 1 ELSE 0 END), 0)::int AS booking_count
       FROM events e
       LEFT JOIN event_bookings b ON b.event_id = e.id
       WHERE e.id = $1
       GROUP BY e.id`,
      [id],
    );
    return { event: rows[0] ? rowToEvent(rows[0]) : null, storage: 'postgres' };
  }

  const store = await readLocalStore();
  const withCounts = attachLocalCounts(store.events, store.bookings);
  return { event: withCounts.find(ev => ev.id === id) ?? null, storage: 'local' };
}

export interface CreateEventInput {
  id?: string;
  title: string;
  category: EventCategory;
  categoryLabel?: string;
  startDate: string;
  endDate: string;
  timeLabel?: string;
  description?: string;
  image?: string;
  modes?: EventMode[];
  ctaLayout?: 'dual' | 'single';
  capacity?: number;
  priceLabel?: string;
  externalUrl?: string;
  registerUrl?: string;
  status?: EventStatus;
  featured?: boolean;
  highlights?: string[];
  guidanceNote?: string;
}

const DEFAULT_CATEGORY_LABELS: Record<EventCategory, string> = {
  meditation: 'Chakra Meditation',
  healing: 'Healing',
  divine: 'Divine Session',
};

export async function createEvent(input: CreateEventInput): Promise<{ event: EventRecord; storage: StorageBackend }> {
  const now = new Date().toISOString();
  const baseId = slugifyEventId(input.id?.trim() || input.title);
  const record: EventRecord = {
    id: baseId,
    title: input.title.trim(),
    category: input.category,
    categoryLabel: input.categoryLabel?.trim() || DEFAULT_CATEGORY_LABELS[input.category],
    startDate: input.startDate,
    endDate: input.endDate || input.startDate,
    timeLabel: input.timeLabel?.trim() || '',
    description: input.description?.trim() || '',
    image: input.image?.trim() || '/resources/journey-meditation.jpg',
    modes: Array.isArray(input.modes) ? input.modes : [],
    ctaLayout: input.ctaLayout === 'single' ? 'single' : 'dual',
    capacity: Math.max(0, Math.floor(Number(input.capacity ?? 0))),
    priceLabel: input.priceLabel?.trim() || 'On Request',
    externalUrl: input.externalUrl?.trim() || '',
    registerUrl: input.registerUrl?.trim() || '',
    status: input.status ?? 'published',
    featured: Boolean(input.featured),
    highlights: Array.isArray(input.highlights)
      ? input.highlights.map(s => s.trim()).filter(Boolean)
      : [],
    guidanceNote: input.guidanceNote?.trim() || '',
    createdAt: now,
    updatedAt: now,
    bookedSeats: 0,
    bookingCount: 0,
  };

  const usePg = await tryEnsurePgSchema();
  if (usePg) {
    const db = getDb();
    let candidateId = record.id;
    const { rows: existing } = await db.query('SELECT id FROM events WHERE id = $1', [candidateId]);
    if (existing.length > 0) {
      candidateId = `${candidateId}-${crypto.randomBytes(2).toString('hex')}`;
    }
    record.id = candidateId;

    const { rows } = await db.query(
      `INSERT INTO events (
        id, title, category, category_label, start_date, end_date, time_label,
        description, image, modes, cta_layout, capacity, price_label,
        external_url, register_url, status, featured, highlights, guidance_note,
        created_at, updated_at
      ) VALUES (
        $1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11,$12,$13,$14,$15,$16,$17,$18::jsonb,$19,$20,$21
      ) RETURNING *`,
      [
        record.id, record.title, record.category, record.categoryLabel, record.startDate,
        record.endDate, record.timeLabel, record.description, record.image,
        JSON.stringify(record.modes), record.ctaLayout, record.capacity, record.priceLabel,
        record.externalUrl, record.registerUrl, record.status, record.featured,
        JSON.stringify(record.highlights), record.guidanceNote, now, now,
      ],
    );
    return { event: { ...rowToEvent(rows[0]), bookedSeats: 0, bookingCount: 0 }, storage: 'postgres' };
  }

  const store = await readLocalStore();
  if (store.events.some(ev => ev.id === record.id)) {
    record.id = `${record.id}-${crypto.randomBytes(2).toString('hex')}`;
  }
  store.events.push(record);
  await writeLocalStore(store);
  return { event: record, storage: 'local' };
}

export async function updateEvent(
  id: string,
  patch: Partial<CreateEventInput>,
): Promise<{ event: EventRecord | null; storage: StorageBackend }> {
  const { event: existing, storage } = await getEventById(id);
  if (!existing) return { event: null, storage };

  const now = new Date().toISOString();
  const nextCategory = patch.category ?? existing.category;
  const updated: EventRecord = {
    ...existing,
    title: patch.title !== undefined ? patch.title.trim() : existing.title,
    category: nextCategory,
    categoryLabel:
      patch.categoryLabel !== undefined
        ? patch.categoryLabel.trim() || DEFAULT_CATEGORY_LABELS[nextCategory]
        : existing.categoryLabel,
    startDate: patch.startDate !== undefined ? patch.startDate : existing.startDate,
    endDate: patch.endDate !== undefined ? patch.endDate : existing.endDate,
    timeLabel: patch.timeLabel !== undefined ? patch.timeLabel.trim() : existing.timeLabel,
    description: patch.description !== undefined ? patch.description.trim() : existing.description,
    image: patch.image !== undefined ? patch.image.trim() || existing.image : existing.image,
    modes: patch.modes !== undefined ? patch.modes : existing.modes,
    ctaLayout: patch.ctaLayout !== undefined ? patch.ctaLayout : existing.ctaLayout,
    capacity:
      patch.capacity !== undefined
        ? Math.max(0, Math.floor(Number(patch.capacity)))
        : existing.capacity,
    priceLabel: patch.priceLabel !== undefined ? patch.priceLabel.trim() : existing.priceLabel,
    externalUrl: patch.externalUrl !== undefined ? patch.externalUrl.trim() : existing.externalUrl,
    registerUrl: patch.registerUrl !== undefined ? patch.registerUrl.trim() : existing.registerUrl,
    status: patch.status !== undefined ? patch.status : existing.status,
    featured: patch.featured !== undefined ? Boolean(patch.featured) : existing.featured,
    highlights:
      patch.highlights !== undefined
        ? patch.highlights.map(s => s.trim()).filter(Boolean)
        : existing.highlights,
    guidanceNote: patch.guidanceNote !== undefined ? patch.guidanceNote.trim() : existing.guidanceNote,
    updatedAt: now,
  };

  if (storage === 'postgres') {
    const db = getDb();
    await db.query(
      `UPDATE events SET
        title = $2,
        category = $3,
        category_label = $4,
        start_date = $5,
        end_date = $6,
        time_label = $7,
        description = $8,
        image = $9,
        modes = $10::jsonb,
        cta_layout = $11,
        capacity = $12,
        price_label = $13,
        external_url = $14,
        register_url = $15,
        status = $16,
        featured = $17,
        highlights = $18::jsonb,
        guidance_note = $19,
        updated_at = $20
       WHERE id = $1`,
      [
        id, updated.title, updated.category, updated.categoryLabel, updated.startDate,
        updated.endDate, updated.timeLabel, updated.description, updated.image,
        JSON.stringify(updated.modes), updated.ctaLayout, updated.capacity, updated.priceLabel,
        updated.externalUrl ?? '', updated.registerUrl ?? '', updated.status, updated.featured,
        JSON.stringify(updated.highlights), updated.guidanceNote, now,
      ],
    );
    if (updated.title !== existing.title) {
      await db.query('UPDATE event_bookings SET event_title = $2 WHERE event_id = $1', [id, updated.title]);
    }
    return { event: updated, storage: 'postgres' };
  }

  const store = await readLocalStore();
  const idx = store.events.findIndex(ev => ev.id === id);
  if (idx === -1) return { event: null, storage: 'local' };
  const cleanRecord: EventRecord = { ...updated };
  delete cleanRecord.bookedSeats;
  delete cleanRecord.bookingCount;
  store.events[idx] = cleanRecord;
  if (updated.title !== existing.title) {
    store.bookings = store.bookings.map(b =>
      b.eventId === id ? { ...b, eventTitle: updated.title } : b,
    );
  }
  await writeLocalStore(store);
  return { event: updated, storage: 'local' };
}

export async function deleteEvent(id: string): Promise<{ deleted: boolean; storage: StorageBackend }> {
  const usePg = await tryEnsurePgSchema();
  if (usePg) {
    const res = await getDb().query('DELETE FROM events WHERE id = $1', [id]);
    return { deleted: (res.rowCount ?? 0) > 0, storage: 'postgres' };
  }

  const store = await readLocalStore();
  const before = store.events.length;
  store.events = store.events.filter(ev => ev.id !== id);
  store.bookings = store.bookings.filter(b => b.eventId !== id);
  await writeLocalStore(store);
  return { deleted: store.events.length < before, storage: 'local' };
}

export async function listBookings(filters: {
  eventId?: string;
  status?: string;
  query?: string;
} = {}): Promise<{ bookings: BookingRecord[]; storage: StorageBackend }> {
  const usePg = await tryEnsurePgSchema();
  if (usePg) {
    const conditions: string[] = [];
    const params: unknown[] = [];
    if (filters.eventId) {
      params.push(filters.eventId);
      conditions.push(`event_id = $${params.length}`);
    }
    if (filters.status && ['pending', 'confirmed', 'cancelled'].includes(filters.status)) {
      params.push(filters.status);
      conditions.push(`status = $${params.length}`);
    }
    if (filters.query?.trim()) {
      params.push(`%${filters.query.trim().toLowerCase()}%`);
      const p = `$${params.length}`;
      conditions.push(
        `(LOWER(full_name) LIKE ${p} OR LOWER(email) LIKE ${p} OR LOWER(phone) LIKE ${p} OR LOWER(ref_code) LIKE ${p} OR LOWER(event_title) LIKE ${p})`,
      );
    }
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const { rows } = await getDb().query(
      `SELECT * FROM event_bookings ${whereClause} ORDER BY created_at DESC`,
      params,
    );
    return { bookings: rows.map(rowToBooking), storage: 'postgres' };
  }

  const store = await readLocalStore();
  let list = [...store.bookings];
  if (filters.eventId) {
    list = list.filter(b => b.eventId === filters.eventId);
  }
  if (filters.status && ['pending', 'confirmed', 'cancelled'].includes(filters.status)) {
    list = list.filter(b => b.status === filters.status);
  }
  if (filters.query?.trim()) {
    const q = filters.query.trim().toLowerCase();
    list = list.filter(
      b =>
        b.fullName.toLowerCase().includes(q) ||
        b.email.toLowerCase().includes(q) ||
        b.phone.toLowerCase().includes(q) ||
        b.refCode.toLowerCase().includes(q) ||
        b.eventTitle.toLowerCase().includes(q),
    );
  }
  list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return { bookings: list, storage: 'local' };
}

export interface CreateBookingInput {
  eventId: string;
  fullName: string;
  email?: string;
  phone: string;
  mode: string;
  seats: number;
  notes?: string;
  status?: BookingStatus;
  allowDraft?: boolean;
}

export async function createBooking(
  input: CreateBookingInput,
): Promise<{
  booking?: BookingRecord;
  remainingSeats?: number | null;
  error?: string;
  statusCode?: number;
  storage: StorageBackend;
}> {
  const { event, storage } = await getEventById(input.eventId);
  if (!event) {
    return { error: 'Selected event was not found.', statusCode: 404, storage };
  }
  if (!input.allowDraft && event.status !== 'published') {
    return { error: 'This event is not currently open for booking.', statusCode: 400, storage };
  }

  const seats = Math.max(1, Math.min(20, Math.floor(Number(input.seats || 1))));
  const booked = event.bookedSeats ?? 0;
  const bookingStatus = input.status ?? 'pending';

  if (bookingStatus !== 'cancelled' && event.capacity > 0 && booked + seats > event.capacity) {
    const left = Math.max(0, event.capacity - booked);
    return {
      error: left === 0
        ? 'This event is currently full. Please contact the ashram team for waitlist options.'
        : `Only ${left} seat${left === 1 ? '' : 's'} remaining for this event.`,
      statusCode: 409,
      storage,
    };
  }

  const now = new Date().toISOString();
  const booking: BookingRecord = {
    id: crypto.randomUUID(),
    refCode: generateRefCode(),
    eventId: event.id,
    eventTitle: event.title,
    fullName: input.fullName.trim(),
    email: input.email?.trim() || '',
    phone: input.phone.trim(),
    mode: input.mode?.trim() || event.modes[0]?.label || 'Online',
    seats,
    notes: input.notes?.trim() || '',
    status: bookingStatus,
    createdAt: now,
    updatedAt: now,
  };

  if (storage === 'postgres') {
    await getDb().query(
      `INSERT INTO event_bookings (
        id, ref_code, event_id, event_title, full_name, email, phone, mode, seats, notes, status, created_at, updated_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
      [
        booking.id, booking.refCode, booking.eventId, booking.eventTitle,
        booking.fullName, booking.email, booking.phone, booking.mode,
        booking.seats, booking.notes, booking.status, now, now,
      ],
    );
  } else {
    const store = await readLocalStore();
    store.bookings.unshift(booking);
    await writeLocalStore(store);
  }

  const remainingSeats =
    event.capacity > 0
      ? Math.max(0, event.capacity - booked - (bookingStatus === 'cancelled' ? 0 : seats))
      : null;

  return { booking, remainingSeats, storage };
}

export async function updateBooking(
  id: string,
  patch: { status?: BookingStatus; notes?: string; seats?: number; mode?: string },
): Promise<{ booking: BookingRecord | null; storage: StorageBackend; error?: string; statusCode?: number }> {
  const usePg = await tryEnsurePgSchema();
  const now = new Date().toISOString();

  if (usePg) {
    const db = getDb();
    const { rows } = await db.query('SELECT * FROM event_bookings WHERE id = $1', [id]);
    if (!rows[0]) return { booking: null, storage: 'postgres' };
    const existing = rowToBooking(rows[0]);
    const updated: BookingRecord = {
      ...existing,
      status: patch.status ?? existing.status,
      notes: patch.notes !== undefined ? patch.notes.trim() : existing.notes,
      seats: patch.seats !== undefined ? Math.max(1, Math.min(20, Math.floor(Number(patch.seats)))) : existing.seats,
      mode: patch.mode !== undefined ? patch.mode.trim() || existing.mode : existing.mode,
      updatedAt: now,
    };
    await db.query(
      `UPDATE event_bookings SET status = $2, notes = $3, seats = $4, mode = $5, updated_at = $6 WHERE id = $1`,
      [id, updated.status, updated.notes, updated.seats, updated.mode, now],
    );
    return { booking: updated, storage: 'postgres' };
  }

  const store = await readLocalStore();
  const idx = store.bookings.findIndex(b => b.id === id);
  if (idx === -1) return { booking: null, storage: 'local' };
  const existing = store.bookings[idx];
  const updated: BookingRecord = {
    ...existing,
    status: patch.status ?? existing.status,
    notes: patch.notes !== undefined ? patch.notes.trim() : existing.notes,
    seats: patch.seats !== undefined ? Math.max(1, Math.min(20, Math.floor(Number(patch.seats)))) : existing.seats,
    mode: patch.mode !== undefined ? patch.mode.trim() || existing.mode : existing.mode,
    updatedAt: now,
  };
  store.bookings[idx] = updated;
  await writeLocalStore(store);
  return { booking: updated, storage: 'local' };
}

export async function deleteBooking(id: string): Promise<{ deleted: boolean; storage: StorageBackend }> {
  const usePg = await tryEnsurePgSchema();
  if (usePg) {
    const res = await getDb().query('DELETE FROM event_bookings WHERE id = $1', [id]);
    return { deleted: (res.rowCount ?? 0) > 0, storage: 'postgres' };
  }

  const store = await readLocalStore();
  const before = store.bookings.length;
  store.bookings = store.bookings.filter(b => b.id !== id);
  await writeLocalStore(store);
  return { deleted: store.bookings.length < before, storage: 'local' };
}

function generateConsultationRef(): string {
  const num = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `SC-${num}`;
}

export async function listConsultations(filters: {
  status?: string;
  type?: string;
  query?: string;
} = {}): Promise<{ consultations: ConsultationRecord[]; storage: StorageBackend }> {
  const usePg = await tryEnsurePgSchema();
  if (usePg) {
    const conditions: string[] = [];
    const params: unknown[] = [];
    if (filters.status && ['pending', 'scheduled', 'completed', 'cancelled'].includes(filters.status)) {
      params.push(filters.status);
      conditions.push(`status = $${params.length}`);
    }
    if (filters.type && filters.type !== 'all') {
      params.push(filters.type);
      conditions.push(`consultation_type = $${params.length}`);
    }
    if (filters.query?.trim()) {
      params.push(`%${filters.query.trim().toLowerCase()}%`);
      const p = `$${params.length}`;
      conditions.push(
        `(LOWER(full_name) LIKE ${p} OR LOWER(email) LIKE ${p} OR LOWER(phone) LIKE ${p} OR LOWER(ref_code) LIKE ${p} OR LOWER(consultation_type) LIKE ${p})`,
      );
    }
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const { rows } = await getDb().query(
      `SELECT * FROM consultation_bookings ${whereClause} ORDER BY created_at DESC`,
      params,
    );
    return { consultations: rows.map(rowToConsultation), storage: 'postgres' };
  }

  const store = await readLocalStore();
  let list = [...store.consultations];
  if (filters.status && ['pending', 'scheduled', 'completed', 'cancelled'].includes(filters.status)) {
    list = list.filter(c => c.status === filters.status);
  }
  if (filters.type && filters.type !== 'all') {
    list = list.filter(c => c.consultationType === filters.type);
  }
  if (filters.query?.trim()) {
    const q = filters.query.trim().toLowerCase();
    list = list.filter(
      c =>
        c.fullName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.refCode.toLowerCase().includes(q) ||
        c.consultationType.toLowerCase().includes(q),
    );
  }
  list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return { consultations: list, storage: 'local' };
}

export interface CreateConsultationInput {
  consultationType: ConsultationType;
  fullName: string;
  email?: string;
  phone: string;
  preferredDate?: string;
  preferredSlot?: string;
  mode?: string;
  concern?: string;
  adminNotes?: string;
  status?: ConsultationStatus;
}

export async function createConsultation(
  input: CreateConsultationInput,
): Promise<{ consultation: ConsultationRecord; storage: StorageBackend }> {
  const now = new Date().toISOString();
  const record: ConsultationRecord = {
    id: crypto.randomUUID(),
    refCode: generateConsultationRef(),
    consultationType: input.consultationType || 'Divine Session',
    fullName: input.fullName.trim(),
    email: input.email?.trim() || '',
    phone: input.phone.trim(),
    preferredDate: input.preferredDate?.trim() || '',
    preferredSlot: input.preferredSlot?.trim() || 'Flexible',
    mode: input.mode?.trim() || 'Online',
    concern: input.concern?.trim() || '',
    status: input.status ?? 'pending',
    adminNotes: input.adminNotes?.trim() || '',
    createdAt: now,
    updatedAt: now,
  };

  const usePg = await tryEnsurePgSchema();
  if (usePg) {
    await getDb().query(
      `INSERT INTO consultation_bookings (
        id, ref_code, consultation_type, full_name, email, phone,
        preferred_date, preferred_slot, mode, concern, status, admin_notes, created_at, updated_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
      [
        record.id, record.refCode, record.consultationType, record.fullName,
        record.email, record.phone, record.preferredDate, record.preferredSlot,
        record.mode, record.concern, record.status, record.adminNotes, now, now,
      ],
    );
    return { consultation: record, storage: 'postgres' };
  }

  const store = await readLocalStore();
  store.consultations.unshift(record);
  await writeLocalStore(store);
  return { consultation: record, storage: 'local' };
}

export async function updateConsultation(
  id: string,
  patch: Partial<{
    status: ConsultationStatus;
    consultationType: ConsultationType;
    fullName: string;
    email: string;
    phone: string;
    preferredDate: string;
    preferredSlot: string;
    mode: string;
    concern: string;
    adminNotes: string;
  }>,
): Promise<{ consultation: ConsultationRecord | null; storage: StorageBackend }> {
  const usePg = await tryEnsurePgSchema();
  const now = new Date().toISOString();

  if (usePg) {
    const db = getDb();
    const { rows } = await db.query('SELECT * FROM consultation_bookings WHERE id = $1', [id]);
    if (!rows[0]) return { consultation: null, storage: 'postgres' };
    const existing = rowToConsultation(rows[0]);
    const updated: ConsultationRecord = {
      ...existing,
      status: patch.status ?? existing.status,
      consultationType: patch.consultationType ?? existing.consultationType,
      fullName: patch.fullName !== undefined ? patch.fullName.trim() || existing.fullName : existing.fullName,
      email: patch.email !== undefined ? patch.email.trim() : existing.email,
      phone: patch.phone !== undefined ? patch.phone.trim() || existing.phone : existing.phone,
      preferredDate: patch.preferredDate !== undefined ? patch.preferredDate.trim() : existing.preferredDate,
      preferredSlot: patch.preferredSlot !== undefined ? patch.preferredSlot.trim() : existing.preferredSlot,
      mode: patch.mode !== undefined ? patch.mode.trim() || existing.mode : existing.mode,
      concern: patch.concern !== undefined ? patch.concern.trim() : existing.concern,
      adminNotes: patch.adminNotes !== undefined ? patch.adminNotes.trim() : existing.adminNotes,
      updatedAt: now,
    };
    await db.query(
      `UPDATE consultation_bookings SET
        status = $2,
        consultation_type = $3,
        full_name = $4,
        email = $5,
        phone = $6,
        preferred_date = $7,
        preferred_slot = $8,
        mode = $9,
        concern = $10,
        admin_notes = $11,
        updated_at = $12
       WHERE id = $1`,
      [
        id, updated.status, updated.consultationType, updated.fullName,
        updated.email, updated.phone, updated.preferredDate,
        updated.preferredSlot, updated.mode, updated.concern, updated.adminNotes, now,
      ],
    );
    return { consultation: updated, storage: 'postgres' };
  }

  const store = await readLocalStore();
  const idx = store.consultations.findIndex(c => c.id === id);
  if (idx === -1) return { consultation: null, storage: 'local' };
  const existing = store.consultations[idx];
  const updated: ConsultationRecord = {
    ...existing,
    status: patch.status ?? existing.status,
    consultationType: patch.consultationType ?? existing.consultationType,
    fullName: patch.fullName !== undefined ? patch.fullName.trim() || existing.fullName : existing.fullName,
    email: patch.email !== undefined ? patch.email.trim() : existing.email,
    phone: patch.phone !== undefined ? patch.phone.trim() || existing.phone : existing.phone,
    preferredDate: patch.preferredDate !== undefined ? patch.preferredDate.trim() : existing.preferredDate,
    preferredSlot: patch.preferredSlot !== undefined ? patch.preferredSlot.trim() : existing.preferredSlot,
    mode: patch.mode !== undefined ? patch.mode.trim() || existing.mode : existing.mode,
    concern: patch.concern !== undefined ? patch.concern.trim() : existing.concern,
    adminNotes: patch.adminNotes !== undefined ? patch.adminNotes.trim() : existing.adminNotes,
    updatedAt: now,
  };
  store.consultations[idx] = updated;
  await writeLocalStore(store);
  return { consultation: updated, storage: 'local' };
}

export async function deleteConsultation(id: string): Promise<{ deleted: boolean; storage: StorageBackend }> {
  const usePg = await tryEnsurePgSchema();
  if (usePg) {
    const res = await getDb().query('DELETE FROM consultation_bookings WHERE id = $1', [id]);
    return { deleted: (res.rowCount ?? 0) > 0, storage: 'postgres' };
  }

  const store = await readLocalStore();
  const before = store.consultations.length;
  store.consultations = store.consultations.filter(c => c.id !== id);
  await writeLocalStore(store);
  return { deleted: store.consultations.length < before, storage: 'local' };
}

/* =========================================================
   Enquiries Store (Postgres + local JSON fallback)
   ========================================================= */

function generateEnquiryRef(): string {
  const num = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `ENQ-${num}`;
}

export async function listEnquiries(filters: {
  status?: string;
  query?: string;
} = {}): Promise<{ enquiries: EnquiryRecord[]; storage: StorageBackend }> {
  const usePg = await tryEnsurePgSchema();
  if (usePg) {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (filters.status && ['new', 'contacted', 'follow_up', 'converted', 'resolved', 'junk'].includes(filters.status)) {
      params.push(filters.status);
      conditions.push(`status = $${params.length}`);
    }
    if (filters.query?.trim()) {
      params.push(`%${filters.query.trim().toLowerCase()}%`);
      conditions.push(
        `(LOWER(full_name) LIKE $${params.length} OR LOWER(email) LIKE $${params.length} OR LOWER(phone) LIKE $${params.length} OR LOWER(ref_code) LIKE $${params.length} OR LOWER(topic) LIKE $${params.length} OR LOWER(message) LIKE $${params.length})`,
      );
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const { rows } = await getDb().query(
      `SELECT * FROM enquiries ${whereClause} ORDER BY created_at DESC`,
      params,
    );
    return { enquiries: rows.map(rowToEnquiry), storage: 'postgres' };
  }

  const store = await readLocalStore();
  let list = [...store.enquiries];
  if (filters.status && ['new', 'contacted', 'follow_up', 'converted', 'resolved', 'junk'].includes(filters.status)) {
    list = list.filter(e => e.status === filters.status);
  }
  if (filters.query?.trim()) {
    const q = filters.query.trim().toLowerCase();
    list = list.filter(
      e =>
        e.fullName.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q) ||
        e.phone.toLowerCase().includes(q) ||
        e.refCode.toLowerCase().includes(q) ||
        e.topic.toLowerCase().includes(q) ||
        e.message.toLowerCase().includes(q),
    );
  }
  list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return { enquiries: list, storage: 'local' };
}

export async function createEnquiry(input: {
  topic: EnquiryTopic;
  fullName: string;
  email?: string;
  phone: string;
  message: string;
}): Promise<{ enquiry: EnquiryRecord; storage: StorageBackend }> {
  const now = new Date().toISOString();
  const record: EnquiryRecord = {
    id: crypto.randomUUID(),
    refCode: generateEnquiryRef(),
    topic: input.topic || 'General Enquiry',
    fullName: input.fullName.trim(),
    email: input.email?.trim() || '',
    phone: input.phone.trim(),
    message: input.message.trim(),
    status: 'new',
    adminNotes: '',
    createdAt: now,
    updatedAt: now,
  };

  const usePg = await tryEnsurePgSchema();
  if (usePg) {
    await getDb().query(
      `INSERT INTO enquiries (
        id, ref_code, topic, full_name, email, phone, message, status, admin_notes, created_at, updated_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [
        record.id, record.refCode, record.topic, record.fullName,
        record.email, record.phone, record.message, record.status,
        record.adminNotes, now, now,
      ],
    );
    return { enquiry: record, storage: 'postgres' };
  }

  const store = await readLocalStore();
  store.enquiries.unshift(record);
  await writeLocalStore(store);
  return { enquiry: record, storage: 'local' };
}

export async function updateEnquiry(
  id: string,
  patch: Partial<{ status: EnquiryStatus; adminNotes: string }>,
): Promise<{ enquiry: EnquiryRecord | null; storage: StorageBackend }> {
  const usePg = await tryEnsurePgSchema();
  const now = new Date().toISOString();

  if (usePg) {
    const db = getDb();
    const { rows } = await db.query('SELECT * FROM enquiries WHERE id = $1', [id]);
    if (!rows[0]) return { enquiry: null, storage: 'postgres' };
    const existing = rowToEnquiry(rows[0]);
    const updated: EnquiryRecord = {
      ...existing,
      status: patch.status ?? existing.status,
      adminNotes: patch.adminNotes !== undefined ? patch.adminNotes.trim() : existing.adminNotes,
      updatedAt: now,
    };
    await db.query(
      'UPDATE enquiries SET status = $2, admin_notes = $3, updated_at = $4 WHERE id = $1',
      [id, updated.status, updated.adminNotes, now],
    );
    return { enquiry: updated, storage: 'postgres' };
  }

  const store = await readLocalStore();
  const idx = store.enquiries.findIndex(e => e.id === id);
  if (idx === -1) return { enquiry: null, storage: 'local' };
  const existing = store.enquiries[idx];
  const updated: EnquiryRecord = {
    ...existing,
    status: patch.status ?? existing.status,
    adminNotes: patch.adminNotes !== undefined ? patch.adminNotes.trim() : existing.adminNotes,
    updatedAt: now,
  };
  store.enquiries[idx] = updated;
  await writeLocalStore(store);
  return { enquiry: updated, storage: 'local' };
}

export async function deleteEnquiry(id: string): Promise<{ deleted: boolean; storage: StorageBackend }> {
  const usePg = await tryEnsurePgSchema();
  if (usePg) {
    const res = await getDb().query('DELETE FROM enquiries WHERE id = $1', [id]);
    return { deleted: (res.rowCount ?? 0) > 0, storage: 'postgres' };
  }

  const store = await readLocalStore();
  const before = store.enquiries.length;
  store.enquiries = store.enquiries.filter(e => e.id !== id);
  await writeLocalStore(store);
  return { deleted: store.enquiries.length < before, storage: 'local' };
}
