import { getCountryCallingCode, isSupportedCountry, parsePhoneNumberFromString, type CountryCode } from 'libphonenumber-js';

// Catalogue captured from the audited public form on 2 January 2027.
// Availability and INR prices are authoritative on the server; client totals are previews.
export interface RegistrationProduct {
  id: string; category: string; name: string; price: number; token: number;
  mode: string; available: boolean; session: string; startDate: string; endDate: string; havan: number;
  sessions?: RegistrationSession[];
}
export interface RegistrationSession { id: string; label: string; startDate: string; endDate: string; available: boolean; }
export const REGISTRATION_PRODUCTS: RegistrationProduct[] = [
  {
    "id": "chakra-1",
    "category": "Chakra Meditation",
    "name": "Chakra Meditation - Level 1",
    "price": 20000,
    "token": 5000,
    "mode": "In-person",
    "available": true,
    "session": "Chakra Meditation Level 1 - 14 to 18 Feb 2027 - Shiva Science Ashram",
    "startDate": "2027-02-14",
    "endDate": "2027-02-18",
    "havan": 0
  },
  {
    "id": "chakra-2",
    "category": "Chakra Meditation",
    "name": "Chakra Meditation - Level 2",
    "price": 21500,
    "token": 5000,
    "mode": "In-person",
    "available": true,
    "session": "Chakra Meditation Level 2 - 19 to 23 Feb 2027 - Shiva Science Ashram",
    "startDate": "2027-02-19",
    "endDate": "2027-02-23",
    "havan": 0
  },
  {
    "id": "chakra-3",
    "category": "Chakra Meditation",
    "name": "Chakra Meditation - Level 3",
    "price": 20000,
    "token": 5000,
    "mode": "In-person",
    "available": true,
    "session": "Chakra Meditation Level 3 - 24 to 28 Feb 2027 - Shiva Science Ashram",
    "startDate": "2027-02-24",
    "endDate": "2027-02-28",
    "havan": 0
  },
  {
    "id": "chakra-4",
    "category": "Chakra Meditation",
    "name": "Chakra Meditation - Bundle Levels 1 and 2",
    "price": 41500,
    "token": 10000,
    "mode": "In-person",
    "available": true,
    "session": "Chakra Meditation Bundle Levels 1 and 2 - 14 to 23 Feb 2027 - Shiva Science Ashram",
    "startDate": "2027-02-14",
    "endDate": "2027-02-23",
    "havan": 0
  },
  {
    "id": "chakra-5",
    "category": "Chakra Meditation",
    "name": "Chakra Meditation - Bundle Levels 2 and 3",
    "price": 41500,
    "token": 10000,
    "mode": "In-person",
    "available": true,
    "session": "Chakra Meditation Bundle Levels 2 and 3 - 19 to 28 Feb 2027 - Shiva Science Ashram",
    "startDate": "2027-02-19",
    "endDate": "2027-02-28",
    "havan": 0
  },
  {
    "id": "chakra-6",
    "category": "Chakra Meditation",
    "name": "Chakra Meditation - Bundle All 3 Levels (1-3)",
    "price": 61500,
    "token": 15000,
    "mode": "In-person",
    "available": true,
    "session": "Chakra Meditation Bundle Levels 1, 2 and 3 - 14 to 28 Feb 2027 - Shiva Science Ashram",
    "startDate": "2027-02-14",
    "endDate": "2027-02-28",
    "havan": 0
  },
  {
    "id": "chakra-7",
    "category": "Chakra Meditation",
    "name": "Chakra Meditation - Level 4",
    "price": 20000,
    "token": 5000,
    "mode": "In-person",
    "available": false,
    "session": "",
    "startDate": "",
    "endDate": "",
    "havan": 0
  },
  {
    "id": "chakra-8",
    "category": "Chakra Meditation",
    "name": "Chakra Meditation - Level 5",
    "price": 20000,
    "token": 5000,
    "mode": "In-person",
    "available": false,
    "session": "",
    "startDate": "",
    "endDate": "",
    "havan": 0
  },
  {
    "id": "chakra-9",
    "category": "Chakra Meditation",
    "name": "Chakra Meditation - Level 6",
    "price": 20000,
    "token": 5000,
    "mode": "In-person",
    "available": false,
    "session": "",
    "startDate": "",
    "endDate": "",
    "havan": 0
  },
  {
    "id": "chakra-10",
    "category": "Chakra Meditation",
    "name": "Chakra Meditation - Bundle Levels 4 and 5",
    "price": 40000,
    "token": 10000,
    "mode": "In-person",
    "available": false,
    "session": "",
    "startDate": "",
    "endDate": "",
    "havan": 0
  },
  {
    "id": "chakra-11",
    "category": "Chakra Meditation",
    "name": "Chakra Meditation - Bundle Levels 5 and 6",
    "price": 40000,
    "token": 10000,
    "mode": "In-person",
    "available": false,
    "session": "",
    "startDate": "",
    "endDate": "",
    "havan": 0
  },
  {
    "id": "chakra-12",
    "category": "Chakra Meditation",
    "name": "Chakra Meditation - Bundle All 3 Levels (4-6)",
    "price": 60000,
    "token": 15000,
    "mode": "In-person",
    "available": false,
    "session": "",
    "startDate": "",
    "endDate": "",
    "havan": 0
  },
  {
    "id": "chakra-13",
    "category": "Chakra Meditation",
    "name": "Chakra Meditation - Level 7",
    "price": 20000,
    "token": 5000,
    "mode": "In-person",
    "available": true,
    "session": "Advanced Chakra Meditation Levels 7-9 - 8 to 22 Mar 2027 - Shiva Science Ashram",
    "startDate": "2027-03-08",
    "endDate": "2027-03-22",
    "havan": 0
  },
  {
    "id": "chakra-14",
    "category": "Chakra Meditation",
    "name": "Chakra Meditation - Level 8",
    "price": 20000,
    "token": 5000,
    "mode": "In-person",
    "available": true,
    "session": "Advanced Chakra Meditation Levels 7-9 - 8 to 22 Mar 2027 - Shiva Science Ashram",
    "startDate": "2027-03-08",
    "endDate": "2027-03-22",
    "havan": 0
  },
  {
    "id": "chakra-15",
    "category": "Chakra Meditation",
    "name": "Chakra Meditation - Level 9",
    "price": 20000,
    "token": 5000,
    "mode": "In-person",
    "available": true,
    "session": "Advanced Chakra Meditation Levels 7-9 - 8 to 22 Mar 2027 - Shiva Science Ashram",
    "startDate": "2027-03-08",
    "endDate": "2027-03-22",
    "havan": 0
  },
  {
    "id": "chakra-16",
    "category": "Chakra Meditation",
    "name": "Chakra Meditation - Bundle Levels 7 and 8",
    "price": 40000,
    "token": 10000,
    "mode": "In-person",
    "available": true,
    "session": "Advanced Chakra Meditation Levels 7-9 - 8 to 22 Mar 2027 - Shiva Science Ashram",
    "startDate": "2027-03-08",
    "endDate": "2027-03-22",
    "havan": 0
  },
  {
    "id": "chakra-17",
    "category": "Chakra Meditation",
    "name": "Chakra Meditation - Bundle Levels 8 and 9",
    "price": 40000,
    "token": 10000,
    "mode": "In-person",
    "available": true,
    "session": "Advanced Chakra Meditation Levels 7-9 - 8 to 22 Mar 2027 - Shiva Science Ashram",
    "startDate": "2027-03-08",
    "endDate": "2027-03-22",
    "havan": 0
  },
  {
    "id": "chakra-18",
    "category": "Chakra Meditation",
    "name": "Chakra Meditation - Bundle All 3 Levels (7-9)",
    "price": 60000,
    "token": 15000,
    "mode": "In-person",
    "available": true,
    "session": "Advanced Chakra Meditation Levels 7-9 - 8 to 22 Mar 2027 - Shiva Science Ashram",
    "startDate": "2027-03-08",
    "endDate": "2027-03-22",
    "havan": 0
  },
  {
    "id": "healing-1",
    "category": "Healing Sessions",
    "name": "Heart, Lungs and BP Healing",
    "price": 0,
    "token": 0,
    "mode": "Online",
    "available": false,
    "session": "",
    "startDate": "",
    "endDate": "",
    "havan": 0
  },
  {
    "id": "healing-2",
    "category": "Healing Sessions",
    "name": "Diabetes Healing",
    "price": 0,
    "token": 0,
    "mode": "Online",
    "available": false,
    "session": "",
    "startDate": "",
    "endDate": "",
    "havan": 0
  },
  {
    "id": "healing-3",
    "category": "Healing Sessions",
    "name": "Varicose Veins and Age Reversal",
    "price": 6000,
    "token": 0,
    "mode": "Online",
    "available": true,
    "session": "Varicose Veins and Age Reversal - 2 to 4 Jan 2027 - Online",
    "startDate": "2027-01-02",
    "endDate": "2027-01-04",
    "havan": 0
  },
  {
    "id": "healing-4",
    "category": "Healing Sessions",
    "name": "Skin Healing",
    "price": 0,
    "token": 0,
    "mode": "Online",
    "available": false,
    "session": "",
    "startDate": "",
    "endDate": "",
    "havan": 0
  },
  {
    "id": "healing-5",
    "category": "Healing Sessions",
    "name": "Autoimmune and Immunity",
    "price": 8000,
    "token": 0,
    "mode": "Online",
    "available": true,
    "session": "Autoimmune and Immunity - 7 to 10 Jan 2027 - Online",
    "startDate": "2027-01-07",
    "endDate": "2027-01-10",
    "havan": 0
  },
  {
    "id": "healing-6",
    "category": "Healing Sessions",
    "name": "Kidney Healing",
    "price": 8000,
    "token": 0,
    "mode": "Online",
    "available": true,
    "session": "Kidney Healing - 14 to 17 Jan 2027 - Online",
    "startDate": "2027-01-14",
    "endDate": "2027-01-17",
    "havan": 0
  },
  {
    "id": "healing-7",
    "category": "Healing Sessions",
    "name": "Pain Relief, Spine and Arthritis",
    "price": 0,
    "token": 0,
    "mode": "Online",
    "available": false,
    "session": "",
    "startDate": "",
    "endDate": "",
    "havan": 0
  },
  {
    "id": "healing-8",
    "category": "Healing Sessions",
    "name": "Back Pain, Tailbone and Sciatica",
    "price": 8000,
    "token": 0,
    "mode": "Online",
    "available": true,
    "session": "Back Pain, Tailbone and Sciatica - 4 to 7 Feb 2027 - Online",
    "startDate": "2027-02-04",
    "endDate": "2027-02-07",
    "havan": 0
  },
  {
    "id": "healing-9",
    "category": "Healing Sessions",
    "name": "Prostate and Female Hormones",
    "price": 6000,
    "token": 0,
    "mode": "Online",
    "available": true,
    "session": "Prostate and Female Hormones - 29 to 31 Jan 2027 - Online",
    "startDate": "2027-01-29",
    "endDate": "2027-01-31",
    "havan": 0
  },
  {
    "id": "healing-10",
    "category": "Healing Sessions",
    "name": "Liver and Digestion",
    "price": 0,
    "token": 0,
    "mode": "Online",
    "available": false,
    "session": "",
    "startDate": "",
    "endDate": "",
    "havan": 0
  },
  {
    "id": "healing-11",
    "category": "Healing Sessions",
    "name": "Age Reversal and Immunity",
    "price": 0,
    "token": 0,
    "mode": "Online",
    "available": false,
    "session": "",
    "startDate": "",
    "endDate": "",
    "havan": 0
  },
  {
    "id": "healing-12",
    "category": "Healing Sessions",
    "name": "Ligament and Cartilage Repair",
    "price": 0,
    "token": 0,
    "mode": "Online",
    "available": false,
    "session": "",
    "startDate": "",
    "endDate": "",
    "havan": 0
  },
  {
    "id": "healing-13",
    "category": "Healing Sessions",
    "name": "Stress and Anxiety Healing",
    "price": 10000,
    "token": 0,
    "mode": "Online",
    "available": true,
    "session": "Stress and Anxiety Healing - 22 to 26 Jan 2027 - Online",
    "startDate": "2027-01-22",
    "endDate": "2027-01-26",
    "havan": 0
  },
  {
    "id": "healing-14",
    "category": "Healing Sessions",
    "name": "Cancer Support Healing",
    "price": 0,
    "token": 0,
    "mode": "Online",
    "available": false,
    "session": "",
    "startDate": "",
    "endDate": "",
    "havan": 0
  },
  {
    "id": "healing-15",
    "category": "Healing Sessions",
    "name": "Autism Healing",
    "price": 0,
    "token": 0,
    "mode": "Online",
    "available": false,
    "session": "",
    "startDate": "",
    "endDate": "",
    "havan": 0
  },
  {
    "id": "healing-16",
    "category": "Healing Sessions",
    "name": "Group Healing",
    "price": 0,
    "token": 0,
    "mode": "Online",
    "available": false,
    "session": "",
    "startDate": "",
    "endDate": "",
    "havan": 0
  },
  {
    "id": "healing-17",
    "category": "Healing Sessions",
    "name": "Pitru Dosh Nivaran",
    "price": 10000,
    "token": 0,
    "mode": "Online",
    "available": false,
    "session": "Pitru Dosh Nivaran - Next session waitlist - dates to be announced",
    "startDate": "",
    "endDate": "",
    "havan": 2500
  },
  {
    "id": "healing-18",
    "category": "Healing Sessions",
    "name": "Group Meditation",
    "price": 3000,
    "token": 0,
    "mode": "Online",
    "available": true,
    "session": "Group Meditation - Rs 3,000 - Online - Session date: please confirm by reaching us on our WhatsApp",
    "startDate": "",
    "endDate": "",
    "havan": 0
  },
  {
    "id": "divine-1",
    "category": "Divine Session and Consultation",
    "name": "Divine Session",
    "price": 102,
    "token": 0,
    "mode": "Virtual",
    "available": true,
    "session": "Divine Session - Rs 102 - Virtual - Please confirm the next date on our website or reach out to us on our WhatsApp after payment.",
    "startDate": "",
    "endDate": "",
    "havan": 0
  },
  {
    "id": "divine-2",
    "category": "Divine Session and Consultation",
    "name": "Autism - Divine Virtual Session",
    "price": 102,
    "token": 0,
    "mode": "Virtual",
    "available": true,
    "session": "Autism Divine Session - Rs 102 - Virtual - Please confirm the next date on our website or reach out to us on our WhatsApp after payment.",
    "startDate": "",
    "endDate": "",
    "havan": 0
  },
  {
    "id": "divine-3",
    "category": "Divine Session and Consultation",
    "name": "Doctor Consultation",
    "price": 199,
    "token": 0,
    "mode": "Virtual",
    "available": true,
    "session": "Doctor Consultation - Rs 199 - Virtual - Please confirm the next date on our website or reach out to us on our WhatsApp after payment.",
    "startDate": "",
    "endDate": "",
    "havan": 0
  },
  {
    "id": "mahashivratri",
    "category": "Mahashivratri Programme",
    "name": "Mahashivratri Programme",
    "price": 0,
    "token": 0,
    "mode": "In-person",
    "available": true,
    "session": "Mahashivratri Programme - 5 Mar 2027 - In-person - Goa Ashram - SS-EVT-MAHA",
    "startDate": "2027-03-05",
    "endDate": "2027-03-05",
    "havan": 500
  },
  {
    "id": "volunteer",
    "category": "Volunteer",
    "name": "Volunteer application",
    "price": 0,
    "token": 0,
    "mode": "Volunteer",
    "available": true,
    "session": "Volunteer application. Our team will discuss opportunities and availability with you.",
    "startDate": "",
    "endDate": "",
    "havan": 0
  }
];
export const REGISTRATION_CATEGORIES = ['Chakra Meditation', 'Healing Sessions', 'Divine Session and Consultation', 'Mahashivratri Programme', 'Volunteer'];
export const REFERRAL_SOURCES = ['Google Search', 'Instagram', 'Facebook', 'YouTube', 'Friend or Family', 'Word of Mouth', 'Website', 'Other'];
export const VOLUNTEER_SKILLS = ['Teaching', 'Event Management', 'Content Writing', 'Photography', 'Videography', 'Digital Marketing', 'Other'];
export const HEALTH_INTERESTS = ['Stress', 'Kidney', 'Spine', 'Sleep Disorder', 'Female Reproductive', 'Knee Pain', 'Hormonal Imbalance', 'Prostate', 'Digestion', 'Heart and Lung', 'Autism', 'Cancer', 'Age Reversal', 'Blood Pressure', 'Diabetes', 'Joint Pain', 'Skin', 'Varicose Veins', 'Eyes', 'Hair'];
export const SEAT_OPTIONS = ['Meditation chair with back support [Front Section]', 'Sofa [Back Section]'];
export const RELATIONSHIPS = ['Spouse', 'Son', 'Daughter', 'Parent', 'Sibling', 'Friend', 'Other'];
export const GENDERS = ['Male', 'Female', 'Other'];
export const MARITAL_STATUSES = ['Married', 'Single', 'Separated', 'Divorced', 'Widowed'];
export const REGISTRATION_STATUSES = ['pending', 'confirmed', 'attended', 'cancelled', 'archived'] as const;
export type RegistrationStatus = typeof REGISTRATION_STATUSES[number];
export const REGISTRATION_STATUS_LABELS: Record<RegistrationStatus, string> = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  attended: 'Attended',
  cancelled: 'Cancelled',
  archived: 'Archived',
};
export function normalizeRegistrationStatus(raw: string | undefined | null): RegistrationStatus {
  const value = (raw || '').trim().toLowerCase();
  if (value === 'new' || value === 'contacted' || value === 'pending') return 'pending';
  if (value === 'confirmed') return 'confirmed';
  if (value === 'attended') return 'attended';
  if (value === 'closed' || value === 'cancelled') return 'cancelled';
  if (value === 'archived') return 'archived';
  return 'pending';
}
export type PaymentChoice = 'full' | 'token' | 'none';
export interface RegistrationAddress { country: string; state: string; city: string; postalCode: string; address1: string; address2: string; }
export interface RegistrationPhone { phone: string; phoneCountry: string; phoneCode: string; phoneNumber: string; }
export interface RegistrationPerson extends RegistrationAddress, RegistrationPhone {
  firstName: string; middleName: string; lastName: string; email: string; dob: string; gender: string; maritalStatus: string;
  emergencyName: string; emergencyPhone: string;
}
export interface RegistrationDependent extends RegistrationAddress, RegistrationPhone {
  attendeeType: 'minor' | 'adult'; firstName?: string; middleName?: string; lastName?: string; fullName: string; dob: string; relationship: string; email: string;
  guardianContact: boolean; sameAddress: boolean; seat: string;
}
export interface RegistrationSelection { productId: string; sessionId: string; havan: boolean; }
export interface RegistrationInput {
  person: RegistrationPerson; productId: string; selections: RegistrationSelection[]; havan: boolean; seat: string; dependents: RegistrationDependent[];
  moreDependents: boolean; message: string; healthInterests: string[]; volunteerReason: string; volunteerSkills: string[];
  referral: string; registeringFrom: string; paymentChoice: PaymentChoice; bookingConsent: boolean; marketingConsent: boolean;
  termsConsent: boolean; balanceConsent: boolean;
}
export interface RegistrationDocument { key: string; name: string; mime: string; size: number; }
export interface RegistrationRecord {
  id: string; refCode: string; createdAt: string; updatedAt: string; status: RegistrationStatus; adminNotes: string;
  input: RegistrationInput; product: RegistrationProduct; products?: RegistrationProduct[]; totals: ReturnType<typeof registrationTotals>;
  documents: RegistrationDocument[]; paymentStatus: 'not_required' | 'pending';
  zohoLeadId?: string;
  submissionAccessHash?: string;
  source: { page: string; utmSource: string; utmMedium: string; utmCampaign: string };
}
export const emptyAddress = (): RegistrationAddress => ({ country: 'India', state: '', city: '', postalCode: '', address1: '', address2: '' });
export const emptyPhone = (): RegistrationPhone => ({ phone: '', phoneCountry: 'IN', phoneCode: '+91', phoneNumber: '' });
export const emptyDependent = (attendeeType: 'minor' | 'adult' = 'minor'): RegistrationDependent => ({ ...emptyAddress(), ...emptyPhone(), attendeeType, firstName: '', middleName: '', lastName: '', fullName: '', dob: '', relationship: '', email: '', guardianContact: attendeeType === 'minor', sameAddress: true, seat: '' });
export const emptyRegistration = (): RegistrationInput => ({
  person: { ...emptyAddress(), ...emptyPhone(), firstName: '', middleName: '', lastName: '', email: '', dob: '', gender: '', maritalStatus: '', emergencyName: '', emergencyPhone: '' },
  productId: '', selections: [], havan: false, seat: '', dependents: [], moreDependents: false, message: '', healthInterests: [], volunteerReason: '', volunteerSkills: [],
  referral: '', registeringFrom: 'Within India', paymentChoice: 'full', bookingConsent: false, marketingConsent: false, termsConsent: false, balanceConsent: false,
});
export function ageOnDate(dob: string, now = new Date()): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) return -1;
  const d = new Date(`${dob}T00:00:00Z`);
  if (!Number.isFinite(d.getTime()) || d.toISOString().slice(0, 10) !== dob || d > now) return -1;
  let age = now.getUTCFullYear() - d.getUTCFullYear();
  if (now.getUTCMonth() < d.getUTCMonth() || (now.getUTCMonth() === d.getUTCMonth() && now.getUTCDate() < d.getUTCDate())) age--;
  return age;
}
export function productSessions(product: RegistrationProduct): RegistrationSession[] {
  return product.sessions || [{ id: `${product.id}-session`, label: product.session, startDate: product.startDate, endDate: product.endDate, available: product.available }];
}
export function isSessionAvailable(session: RegistrationSession, now = new Date()) {
  const today = now.toISOString().slice(0, 10);
  if (!session.available) return false;
  if (session.startDate && session.startDate <= today) return false;
  if (session.endDate && session.endDate < today) return false;
  return true;
}
export function isProductAvailable(product: RegistrationProduct, now = new Date()) {
  return !/bundle/i.test(product.name) && product.available && productSessions(product).some(s => isSessionAvailable(s, now));
}
export function registrationSelections(input: RegistrationInput): RegistrationSelection[] {
  return input.selections?.length ? input.selections : input.productId ? [{ productId: input.productId, sessionId: `${input.productId}-session`, havan: input.havan }] : [];
}
export function selectedProducts(input: RegistrationInput) {
  return registrationSelections(input).flatMap(s => { const p = REGISTRATION_PRODUCTS.find(p => p.id === s.productId); return p ? [p] : []; });
}
export const hasInPersonProgramme = (input: RegistrationInput) => selectedProducts(input).some(p => p.mode === 'In-person');
export function registrationTotals(input: RegistrationInput, legacyProduct?: RegistrationProduct) {
  const people = 1 + input.dependents.length;
  const selections = registrationSelections(input);
  const lines = selections.flatMap(s => {
    const p = REGISTRATION_PRODUCTS.find(p => p.id === s.productId) || legacyProduct;
    if (!p) return [];
    const session = productSessions(p).find(d => d.id === s.sessionId);
    const havan = s.havan ? p.havan : 0;
    return [{ productId: p.id, name: p.name, session: session?.label || p.session, price: p.price, havan, people, total: (p.price + havan) * people, token: p.token * people }];
  });
  const total = lines.reduce((sum, l) => sum + l.total, 0);
  const token = lines.reduce((sum, l) => sum + (l.token > 0 ? l.token : l.total), 0);
  const tokenAvailable = lines.some(l => l.token > 0) && token > 0 && token < total;
  const due = input.paymentChoice === 'token' && tokenAvailable ? token : total;
  return { people, perPerson: lines.reduce((sum, l) => sum + l.price + l.havan, 0), total, due, balance: total - due, token, tokenAvailable, lines, currency: 'INR' as const };
}
export const moneyInr = (value: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value);
export const personFullName = (p: RegistrationPerson) => [p.firstName, p.middleName, p.lastName].filter(Boolean).join(' ');
export function canonicalPhone(p: RegistrationPhone): string {
  if (!isSupportedCountry(p.phoneCountry)) return '';
  const code = '+' + getCountryCallingCode(p.phoneCountry as CountryCode);
  if (p.phoneCode !== code || !/^[\d ()-]+$/.test(p.phoneNumber)) return '';
  const parsed = parsePhoneNumberFromString(p.phoneNumber, p.phoneCountry as CountryCode);
  return parsed?.isPossible() && parsed.countryCallingCode === code.slice(1) ? parsed.number : '';
}
export type RegistrationErrors = Record<string, string>;
const emailValid = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
export function validateRegistration(input: RegistrationInput, stage?: number, now = new Date()): RegistrationErrors {
  const errors: RegistrationErrors = {};
  const check = (step: number) => stage === undefined || stage === step;
  const required = (key: string, value: string, label: string) => { if (!value.trim()) errors[key] = `${label} is required.`; };
  const address = (prefix: string, a: RegistrationAddress) => {
    for (const [key, label] of [['address1', 'House / street details'], ['city', 'City'], ['state', 'State / province'], ['country', 'Country'], ['postalCode', 'ZIP / postal code']] as const) required(`${prefix}.${key}`, a[key], label);
    if (['india', 'in'].includes(a.country.trim().toLowerCase()) && !/^[1-9]\d{5}$/.test(a.postalCode.trim())) errors[`${prefix}.postalCode`] = 'Enter a valid six-digit Indian PIN code.';
  };
  const p = input.person;
  if (check(0)) {
    required('person.firstName', p.firstName, 'First name');
    if (!emailValid(p.email)) errors['person.email'] = 'Enter a valid email address.';
    if (!canonicalPhone(p)) errors['person.phoneNumber'] = 'Choose a country code and enter a valid phone number.';
    if (ageOnDate(p.dob, now) < 18) errors['person.dob'] = 'You must be 18+ to register. Add anyone under 18 as a minor attendee.';
    if (!GENDERS.includes(p.gender)) errors['person.gender'] = 'Please select your gender.';
    if (!MARITAL_STATUSES.includes(p.maritalStatus)) errors['person.maritalStatus'] = 'Please select your marital status.';
    if (p.emergencyPhone && !/^[+\d ()-]{7,30}$/.test(p.emergencyPhone)) errors['person.emergencyPhone'] = 'Enter a valid emergency phone number.';
    address('person', p);
  }
  const selections = registrationSelections(input), products = selectedProducts(input);
  const volunteer = products.length === 1 && products[0].mode === 'Volunteer';
  if (check(1)) {
    if (!selections.length) errors.selections = 'Choose a programme and at least one product.';
    if (new Set(selections.map(s => s.productId)).size !== selections.length) errors.selections = 'Select each product only once.';
    if (new Set(products.map(p => p.category)).size > 1) errors.selections = 'Choose products from the selected programme.';
    for (const s of selections) {
      const product = REGISTRATION_PRODUCTS.find(p => p.id === s.productId);
      if (!product || !isProductAvailable(product, now)) errors.selections = 'One of the selected products is unavailable. Please choose an available product.';
      else if (!productSessions(product).some(d => d.id === s.sessionId && isSessionAvailable(d, now))) errors[`session.${s.productId}`] = 'Choose an available session date for this product.';
      if (s.havan && !product?.havan) errors.selections = 'Havan is unavailable for this product.';
    }
    if (volunteer && !input.volunteerReason.trim()) errors.volunteerReason = 'Tell us why you would like to volunteer.';
  }
  if (check(2)) {
    if (input.moreDependents || input.dependents.length > 3) errors.dependents = 'For more than three additional attendees, please contact our team.';
    const inPerson = hasInPersonProgramme(input);
    if (inPerson && !SEAT_OPTIONS.includes(input.seat)) errors.seat = 'Choose your seat preference.';
    input.dependents.forEach((d, i) => {
      const key = `dependents.${i}`, age = ageOnDate(d.dob, now);
      required(`${key}.fullName`, d.fullName, 'Full name');
      if (d.attendeeType === 'minor' ? age < 0 || age >= 18 : age < 18) errors[`${key}.dob`] = d.attendeeType === 'minor' ? 'A minor attendee must be younger than 18.' : 'An adult attendee must be 18+.';
      if (!RELATIONSHIPS.includes(d.relationship)) errors[`${key}.relationship`] = 'Choose a relationship.';
      if (!d.guardianContact) {
        if (!emailValid(d.email)) errors[`${key}.email`] = 'Enter a valid email address.';
        if (!canonicalPhone(d)) errors[`${key}.phoneNumber`] = 'Choose a country code and enter a valid phone number.';
      }
      if (inPerson && !SEAT_OPTIONS.includes(d.seat)) errors[`${key}.seat`] = 'Choose a seat preference.';
      if (!d.sameAddress) address(key, d);
    });
    if (volunteer && input.dependents.length) errors.dependents = 'Each volunteer should submit their own application.';
  }
  if (check(3)) {
    if (input.referral && !REFERRAL_SOURCES.includes(input.referral)) errors.referral = 'Choose a valid option.';
    if (!['Within India', 'Outside India'].includes(input.registeringFrom)) errors.registeringFrom = 'Choose where you are registering from.';
    const totals = registrationTotals(input);
    const choices = volunteer || totals.total === 0 ? ['none'] : totals.tokenAvailable ? ['full', 'token'] : ['full'];
    if (!choices.includes(input.paymentChoice)) errors.paymentChoice = 'Choose token or full payment from the available online options.';
    if (!input.bookingConsent) errors.bookingConsent = 'Consent to booking-related contact is required.';
    if (!input.termsConsent) errors.termsConsent = 'Please accept the terms, privacy and refund policies.';
    if (input.paymentChoice === 'token' && !input.balanceConsent) errors.balanceConsent = 'Please agree to pay the remaining balance before your programme.';
  }
  return errors;
}
export function parseRegistration(value: unknown): RegistrationInput {
  const object = (v: unknown): Record<string, unknown> => { if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error('Invalid registration details.'); return v as Record<string, unknown>; };
  const text = (o: Record<string, unknown>, key: string, max = 200): string => { const v = o[key]; if (v === undefined) return ''; if (typeof v !== 'string' || v.length > max) throw new Error(`Invalid ${key}.`); return v.trim(); };
  const bool = (o: Record<string, unknown>, key: string) => { if (o[key] !== undefined && typeof o[key] !== 'boolean') throw new Error(`Invalid ${key}.`); return o[key] === true; };
  const list = (o: Record<string, unknown>, key: string, allowed: string[]) => { const v = o[key] ?? []; if (!Array.isArray(v) || v.length > allowed.length || v.some(x => typeof x !== 'string' || !allowed.includes(x))) throw new Error(`Invalid ${key}.`); return [...new Set(v)] as string[]; };
  const addr = (o: Record<string, unknown>): RegistrationAddress => ({ country: text(o, 'country'), state: text(o, 'state'), city: text(o, 'city'), postalCode: text(o, 'postalCode', 20), address1: text(o, 'address1', 300), address2: text(o, 'address2', 300) });
  const phone = (o: Record<string, unknown>): RegistrationPhone => ({ phone: '', phoneCountry: text(o, 'phoneCountry', 2), phoneCode: text(o, 'phoneCode', 5), phoneNumber: text(o, 'phoneNumber', 25) });
  const o = object(value), p = object(o.person), deps = o.dependents ?? [], selections = o.selections ?? [];
  if (!Array.isArray(deps) || deps.length > 3) throw new Error('A maximum of three additional attendees can register with you.');
  if (!Array.isArray(selections) || selections.length > 18) throw new Error('Invalid product selection.');
  return {
    person: { ...addr(p), ...phone(p), firstName: text(p, 'firstName', 100), middleName: text(p, 'middleName', 100), lastName: text(p, 'lastName', 100), email: text(p, 'email', 254), dob: text(p, 'dob', 10), gender: text(p, 'gender', 40), maritalStatus: text(p, 'maritalStatus', 40), emergencyName: text(p, 'emergencyName'), emergencyPhone: text(p, 'emergencyPhone', 30) },
    productId: text(o, 'productId', 40), selections: selections.map(value => { const s = object(value); return { productId: text(s, 'productId', 40), sessionId: text(s, 'sessionId', 80), havan: bool(s, 'havan') }; }), havan: bool(o, 'havan'), seat: text(o, 'seat'), moreDependents: bool(o, 'moreDependents'),
    dependents: deps.map(value => { const d = object(value), type = text(d, 'attendeeType', 10); if (!['minor', 'adult'].includes(type)) throw new Error('Choose minor or adult attendee.'); const firstName = text(d, 'firstName', 100), middleName = text(d, 'middleName', 100), lastName = text(d, 'lastName', 100), rawFullName = text(d, 'fullName'); return { ...addr(d), ...phone(d), attendeeType: type as 'minor' | 'adult', firstName, middleName, lastName, fullName: rawFullName || [firstName, middleName, lastName].filter(Boolean).join(' '), dob: text(d, 'dob', 10), relationship: text(d, 'relationship'), email: text(d, 'email', 254), guardianContact: bool(d, 'guardianContact'), sameAddress: bool(d, 'sameAddress'), seat: text(d, 'seat') }; }),
    message: text(o, 'message', 4000), healthInterests: [], volunteerReason: text(o, 'volunteerReason', 4000), volunteerSkills: list(o, 'volunteerSkills', VOLUNTEER_SKILLS),
    referral: text(o, 'referral'), registeringFrom: text(o, 'registeringFrom'), paymentChoice: text(o, 'paymentChoice', 20) as PaymentChoice,
    bookingConsent: bool(o, 'bookingConsent'), marketingConsent: bool(o, 'marketingConsent'), termsConsent: bool(o, 'termsConsent'), balanceConsent: bool(o, 'balanceConsent'),
  };
}
export function normalizeRegistration(input: RegistrationInput): RegistrationInput {
  const inPerson = hasInPersonProgramme(input), selections = registrationSelections(input);
  return { ...input, selections, productId: selections[0]?.productId || '', havan: Boolean(selections[0]?.havan), seat: inPerson ? input.seat : '', healthInterests: [], person: { ...input.person, phone: canonicalPhone(input.person) },
    dependents: input.dependents.map(d => {
      const fullName = [d.firstName, d.middleName, d.lastName].filter(Boolean).join(' ').trim() || d.fullName;
      return {
        ...d,
        fullName,
        ...(d.sameAddress ? { country: input.person.country, state: input.person.state, city: input.person.city, postalCode: input.person.postalCode, address1: input.person.address1, address2: input.person.address2 } : {}),
        ...(d.guardianContact ? { email: input.person.email, phone: canonicalPhone(input.person), phoneCountry: input.person.phoneCountry, phoneCode: input.person.phoneCode, phoneNumber: input.person.phoneNumber } : { phone: canonicalPhone(d) }),
        seat: inPerson ? d.seat : '',
      };
    }),
  };
}
