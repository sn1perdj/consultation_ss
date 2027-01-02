import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { deleteEvent, getEventById, updateEvent, type CreateEventInput } from '@/lib/events-store';
import type { EventCategory, EventMode, EventStatus } from '@/lib/events-types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const VALID_CATEGORIES = new Set<EventCategory>(['meditation', 'healing', 'divine']);
const VALID_STATUSES = new Set<EventStatus>(['published', 'draft', 'archived', 'completed']);

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  try {
    const result = await getEventById(id);
    if (!result.event) {
      return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
    }
    return NextResponse.json(result);
  } catch (error) {
    console.error('Failed to fetch event:', error);
    return NextResponse.json({ error: 'Unable to load event.' }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401 });
  }

  const { id } = await context.params;
  let body: Partial<CreateEventInput>;
  try {
    body = (await request.json()) as Partial<CreateEventInput>;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const patch: Partial<CreateEventInput> = { ...body };
  if (patch.title !== undefined && !patch.title.trim()) {
    return NextResponse.json({ error: 'Event title cannot be empty.' }, { status: 400 });
  }
  if (patch.category !== undefined && !VALID_CATEGORIES.has(patch.category)) {
    return NextResponse.json({ error: 'Invalid category.' }, { status: 400 });
  }
  if (patch.status !== undefined && !VALID_STATUSES.has(patch.status)) {
    return NextResponse.json({ error: 'Invalid status.' }, { status: 400 });
  }
  if (patch.startDate !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(patch.startDate)) {
    return NextResponse.json({ error: 'Invalid start date.' }, { status: 400 });
  }
  if (patch.endDate !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(patch.endDate)) {
    return NextResponse.json({ error: 'Invalid end date.' }, { status: 400 });
  }
  if (Array.isArray(body.modes)) {
    patch.modes = body.modes
      .filter((m): m is EventMode => Boolean(m && typeof m.label === 'string' && m.label.trim()))
      .map(m => ({
        label: m.label.trim(),
        icon: m.icon === 'online' ? 'online' : 'location',
      }));
  }

  try {
    if (patch.startDate !== undefined || patch.endDate !== undefined) {
      const { event: existing } = await getEventById(id);
      if (!existing) {
        return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
      }
      const nextStart = patch.startDate ?? existing.startDate;
      const nextEnd = patch.endDate ?? existing.endDate;
      if (nextEnd < nextStart) {
        return NextResponse.json({ error: 'End date cannot be before start date.' }, { status: 400 });
      }
    }
    const result = await updateEvent(id, patch);
    if (!result.event) {
      return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
    }
    return NextResponse.json(result);
  } catch (error) {
    console.error('Failed to update event:', error);
    return NextResponse.json({ error: 'Unable to update event.' }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401 });
  }

  const { id } = await context.params;
  try {
    const result = await deleteEvent(id);
    if (!result.deleted) {
      return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
    }
    return NextResponse.json(result);
  } catch (error) {
    console.error('Failed to delete event:', error);
    return NextResponse.json({ error: 'Unable to delete event.' }, { status: 500 });
  }
}
