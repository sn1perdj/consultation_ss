import type { EventCategory, EventRecord } from '@/lib/events-types';
import type { RegistrationProduct } from '@/lib/registration';

const SHORT_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function productToEventCategory(product: RegistrationProduct): EventCategory | null {
  if (product.category === 'Chakra Meditation') return 'meditation';
  if (product.category === 'Healing Sessions') return 'healing';
  if (product.category === 'Divine Session and Consultation') return 'divine';
  if (product.category === 'Mahashivratri Programme') return 'divine';
  return null;
}

const PRODUCT_KEYWORDS: Record<string, string[]> = {
  'healing-1': ['heart', 'lungs', 'bp', 'blood pressure'],
  'healing-2': ['diabetes'],
  'healing-3': ['varicose'],
  'healing-4': ['skin'],
  'healing-5': ['autoimmune'],
  'healing-6': ['kidney'],
  'healing-7': ['arthritis', 'pain relief', 'spine'],
  'healing-8': ['tailbone', 'sciatica', 'back pain'],
  'healing-9': ['prostate'],
  'healing-10': ['liver', 'digestion'],
  'healing-11': ['age reversal and immunity'],
  'healing-12': ['ligament', 'cartilage'],
  'healing-13': ['stress and anxiety', 'stress'],
  'healing-14': ['cancer'],
  'healing-15': ['autism'],
  'healing-16': ['group healing'],
  'healing-17': ['pitru dosh'],
  'healing-18': ['group meditation'],
  'divine-1': ['divine session'],
  'divine-2': ['autism'],
  'divine-3': ['doctor consultation'],
  mahashivratri: ['mahashivratri'],
};

function matchesProduct(product: RegistrationProduct, event: EventRecord): boolean {
  const expectedCategory = productToEventCategory(product);
  if (expectedCategory && event.category !== expectedCategory) return false;

  const pName = normalizeText(product.name);
  const eTitle = normalizeText(event.title);
  const eId = normalizeText(event.id);

  // Chakra Meditation levels must match exact level numbers or senior sadhak 7-9 event.
  if (product.category === 'Chakra Meditation') {
    const levelMatch = pName.match(/level (\d+)/);
    if (!levelMatch) return false;
    const level = Number(levelMatch[1]);
    if (level >= 7 && level <= 9) {
      return (
        eTitle.includes('advanced chakra') ||
        eTitle.includes('senior sadhak') ||
        new RegExp(`\\blevel\\s*${level}\\b`).test(eTitle) ||
        eTitle.includes('levels 7 9') ||
        eTitle.includes('levels 7')
      );
    }
    return (
      new RegExp(`\\blevel\\s*${level}\\b`).test(eTitle) ||
      new RegExp(`\\blevel\\s*${level}\\b`).test(eId)
    );
  }

  // Exact normalized title match always wins first.
  if (eTitle === pName) return true;

  // Prevent Divine Session from accidentally matching Autism Divine Session.
  if (product.id === 'divine-1' && eTitle.includes('autism')) return false;

  // Prevent Diabetes Healing from blindly matching Digestion & Diabetes unless exact check fails?
  // Allow keyword matching with preference scoring in findMatchingEvent.
  const keywords = PRODUCT_KEYWORDS[product.id];
  if (keywords) {
    if (product.id === 'healing-7' && (eTitle.includes('sciatica') || eTitle.includes('tailbone'))) {
      return false;
    }
    return keywords.some(kw => eTitle.includes(normalizeText(kw)) || eId.includes(normalizeText(kw)));
  }

  return eTitle.includes(pName) || pName.includes(eTitle);
}

function matchScore(product: RegistrationProduct, event: EventRecord): number {
  const pName = normalizeText(product.name);
  const eTitle = normalizeText(event.title);
  if (eTitle === pName) return 100;
  if (eTitle.startsWith(pName) || pName.startsWith(eTitle)) return 80;
  if (product.id === 'healing-2' && eTitle.includes('digestion')) return 40;
  return 60;
}

/**
 * Returns the best upcoming published backend event matching a registration product.
 */
export function findMatchingEvent(
  product: RegistrationProduct,
  events: EventRecord[],
  now = new Date(),
): EventRecord | null {
  if (product.mode === 'Volunteer' || !events.length) return null;
  const today = now.toISOString().slice(0, 10);
  const candidates = events
    .filter(ev => ev.status === 'published' && (!ev.startDate || ev.startDate > today))
    .filter(ev => matchesProduct(product, ev))
    .sort((a, b) => {
      const scoreDiff = matchScore(product, b) - matchScore(product, a);
      if (scoreDiff !== 0) return scoreDiff;
      return a.startDate.localeCompare(b.startDate);
    });

  return candidates[0] ?? null;
}

/**
 * Formats an event date range compactly for cards and summaries (e.g. "14 – 18 Feb 2027").
 */
export function formatRegistrationEventDate(startDate: string, endDate: string): string {
  const s = /^(\d{4})-(\d{2})-(\d{2})$/.exec(startDate);
  const e = /^(\d{4})-(\d{2})-(\d{2})$/.exec(endDate || startDate);
  if (!s || !e) return startDate;

  const sy = s[1];
  const sm = SHORT_MONTHS[Number(s[2]) - 1] ?? '';
  const sd = Number(s[3]);
  const ey = e[1];
  const em = SHORT_MONTHS[Number(e[2]) - 1] ?? '';
  const ed = Number(e[3]);

  if (startDate === endDate || !endDate) {
    return `${sd} ${sm} ${sy}`.trim();
  }
  if (sy === ey && s[2] === e[2]) {
    return `${sd} – ${ed} ${sm} ${sy}`.trim();
  }
  if (sy === ey) {
    return `${sd} ${sm} – ${ed} ${em} ${sy}`.trim();
  }
  return `${sd} ${sm} ${sy} – ${ed} ${em} ${ey}`.trim();
}
