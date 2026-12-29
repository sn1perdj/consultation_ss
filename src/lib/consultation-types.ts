export type ConsultationCurrency = 'INR' | 'USD';
export type PaymentGateway = 'razorpay' | 'paypal';
export type PaymentStatus = 'pending' | 'confirmed' | 'failed' | 'cancelled';
export type AppointmentStatus = 'awaiting_scheduling' | 'scheduled' | 'completed';
export type ReportStatus = 'not_started' | 'draft' | 'published';
export type RescheduleStatus = 'pending' | 'approved' | 'declined';

export type ConsultationWorkflowStage =
  | 'Payment Pending'
  | 'Payment Confirmed'
  | 'Awaiting Scheduling'
  | 'Appointment Scheduled'
  | 'Consultation Completed'
  | 'Report Under Preparation'
  | 'Report Published'
  | 'Follow-up Support Active';

export const WORKFLOW_STAGES: ConsultationWorkflowStage[] = [
  'Payment Pending',
  'Payment Confirmed',
  'Awaiting Scheduling',
  'Appointment Scheduled',
  'Consultation Completed',
  'Report Under Preparation',
  'Report Published',
  'Follow-up Support Active',
];

export const DEFAULT_CONSULTATION_CATEGORIES = [
  {
    id: 'health-wellbeing',
    title: 'Health & Wellbeing',
    description:
      'Spiritual wellbeing guidance for individuals experiencing health-related concerns.',
  },
  {
    id: 'stress-emotional',
    title: 'Stress & Emotional Balance',
    description:
      'Guidance for stress, anxiety, emotional disturbances and inner balance.',
  },
  {
    id: 'family-relationships',
    title: 'Family & Relationships',
    description:
      'Guidance concerning family conflicts, relationships and personal circumstances.',
  },
  {
    id: 'spiritual-growth',
    title: 'Spiritual Growth',
    description:
      'Guidance related to meditation, sadhana, spiritual development and personal practices.',
  },
  {
    id: 'pitru-karmic',
    title: 'Pitru & Karmic Concerns',
    description:
      'Traditional spiritual guidance concerning ancestral and karmic matters.',
  },
  {
    id: 'personal-life',
    title: 'Personal & Life Guidance',
    description:
      'Individual guidance for challenges, uncertainties and important life situations.',
  },
] as const;

export const ALLOWED_UPLOAD_MIME_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
] as const;

export const ALLOWED_UPLOAD_EXTENSIONS = ['.pdf', '.jpg', '.jpeg', '.png'] as const;

export interface ConsultationCategoryItem {
  id: string;
  title: string;
  description: string;
}

export interface ConsultationReview {
  id: string;
  name: string;
  initials: string;
  avatarUrl?: string;
  rating?: number;
  date: string;
  text: string;
  source?: string;
  verified?: boolean;
  permissionConfirmed: boolean;
}

export interface ConsultationDocument {
  id: string;
  bookingRecordId: string;
  originalName: string;
  storedName: string;
  mimeType: string;
  sizeBytes: number;
  uploadedBy: 'client' | 'admin_report';
  scanStatus: 'clean' | 'unscanned';
  createdAt: string;
}

export interface ConsultationReport {
  title: string;
  publishedAt: string | null;
  summary: string;
  guidance: string;
  practices: string;
  additionalInstructions: string;
  attachments: ConsultationDocument[];
  updatedAt: string;
}

export interface FollowUpMessage {
  id: string;
  sender: 'client' | 'admin';
  senderName: string;
  body: string;
  createdAt: string;
}

