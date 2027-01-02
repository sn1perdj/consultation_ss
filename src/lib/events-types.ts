export type EventCategory = 'meditation' | 'healing' | 'divine';
export type EventFilterCategory = 'all' | EventCategory;
export type EventStatus = 'published' | 'draft' | 'archived' | 'completed';
export type BookingStatus = 'pending' | 'confirmed' | 'cancelled';
export type ConsultationStatus = 'pending' | 'scheduled' | 'completed' | 'cancelled';
export const ENQUIRY_STATUSES = ['new', 'contacted', 'follow_up', 'converted', 'resolved', 'junk'] as const;
export type EnquiryStatus = typeof ENQUIRY_STATUSES[number];
export const ENQUIRY_STATUS_LABELS: Record<EnquiryStatus, string> = {
  new: 'New',
  contacted: 'Contacted',
  follow_up: 'Follow-up',
  converted: 'Converted',
  resolved: 'Resolved',
  junk: 'Junk',
};
export type EnquiryTopic =
  | 'Course Information'
  | 'Upcoming Events'
  | 'Accommodation & Stay'
  | 'Healing Sessions'
  | 'Group / Batch Registration'
  | 'General Enquiry';

export const ENQUIRY_TOPICS: EnquiryTopic[] = [
  'Course Information',
  'Upcoming Events',
  'Accommodation & Stay',
  'Healing Sessions',
  'Group / Batch Registration',
  'General Enquiry',
];

export interface EnquiryRecord {
  id: string;
  refCode: string;
  topic: EnquiryTopic;
  fullName: string;
  email: string;
  phone: string;
  message: string;
  status: EnquiryStatus;
  adminNotes: string;
  createdAt: string;
  updatedAt: string;
}
export type ConsultationType =
  | 'Divine Session'
  | 'Aura Scanning'
  | 'Doctor Consult'
  | 'Vastu Guidance'
  | 'General Consultation';

export const CONSULTATION_TYPES: ConsultationType[] = [
  'Divine Session',
  'Aura Scanning',
  'Doctor Consult',
  'Vastu Guidance',
  'General Consultation',
];

export const CONSULTATION_SLOTS = [
  'Morning (9 AM – 12 PM)',
  'Afternoon (12 PM – 4 PM)',
  'Evening (4 PM – 7 PM)',
  'Flexible',
];

export interface ConsultationRecord {
  id: string;
  refCode: string;
  consultationType: ConsultationType;
  fullName: string;
  email: string;
  phone: string;
  preferredDate: string;
  preferredSlot: string;
  mode: string;
  concern: string;
  status: ConsultationStatus;
  adminNotes: string;
  createdAt: string;
  updatedAt: string;
}

export interface EventMode {
  label: string;
  icon: 'online' | 'location';
}

export interface EventRecord {
  id: string;
  title: string;
  category: EventCategory;
  categoryLabel: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  timeLabel: string;
  description: string;
  image: string;
  modes: EventMode[];
  ctaLayout: 'dual' | 'single';
  capacity: number; // 0 = unlimited
  priceLabel: string;
  externalUrl?: string;
  registerUrl?: string;
  status: EventStatus;
  featured: boolean;
  highlights: string[];
  guidanceNote: string;
  createdAt: string;
  updatedAt: string;
  bookedSeats?: number;
  bookingCount?: number;
}

export interface BookingRecord {
  id: string;
  refCode: string;
  eventId: string;
  eventTitle: string;
  fullName: string;
  email: string;
  phone: string;
  mode: string;
  seats: number;
  notes: string;
  status: BookingStatus;
  createdAt: string;
  updatedAt: string;
}

export interface EventDisplayDates {
  dateRange: string;
  monthYear: string;
}

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const SHORT_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export function formatEventDates(startDate: string, endDate: string): EventDisplayDates {
  const s = /^(\d{4})-(\d{2})-(\d{2})$/.exec(startDate);
  const e = /^(\d{4})-(\d{2})-(\d{2})$/.exec(endDate);
  if (!s || !e) {
    return { dateRange: startDate, monthYear: '' };
  }

  const sy = s[1];
  const sm = Number(s[2]) - 1;
  const sd = s[3];
  const ey = e[1];
  const em = Number(e[2]) - 1;
  const ed = e[3];

  if (startDate === endDate) {
    return {
      dateRange: sd,
      monthYear: `${MONTHS[sm] ?? ''} ${sy}`.trim(),
    };
  }

  if (sy === ey && sm === em) {
    return {
      dateRange: `${sd} – ${ed}`,
      monthYear: `${MONTHS[sm] ?? ''} ${sy}`.trim(),
    };
  }

  if (sy === ey) {
    return {
      dateRange: `${sd} ${SHORT_MONTHS[sm] ?? ''} – ${ed} ${SHORT_MONTHS[em] ?? ''}`.trim(),
      monthYear: sy,
    };
  }

  return {
    dateRange: `${sd} ${SHORT_MONTHS[sm] ?? ''} ${sy} – ${ed} ${SHORT_MONTHS[em] ?? ''} ${ey}`.trim(),
    monthYear: '',
  };
}

export function slugifyEventId(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return base || `event-${Date.now()}`;
}

export const ARTWORK_PRESETS = [
  { label: 'Diabetes Healing', path: '/resources/event-diabetes-healing.jpg' },
  { label: 'Varicose Veins & Age Reversal', path: '/resources/event-varicose-healing.jpg' },
  { label: 'Chakra Meditation Level 1', path: '/resources/event-chakra-level1.jpg' },
  { label: 'Journey Meditation', path: '/resources/journey-meditation.jpg' },
  { label: 'Journey Healing', path: '/resources/journey-healing.jpg' },
  { label: 'Divine Consultation', path: '/resources/journey-consultation.jpg' },
  { label: 'Kundalini Level 2 (Vastu & Planets)', path: '/resources/kundalini-level-2-hd.jpg' },
  { label: 'Kundalini Level 3 (Aura Shield)', path: '/resources/kundalini-level-3-hd.jpg' },
  { label: 'Kundalini Level 4 (Shiva–Shakti)', path: '/resources/kundalini-level-4-hd.jpg' },
  { label: 'Kundalini Level 5 (Five Bodies)', path: '/resources/kundalini-level-5-hd.jpg' },
  { label: 'Kundalini Level 6 (Mastery)', path: '/resources/kundalini-level-6-hd.jpg' },
  { label: 'Higher Courses (Himalayan Trishul)', path: '/resources/kundalini-higher-hd.jpg' },
];
