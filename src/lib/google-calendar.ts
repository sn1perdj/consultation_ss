import crypto from 'node:crypto';

export function isGoogleCalendarConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_CALENDAR_ACCESS_TOKEN?.trim() &&
      process.env.GOOGLE_CALENDAR_ID?.trim(),
  );
}

export interface ScheduledMeetResult {
  calendarEventId: string;
  meetLink: string;
  mode: 'live' | 'manual_required';
  message?: string;
}

export async function createGoogleMeetEvent(params: {
  summary: string;
  description: string;
  startUtcIso: string;
  endUtcIso: string;
  attendeeEmail: string;
  existingEventId?: string | null;
}): Promise<ScheduledMeetResult> {
  if (!isGoogleCalendarConfigured()) {
    return {
      calendarEventId: params.existingEventId || `pending_gcal_${crypto.randomBytes(5).toString('hex')}`,
      meetLink: '',
      mode: 'manual_required',
      message:
        'Google Calendar credentials are not configured. You can paste a Google Meet link directly or connect GOOGLE_CALENDAR_ID and GOOGLE_CALENDAR_ACCESS_TOKEN.',
    };
  }

  const calendarId = encodeURIComponent(process.env.GOOGLE_CALENDAR_ID!.trim());
  const token = process.env.GOOGLE_CALENDAR_ACCESS_TOKEN!.trim();
  const isUpdate = Boolean(params.existingEventId && !params.existingEventId.startsWith('pending_gcal_'));

  const endpoint = isUpdate
    ? `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events/${encodeURIComponent(params.existingEventId!)}?conferenceDataVersion=1&sendUpdates=all`
    : `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events?conferenceDataVersion=1&sendUpdates=all`;

  const response = await fetch(endpoint, {
    method: isUpdate ? 'PATCH' : 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      summary: params.summary,
      description: params.description,
      start: { dateTime: params.startUtcIso, timeZone: 'UTC' },
      end: { dateTime: params.endUtcIso, timeZone: 'UTC' },
      attendees: params.attendeeEmail ? [{ email: params.attendeeEmail }] : [],
      ...(isUpdate
        ? {}
        : {
            conferenceData: {
              createRequest: {
                requestId: `shiva-${crypto.randomBytes(8).toString('hex')}`,
                conferenceSolutionKey: { type: 'hangoutsMeet' },
              },
            },
          }),
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Google Calendar API error (${response.status}): ${errText}`);
  }

  const data = (await response.json()) as {
    id: string;
    hangoutLink?: string;
    conferenceData?: { entryPoints?: Array<{ uri?: string; entryPointType?: string }> };
  };

  const meetLink =
    data.hangoutLink ||
    data.conferenceData?.entryPoints?.find(e => e.entryPointType === 'video')?.uri ||
    '';

  return {
    calendarEventId: data.id,
    meetLink,
    mode: 'live',
  };
}