export interface FollowUpThread {
  id: string;
  subject: string;
  status: 'unanswered' | 'answered';
  messages: FollowUpMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface RescheduleRequest {
  id: string;
  reason: string;
  preferredDate: string;
  preferredTime: string;
  status: RescheduleStatus;
  previousStartUtc: string | null;
  revisedStartUtc: string | null;
  adminNote: string;
  createdAt: string;
  updatedAt: string;
}

export interface InternalNote {
  id: string;
  author: string;
  body: string;
  createdAt: string;
}

export interface ActivityLogEntry {
  id: string;
  actor: 'client' | 'admin' | 'system';
  action: string;
  detail: string;
  createdAt: string;
}

export interface ConsultationBooking {
  id: string;
  bookingId: string | null; // Generated ONLY after verified payment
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
  documents: ConsultationDocument[];
  currency: ConsultationCurrency;
  amount: number;
  gateway: PaymentGateway;
  gatewayOrderId: string;
  gatewayPaymentId: string;
  paymentStatus: PaymentStatus;
  paidAt: string | null;
  termsAcceptedAt: string;
  appointmentStatus: AppointmentStatus;
  scheduledStartUtc: string | null;
  scheduledEndUtc: string | null;
  reservationDurationMinutes: number;
  googleCalendarEventId: string | null;
  googleMeetLink: string | null;
  appointmentInstructions: string;
  completedAt: string | null;
  reportStatus: ReportStatus;
  reportDeadlineUtc: string | null;
  report: ConsultationReport | null;
  followUps: FollowUpThread[];
  rescheduleRequests: RescheduleRequest[];
  internalNotes: InternalNote[];
  activityLog: ActivityLogEntry[];
  createdAt: string;
  updatedAt: string;
}

export type PublicClientBooking = Omit<ConsultationBooking, 'internalNotes' | 'activityLog'> & {
  workflowStage: ConsultationWorkflowStage;
  unreadReplies: number;
};

export interface ConsultationSettings {
  feeInr: number;
  feeUsd: number;
  reservationDurationMinutes: number;
  maxUploadSizeMb: number;
  maxUploadsPerBooking: number;
  categories: ConsultationCategoryItem[];
  contact: {
    whatsappNumber: string;
    whatsappUrl: string;
    phoneDisplay: string;
    phoneHref: string;
    email: string;
  };
  policies: {
    privacyPolicyUrl: string;
    termsUrl: string;
    consultationPolicyUrl: string;
    refundPolicyUrl: string;
  };
  reviews: ConsultationReview[];
  integrations: {
    razorpayConfigured: boolean;
    paypalConfigured: boolean;
    googleCalendarConfigured: boolean;
    emailConfigured: boolean;
  };
}

export interface EmailOutboxEntry {
  id: string;
  to: string;
  subject: string;
  template: string;
  bookingId: string | null;
  status: 'sent' | 'logged';
  previewHtml: string;
  createdAt: string;
}

export function deriveWorkflowStage(
  booking: Pick<
    ConsultationBooking,
    'paymentStatus' | 'appointmentStatus' | 'reportStatus' | 'followUps'
  >,
): ConsultationWorkflowStage {
  if (booking.paymentStatus !== 'confirmed') {
    return 'Payment Pending';
  }
  if (booking.reportStatus === 'published') {
    return booking.followUps.length > 0 ? 'Follow-up Support Active' : 'Report Published';
  }
  if (booking.appointmentStatus === 'completed') {
    return booking.reportStatus === 'draft'
      ? 'Report Under Preparation'
      : 'Consultation Completed';
  }
  if (booking.appointmentStatus === 'scheduled') {
    return 'Appointment Scheduled';
  }
  return 'Awaiting Scheduling';
}

export function getCurrencySymbol(currency: ConsultationCurrency): string {
  return currency === 'INR' ? '₹' : '$';
}

export function formatConsultationFee(amount: number, currency: ConsultationCurrency): string {
  if (currency === 'INR') {
    return `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(amount)}`;
  }
  return `$${new Intl.NumberFormat('en-US', {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount)}`;
}

export function getDeadlineState(
  booking: Pick<ConsultationBooking, 'appointmentStatus' | 'reportStatus' | 'reportDeadlineUtc'>,
  nowMs = Date.now(),
): 'none' | 'on_track' | 'approaching' | 'overdue' {
  if (booking.appointmentStatus !== 'completed' || booking.reportStatus === 'published') {
    return 'none';
  }
  if (!booking.reportDeadlineUtc) return 'none';
  const deadlineMs = new Date(booking.reportDeadlineUtc).getTime();
  if (!Number.isFinite(deadlineMs)) return 'none';
  const remaining = deadlineMs - nowMs;
  if (remaining < 0) return 'overdue';
  if (remaining <= 12 * 60 * 60 * 1000) return 'approaching';
  return 'on_track';
}

export function formatUtcForZone(utcIso: string | null, timeZone?: string): string {
  if (!utcIso) return '—';
  const date = new Date(utcIso);
  if (Number.isNaN(date.getTime())) return '—';
  try {
    return new Intl.DateTimeFormat('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: timeZone || undefined,
    }).format(date);
  } catch {
    return date.toUTCString();
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
}
