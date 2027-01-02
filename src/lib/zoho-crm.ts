import { moneyInr, personFullName, registrationSelections, type RegistrationRecord } from '@/lib/registration';

export interface ZohoSyncResult {
  ok: boolean;
  skipped?: boolean;
  leadId?: string;
  error?: string;
}

interface ZohoTokenResponse {
  access_token?: string;
  api_domain?: string;
  expires_in?: number;
  error?: string;
}

interface ZohoCreateResponse {
  data?: Array<{
    code?: string;
    status?: string;
    message?: string;
    details?: { id?: string; api_name?: string; expected_data_type?: string };
  }>;
  code?: string;
  message?: string;
}

interface CachedToken {
  accessToken: string;
  apiDomain: string;
  expiresAt: number;
}

const DEFAULT_ACCOUNTS_URL = 'https://accounts.zoho.in';
const DEFAULT_API_BASE = 'https://www.zohoapis.in';
const DEFAULT_MODULE = 'Leads';
const REQUEST_TIMEOUT_MS = 8000;

let cachedToken: CachedToken | null = null;

function getZohoConfig() {
  const clientId = process.env.ZOHO_CLIENT_ID?.trim() ?? '';
  const clientSecret = process.env.ZOHO_CLIENT_SECRET?.trim() ?? '';
  const refreshToken = process.env.ZOHO_REFRESH_TOKEN?.trim() ?? '';
  const accountsUrl = (process.env.ZOHO_ACCOUNTS_URL?.trim() || DEFAULT_ACCOUNTS_URL).replace(/\/+$/, '');
  const apiBase = (process.env.ZOHO_API_BASE?.trim() || '').replace(/\/+$/, '');
  const leadsModule = process.env.ZOHO_LEADS_MODULE?.trim() || DEFAULT_MODULE;

  return { clientId, clientSecret, refreshToken, accountsUrl, apiBase, leadsModule };
}

export function isZohoCrmConfigured(): boolean {
  const { clientId, clientSecret, refreshToken } = getZohoConfig();
  return Boolean(clientId && clientSecret && refreshToken);
}

const clip = (value: string | undefined | null, max: number): string =>
  (value ?? '').trim().slice(0, max);

