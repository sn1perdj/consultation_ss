import { NextResponse, type NextRequest } from 'next/server';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { createEvent, listEvents, type CreateEventInput } from '@/lib/events-store';
import type { EventCategory, EventMode, EventStatus } from '@/lib/events-types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const VALID_CATEGORIES = new Set<EventCategory>(['meditation', 'healing', 'divine']);
const VALID_STATUSES = new Set<EventStatus>(['published', 'draft', 'archived', 'completed']);

export async function GET(request: NextRequest) {
  try {
    const includeAllParam = request.nextUrl.searchParams.get('includeAll') === '1';
    const category = request.nextUrl.searchParams.get('category') ?? undefined;
    const isAdmin = includeAllParam ? await isAdminAuthenticated() : false;

    const result = await listEvents({
      includeAll: includeAllParam && isAdmin,
      category,
    });
    return NextResponse.json(result);
  } catch (error) {
    console.error('Failed to list events:', error);
    return NextResponse.json({ error: 'Unable to load events.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401 });
  }

  let body: Partial<CreateEventInput>;
  try {
    body = (await request.json()) as Partial<CreateEventInput>;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  if (!body.title?.trim()) {
    return NextResponse.json({ error: 'Event title is required.' }, { status: 400 });
  }
  if (!body.startDate || !/^\d{4}-\d{2}-\d{2}$/.test(body.startDate)) {
    return NextResponse.json({ error: 'Valid start date (YYYY-MM-DD) is required.' }, { status: 400 });
  }
  const endDate = body.endDate && /^\d{4}-\d{2}-\d{2}$/.test(body.endDate)
    ? body.endDate
    : body.startDate;
  if (endDate < body.startDate) {
    return NextResponse.json({ error: 'End date cannot be before start date.' }, { status: 400 });
  }
  const category: EventCategory = body.category && VALID_CATEGORIES.has(body.category)
    ? body.category
    : 'healing';
  const status: EventStatus = body.status && VALID_STATUSES.has(body.status)
    ? body.status
    : 'published';

  const modes: EventMode[] = Array.isArray(body.modes)
    ? body.modes
        .filter(m => m && typeof m.label === 'string' && m.label.trim().length > 0)
        .map(m => ({
          label: m.label.trim(),
          icon: m.icon === 'online' ? 'online' : 'location',
        }))
    : [];

  try {
    const result = await createEvent({
      ...body,
      title: body.title,
      category,
      startDate: body.startDate,
      endDate,
      status,
      modes,
    });
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error('Failed to create event:', error);
    return NextResponse.json({ error: 'Unable to create event.' }, { status: 500 });
  }
}
