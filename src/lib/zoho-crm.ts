import { moneyInr, personFullName, registrationSelections, type RegistrationRecord, type RegistrationStatus } from '@/lib/registration';

export interface ZohoSyncResult {
  ok: boolean;
  skipped?: boolean;
  leadId?: string;
  error?: string;
}

export interface ZohoLeadSummary {
  id: string;
  refCode: string;
  leadStatus: string;
  modifiedTime: string;
}

const APP_TO_ZOHO_STATUS: Record<RegistrationStatus, string> = {
  pending: 'Not Contacted',
  confirmed: 'Pre-Qualified',
  attended: 'Qualified',
  cancelled: 'Not Qualified',
  archived: 'Junk Lead',
};

const ZOHO_TO_APP_STATUS: Record<string, RegistrationStatus> = {
  'not contacted': 'pending',
  'attempted to contact': 'pending',
  'contact in future': 'pending',
  contacted: 'pending',
  'pre-qualified': 'confirmed',
  qualified: 'attended',
  'not qualified': 'cancelled',
  'lost lead': 'cancelled',
  'junk lead': 'archived',
};

export function mapStatusToZoho(status: RegistrationStatus): string {
  return APP_TO_ZOHO_STATUS[status] || 'Not Contacted';
}

export function mapZohoToStatus(zohoStatus: string | undefined | null): RegistrationStatus | null {
  if (!zohoStatus) return null;
  return ZOHO_TO_APP_STATUS[zohoStatus.trim().toLowerCase()] ?? null;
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
  const useCustomFields = /^(1|true|yes)$/i.test(process.env.ZOHO_USE_CUSTOM_FIELDS?.trim() ?? '');

  return { clientId, clientSecret, refreshToken, accountsUrl, apiBase, leadsModule, useCustomFields };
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

function formatDependents(record: RegistrationRecord): string {
  const { dependents, moreDependents } = record.input;
  if (dependents.length === 0 && !moreDependents) return '';

  const items = dependents.map((d, idx) => {
    const addressSummary = d.sameAddress
      ? 'Same as primary applicant'
      : [d.address1, d.address2, d.city, d.state, d.postalCode, d.country].filter(Boolean).join(', ');
    const details = [
      `${idx + 1}. ${d.fullName} (${d.attendeeType}, ${d.relationship})`,
      `   DOB: ${d.dob} | Email: ${d.email || 'Guardian'} | Phone: ${d.phone || 'Guardian'}`,
    ];
    if (d.seat) details.push(`   Seat: ${d.seat}`);
    details.push(`   Address: ${addressSummary}`);
    return details.join('\n');
  });

  if (moreDependents) {
    items.push('Note: Applicant indicated there are more than 3 additional attendees.');
  }

  return items.join('\n\n');
}

function formatUploadedIds(record: RegistrationRecord): string {
  if (record.documents.length === 0) return '';
  return record.documents
    .map(doc => `• ${doc.key}: ${doc.name} (${Math.max(1, Math.round(doc.size / 1024))} KB)`)
    .join('\n');
}

function formatConsents(record: RegistrationRecord): string {
  const { input } = record;
  return [
    `Booking: ${input.bookingConsent ? 'Yes' : 'No'}`,
    `Terms: ${input.termsConsent ? 'Yes' : 'No'}`,
    `Balance: ${input.balanceConsent ? 'Yes' : 'No'}`,
    `Marketing: ${input.marketingConsent ? 'Yes' : 'No'}`,
  ].join(' | ');
}

function buildDescription(record: RegistrationRecord): string {
  const { input, totals, source } = record;
  const { person } = input;
  const selections = registrationSelections(input);
  const products = record.products?.length ? record.products : [record.product];
  const sections: string[] = [];

  sections.push(
    [
      'REGISTRATION SUMMARY',
      `Reference Code: ${record.refCode}`,
      `Submission ID: ${record.id}`,
      `Submitted At: ${record.createdAt}`,
      `Form Status: ${record.status}`,
      `Payment Status: ${record.paymentStatus}`,
      `Payment Choice: ${input.paymentChoice}`,
    ].join('\n'),
  );

  const programmeLines = ['SELECTED PROGRAMME(S)'];
  for (const product of products) {
    const selection = selections.find(s => s.productId === product.id);
    const havanLabel = product.havan > 0 ? (selection?.havan ? 'Yes' : 'No') : 'N/A';
    programmeLines.push(`• ${product.name} (${product.category} | ${product.mode})`);
    programmeLines.push(`  Session: ${product.session || 'N/A'}`);
    if (product.startDate) {
      programmeLines.push(`  Dates: ${product.startDate}${product.endDate ? ` to ${product.endDate}` : ''}`);
    }
    programmeLines.push(`  Havan: ${havanLabel}`);
  }
  sections.push(programmeLines.join('\n'));

  sections.push(
    [
      'PAYMENT SUMMARY (INR)',
      `Attendees: ${totals.people}`,
      `Per Person: ${moneyInr(totals.perPerson)}`,
      `Total: ${moneyInr(totals.total)}`,
      `Due Now: ${moneyInr(totals.due)}`,
      `Balance Remaining: ${moneyInr(totals.balance)}`,
    ].join('\n'),
  );

  sections.push(
    [
      'APPLICANT DETAILS',
      `Full Name: ${personFullName(person)}`,
      `DOB: ${person.dob || 'N/A'}`,
      `Gender: ${person.gender || 'N/A'}`,
      `Marital Status: ${person.maritalStatus || 'N/A'}`,
      `Registering From: ${input.registeringFrom || 'N/A'}`,
      `Seat Preference: ${input.seat || 'N/A'}`,
      `Emergency Contact: ${person.emergencyName || 'N/A'}${person.emergencyPhone ? ` (${person.emergencyPhone})` : ''}`,
      `Address: ${[person.address1, person.address2, person.city, person.state, person.postalCode, person.country].filter(Boolean).join(', ')}`,
    ].join('\n'),
  );

  const dependentsText = formatDependents(record);
  if (dependentsText) {
    sections.push(`ADDITIONAL ATTENDEES\n${dependentsText}`);
  }

  if (input.healthInterests.length > 0) {
    sections.push(`HEALTH INTERESTS\n${input.healthInterests.join(', ')}`);
  }

  if (input.volunteerReason || input.volunteerSkills.length > 0) {
    const volLines = ['VOLUNTEER DETAILS'];
    if (input.volunteerSkills.length > 0) volLines.push(`Skills: ${input.volunteerSkills.join(', ')}`);
    if (input.volunteerReason) volLines.push(`Reason: ${input.volunteerReason}`);
    sections.push(volLines.join('\n'));
  }

  if (input.message) {
    sections.push(`MESSAGE\n${input.message}`);
  }

  sections.push(
    [
      'CONSENTS & SOURCE',
      `Referral: ${input.referral || 'N/A'}`,
      `Consents: ${formatConsents(record)}`,
      source.utmSource || source.utmMedium || source.utmCampaign
        ? `UTM: source=${source.utmSource || '-'}, medium=${source.utmMedium || '-'}, campaign=${source.utmCampaign || '-'}`
        : `Source Page: ${source.page}`,
    ].join('\n'),
  );

  const uploadedIdsText = formatUploadedIds(record);
  if (uploadedIdsText) {
    sections.push(`UPLOADED PHOTO IDs (view in Admin Dashboard)\n${uploadedIdsText}`);
  }

  return clip(sections.join('\n\n'), 32000);
}

function buildAdditionalDescription(record: RegistrationRecord): string {
  const { input, source } = record;
  const { person } = input;
  const products = record.products?.length ? record.products : [record.product];
  const sections: string[] = [];

  const sessionLines = products
    .filter(p => p.session)
    .map(p => `• ${p.name}: ${p.session}`);
  if (sessionLines.length > 0) {
    sections.push(`SESSION DETAILS\n${sessionLines.join('\n')}`);
  }

  const extraApplicant: string[] = [];
  if (input.seat) extraApplicant.push(`Seat Preference: ${input.seat}`);
  if (person.emergencyName || person.emergencyPhone) {
    extraApplicant.push(`Emergency Contact: ${person.emergencyName || 'N/A'}${person.emergencyPhone ? ` (${person.emergencyPhone})` : ''}`);
  }
  if (extraApplicant.length > 0) {
    sections.push(`SEAT & EMERGENCY CONTACT\n${extraApplicant.join('\n')}`);
  }

  const dependentsText = formatDependents(record);
  if (dependentsText) {
    sections.push(`ADDITIONAL ATTENDEES\n${dependentsText}`);
  }

  if (input.volunteerReason || input.volunteerSkills.length > 0) {
    const volLines = ['VOLUNTEER DETAILS'];
    if (input.volunteerSkills.length > 0) volLines.push(`Skills: ${input.volunteerSkills.join(', ')}`);
    if (input.volunteerReason) volLines.push(`Reason: ${input.volunteerReason}`);
    sections.push(volLines.join('\n'));
  }

  if (input.message) {
    sections.push(`APPLICANT MESSAGE\n${input.message}`);
  }

  const metaLines = [
    `Consents: ${formatConsents(record)}`,
    source.utmSource || source.utmMedium || source.utmCampaign
      ? `UTM: source=${source.utmSource || '-'}, medium=${source.utmMedium || '-'}, campaign=${source.utmCampaign || '-'}`
      : `Source Page: ${source.page}`,
  ];
  sections.push(`CONSENTS & SOURCE\n${metaLines.join('\n')}`);

  const uploadedIdsText = formatUploadedIds(record);
  if (uploadedIdsText) {
    sections.push(`UPLOADED PHOTO IDs (view in Admin Dashboard)\n${uploadedIdsText}`);
  }

  return clip(sections.join('\n\n'), 32000);
}

const isIsoDate = (value: string | undefined): boolean => /^\d{4}-\d{2}-\d{2}$/.test(value ?? '');

export function buildRegistrationLeadPayload(
  record: RegistrationRecord,
  options?: { useCustomFields?: boolean },
): Record<string, string | number> {
  const { person } = record.input;
  const selections = registrationSelections(record.input);
  const products = record.products?.length ? record.products : [record.product];
  const primaryProduct = products[0];
  const primarySelection = selections.find(s => s.productId === primaryProduct.id);
  const firstName = [person.firstName, person.middleName].filter(Boolean).join(' ');
  const lastName = person.lastName || person.firstName || record.refCode;
  const street = [person.address1, person.address2].filter(Boolean).join(', ');
  const category = primaryProduct.category || 'Shiva Science';
  const useCustomFields = options?.useCustomFields ?? getZohoConfig().useCustomFields;

  const payload: Record<string, string | number> = {
    Company: clip(category, 200),
    First_Name: clip(firstName, 40),
    Last_Name: clip(lastName, 80),
    Email: clip(person.email, 100),
    Phone: clip(person.phone, 30),
    Mobile: clip(person.phone, 30),
    Lead_Source: clip(record.input.referral || record.source.utmSource || 'Website Form', 120),
    Lead_Status: mapStatusToZoho(record.status),
    Street: clip(street, 250),
    City: clip(person.city, 100),
    State: clip(person.state, 100),
    Zip_Code: clip(person.postalCode, 30),
    Country: clip(person.country, 100),
    Description: useCustomFields ? buildAdditionalDescription(record) : buildDescription(record),
  };

  if (useCustomFields) {
    const customFields: Record<string, string | number> = {
      Reference_Code: clip(record.refCode, 50),
      Programme_Category: clip(category, 100),
      Programme_Name: clip(products.map(p => p.name).join(', '), 255),
      Programme_Mode: clip(primaryProduct.mode, 50),
      Havan_Selected: primaryProduct.havan > 0 ? (primarySelection?.havan ? 'Yes' : 'No') : 'N/A',
      Payment_Status: clip(record.paymentStatus, 40),
      Payment_Choice: clip(record.input.paymentChoice, 40),
      Attendees_Count: record.totals.people,
      Total_Amount_INR: record.totals.total,
      Due_Amount_INR: record.totals.due,
      Balance_Amount_INR: record.totals.balance,
      Gender: clip(person.gender, 40),
      Marital_Status: clip(person.maritalStatus, 40),
      Registering_From: clip(record.input.registeringFrom, 50),
    };

    if (isIsoDate(person.dob)) customFields.Date_of_Birth = person.dob;
    if (isIsoDate(primaryProduct.startDate)) customFields.Start_Date = primaryProduct.startDate;
    if (isIsoDate(primaryProduct.endDate)) customFields.End_Date = primaryProduct.endDate;

    Object.assign(payload, customFields);
  }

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

async function zohoRequest(path: string, init: RequestInit = {}): Promise<Response> {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const token = await getAccessToken(attempt > 0);
    const response = await fetch(`${token.apiDomain}${path}`, {
      ...init,
      headers: {
        Authorization: `Zoho-oauthtoken ${token.accessToken}`,
        ...(init.headers || {}),
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (response.status === 401 && attempt === 0) {
      cachedToken = null;
      continue;
    }
    return response;
  }
  throw new Error('Failed to authenticate with Zoho CRM.');
}

export async function findZohoLeadIdByRefCode(refCode: string): Promise<string | null> {
  if (!isZohoCrmConfigured() || !refCode.trim()) return null;
  const { leadsModule } = getZohoConfig();
  const criteria = `(Reference_Code:equals:${refCode.trim()})`;
  const response = await zohoRequest(
    `/crm/v6/${encodeURIComponent(leadsModule)}/search?criteria=${encodeURIComponent(criteria)}`,
  );
  if (response.status === 204) return null;
  const data = (await response.json().catch(() => ({}))) as { data?: Array<{ id?: string }> };
  return response.ok ? data.data?.[0]?.id ?? null : null;
}

export async function updateZohoLeadStatus(record: RegistrationRecord): Promise<ZohoSyncResult> {
  if (!isZohoCrmConfigured()) {
    return { ok: false, skipped: true, error: 'Zoho CRM credentials are not configured.' };
  }
  const { leadsModule } = getZohoConfig();
  try {
    const leadId = record.zohoLeadId || (await findZohoLeadIdByRefCode(record.refCode));
    if (!leadId) {
      return { ok: false, skipped: true, error: `No Zoho Lead found for ${record.refCode}.` };
    }
    const response = await zohoRequest(`/crm/v6/${encodeURIComponent(leadsModule)}/${encodeURIComponent(leadId)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        data: [{ Lead_Status: mapStatusToZoho(record.status) }],
        trigger: [],
      }),
    });
    const payload = (await response.json().catch(() => ({}))) as ZohoCreateResponse;
    const item = payload.data?.[0];
    if (response.ok && item?.status === 'success') {
      return { ok: true, leadId };
    }
    const detailError = item?.message || payload.message || `HTTP ${response.status}`;
    return { ok: false, error: `Zoho status update failed: ${detailError}` };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Unknown Zoho CRM error' };
  }
}

export async function fetchZohoLeadsForSync(): Promise<ZohoLeadSummary[]> {
  if (!isZohoCrmConfigured()) return [];
  const { leadsModule, useCustomFields } = getZohoConfig();
  const fields = useCustomFields
    ? 'id,Reference_Code,Lead_Status,Modified_Time'
    : 'id,Lead_Status,Modified_Time';
  const leads: ZohoLeadSummary[] = [];
  let pageToken: string | undefined;

  for (let page = 0; page < 5; page += 1) {
    const qs = new URLSearchParams({ fields, per_page: '200' });
    if (pageToken) qs.set('page_token', pageToken);
    const response = await zohoRequest(`/crm/v6/${encodeURIComponent(leadsModule)}?${qs.toString()}`);
    if (response.status === 204) break;
    const data = (await response.json().catch(() => ({}))) as {
      data?: Array<{ id?: string; Reference_Code?: string; Lead_Status?: string; Modified_Time?: string }>;
      info?: { more_records?: boolean; next_page_token?: string };
    };
    if (!response.ok) {
      throw new Error(`Failed to fetch Zoho Leads (${response.status}).`);
    }
    for (const row of data.data ?? []) {
      if (row.id && row.Lead_Status) {
        leads.push({
          id: row.id,
          refCode: (row.Reference_Code ?? '').trim(),
          leadStatus: row.Lead_Status,
          modifiedTime: row.Modified_Time ?? '',
        });
      }
    }
    if (!data.info?.more_records || !data.info.next_page_token) break;
    pageToken = data.info.next_page_token;
  }

  return leads;
}