async function getAccessToken(forceRefresh = false): Promise<CachedToken> {
  if (!forceRefresh && cachedToken && Date.now() < cachedToken.expiresAt) {
    return cachedToken;
  }

  const { clientId, clientSecret, refreshToken, accountsUrl, apiBase } = getZohoConfig();
  if (!clientId || !clientSecret || !refreshToken) {
    throw new Error('Zoho CRM OAuth credentials are not configured.');
  }

  const body = new URLSearchParams({
    refresh_token: refreshToken,
    client_id: clientId,
    client_secret: clientSecret,
    grant_type: 'refresh_token',
  });

  const response = await fetch(`${accountsUrl}/oauth/v2/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  const data = (await response.json().catch(() => ({}))) as ZohoTokenResponse;
  if (!response.ok || !data.access_token) {
    throw new Error(
      `Zoho OAuth token refresh failed (${response.status}): ${data.error || 'missing access_token'}`,
    );
  }

  const expiresInSeconds = typeof data.expires_in === 'number' && data.expires_in > 120 ? data.expires_in : 3600;
  const resolvedApiDomain = (apiBase || data.api_domain || DEFAULT_API_BASE).replace(/\/+$/, '');

  cachedToken = {
    accessToken: data.access_token,
    apiDomain: resolvedApiDomain,
    expiresAt: Date.now() + (expiresInSeconds - 60) * 1000,
  };

  return cachedToken;
}

function buildDescription(record: RegistrationRecord): string {
  const { input, totals, source, documents } = record;
  const { person } = input;
  const selections = registrationSelections(input);
  const products = record.products?.length ? record.products : [record.product];

  const lines: string[] = [
    `Reference Code: ${record.refCode}`,
    `Submission ID: ${record.id}`,
    `Submitted At: ${record.createdAt}`,
    `Form Status: ${record.status}`,
    `Payment Status: ${record.paymentStatus}`,
    `Payment Choice: ${input.paymentChoice}`,
    '',
    '--- Selected Programme(s) ---',
  ];

  for (const product of products) {
    const selection = selections.find(s => s.productId === product.id);
    const havanLabel = product.havan > 0 ? (selection?.havan ? 'Yes' : 'No') : 'N/A';
    lines.push(
      `• ${product.name} (${product.category} | ${product.mode})`,
      `  Session: ${product.session || 'N/A'}`,
      product.startDate ? `  Dates: ${product.startDate}${product.endDate ? ` to ${product.endDate}` : ''}` : '',
      `  Havan: ${havanLabel}`,
    );
  }

  lines.push(
    '',
    '--- Payment Summary (INR) ---',
    `Attendees: ${totals.people}`,
    `Per Person: ${moneyInr(totals.perPerson)}`,
    `Total: ${moneyInr(totals.total)}`,
    `Due Now: ${moneyInr(totals.due)}`,
    `Balance Remaining: ${moneyInr(totals.balance)}`,
    '',
    '--- Applicant Details ---',
    `Full Name: ${personFullName(person)}`,
    `DOB: ${person.dob || 'N/A'}`,
    `Gender: ${person.gender || 'N/A'}`,
    `Marital Status: ${person.maritalStatus || 'N/A'}`,
    `Registering From: ${input.registeringFrom || 'N/A'}`,
    `Seat Preference: ${input.seat || 'N/A'}`,
    `Emergency Contact: ${person.emergencyName || 'N/A'}${person.emergencyPhone ? ` (${person.emergencyPhone})` : ''}`,
    `Address: ${[person.address1, person.address2, person.city, person.state, person.postalCode, person.country].filter(Boolean).join(', ')}`,
  );

  if (input.dependents.length > 0 || input.moreDependents) {
    lines.push('', '--- Additional Attendees ---');
    input.dependents.forEach((d, idx) => {
      const addressSummary = d.sameAddress
        ? 'Same as primary applicant'
        : [d.address1, d.address2, d.city, d.state, d.postalCode, d.country].filter(Boolean).join(', ');
      lines.push(
        `${idx + 1}. ${d.fullName} (${d.attendeeType}, ${d.relationship})`,
        `   DOB: ${d.dob} | Email: ${d.email || 'Guardian'} | Phone: ${d.phone || 'Guardian'}`,
        d.seat ? `   Seat: ${d.seat}` : '',
        `   Address: ${addressSummary}`,
      );
    });
    if (input.moreDependents) {
      lines.push('Note: Applicant indicated there are more than 3 additional attendees.');
    }
  }

  if (input.healthInterests.length > 0) {
    lines.push('', `Health Interests: ${input.healthInterests.join(', ')}`);
  }

  if (input.volunteerReason || input.volunteerSkills.length > 0) {
    lines.push('', '--- Volunteer Details ---');
    if (input.volunteerSkills.length > 0) lines.push(`Skills: ${input.volunteerSkills.join(', ')}`);
    if (input.volunteerReason) lines.push(`Reason: ${input.volunteerReason}`);
  }

  if (input.message) {
    lines.push('', '--- Message ---', input.message);
  }

  lines.push(
    '',
    '--- Consents & Source ---',
    `Referral: ${input.referral || 'N/A'}`,
    `Booking Consent: ${input.bookingConsent ? 'Yes' : 'No'} | Terms Consent: ${input.termsConsent ? 'Yes' : 'No'} | Balance Consent: ${input.balanceConsent ? 'Yes' : 'No'} | Marketing Consent: ${input.marketingConsent ? 'Yes' : 'No'}`,
    source.utmSource || source.utmMedium || source.utmCampaign
      ? `UTM: source=${source.utmSource || '-'}, medium=${source.utmMedium || '-'}, campaign=${source.utmCampaign || '-'}`
      : `Source Page: ${source.page}`,
  );

  if (documents.length > 0) {
    lines.push('', '--- Uploaded Photo IDs (view in Admin Dashboard) ---');
    for (const doc of documents) {
      lines.push(`• ${doc.key}: ${doc.name} (${Math.max(1, Math.round(doc.size / 1024))} KB)`);
    }
  }

  return clip(lines.filter(Boolean).join('\n'), 32000);
}

export function buildRegistrationLeadPayload(record: RegistrationRecord): Record<string, string> {
  const { person } = record.input;
  const firstName = [person.firstName, person.middleName].filter(Boolean).join(' ');
  const lastName = person.lastName || person.firstName || record.refCode;
  const street = [person.address1, person.address2].filter(Boolean).join(', ');
  const category = record.product.category || 'Shiva Science';

  const payload: Record<string, string> = {
    Company: clip(category, 200),
    First_Name: clip(firstName, 40),
    Last_Name: clip(lastName, 80),
    Email: clip(person.email, 100),
    Phone: clip(person.phone, 30),
    Mobile: clip(person.phone, 30),
    Lead_Source: clip(record.input.referral || record.source.utmSource || 'Website Form', 120),
    Lead_Status: 'Not Contacted',
    Street: clip(street, 250),
    City: clip(person.city, 100),
    State: clip(person.state, 100),
    Zip_Code: clip(person.postalCode, 30),
    Country: clip(person.country, 100),
    Description: buildDescription(record),
  };

  return Object.fromEntries(Object.entries(payload).filter(([, value]) => value !== ''));
}

export async function syncRegistrationToZohoLead(record: RegistrationRecord): Promise<ZohoSyncResult> {
  if (!isZohoCrmConfigured()) {
    return { ok: false, skipped: true, error: 'Zoho CRM credentials are not configured.' };
  }

  const { leadsModule } = getZohoConfig();
  const lead = buildRegistrationLeadPayload(record);

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const token = await getAccessToken(attempt > 0);
      const response = await fetch(`${token.apiDomain}/crm/v6/${encodeURIComponent(leadsModule)}`, {
        method: 'POST',
        headers: {
          Authorization: `Zoho-oauthtoken ${token.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ data: [lead], trigger: ['workflow'] }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });

      if (response.status === 401 && attempt === 0) {
        cachedToken = null;
        continue;
      }

      const payload = (await response.json().catch(() => ({}))) as ZohoCreateResponse;
      const item = payload.data?.[0];

      if (response.ok && item?.status === 'success' && item.details?.id) {
        return { ok: true, leadId: item.details.id };
      }

      const detailError = item?.message || payload.message || `HTTP ${response.status}`;
      const detailCode = item?.code || payload.code;
      const extra = item?.details?.api_name ? ` (field: ${item.details.api_name})` : '';
      return {
        ok: false,
        error: `Zoho CRM rejected lead${detailCode ? ` [${detailCode}]` : ''}: ${detailError}${extra}`,
      };
    } catch (error) {
      if (attempt === 0) {
        cachedToken = null;
      }
      return {
        ok: false,
        error: error instanceof Error ? error.message : 'Unknown Zoho CRM error',
      };
    }
  }

  return { ok: false, error: 'Failed to authenticate with Zoho CRM.' };
}
