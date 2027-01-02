import { personFullName, registrationSelections, type RegistrationRecord, type RegistrationStatus } from '@/lib/registration';
import type { EnquiryRecord, EnquiryStatus } from '@/lib/events-types';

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
  pending: 'Pending',
  confirmed: 'Confirmed',
  attended: 'Attended',
  cancelled: 'Cancelled',
  archived: 'Archived',
};

const ZOHO_TO_APP_STATUS: Record<string, RegistrationStatus> = {
  pending: 'pending',
  confirmed: 'confirmed',
  attended: 'attended',
  cancelled: 'cancelled',
  archived: 'archived',
};

export function mapStatusToZoho(status: RegistrationStatus): string {
  return APP_TO_ZOHO_STATUS[status] || 'Pending';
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
const DEFAULT_MODULE = 'Registration';
const REQUEST_TIMEOUT_MS = 8000;

let cachedToken: CachedToken | null = null;

function getZohoConfig() {
  const clientId = process.env.ZOHO_CLIENT_ID?.trim() ?? '';
  const clientSecret = process.env.ZOHO_CLIENT_SECRET?.trim() ?? '';
  const refreshToken = process.env.ZOHO_REFRESH_TOKEN?.trim() ?? '';
  const accountsUrl = (process.env.ZOHO_ACCOUNTS_URL?.trim() || DEFAULT_ACCOUNTS_URL).replace(/\/+$/, '');
  const apiBase = (process.env.ZOHO_API_BASE?.trim() || '').replace(/\/+$/, '');
  const registrationsModule = process.env.ZOHO_REGISTRATIONS_MODULE?.trim() || DEFAULT_MODULE;

  return { clientId, clientSecret, refreshToken, accountsUrl, apiBase, registrationsModule };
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

const isIsoDate = (value: string | undefined): boolean => /^\d{4}-\d{2}-\d{2}$/.test(value ?? '');

const PAYMENT_CHOICE_LABELS: Record<RegistrationRecord['input']['paymentChoice'], string> = {
  full: 'Full',
  token: 'Token',
  none: 'None',
};

const PAYMENT_STATUS_LABELS: Record<RegistrationRecord['paymentStatus'], string> = {
  pending: 'Pending',
  not_required: 'Not Required',
};

function formatProgrammeNamesForZoho(products: RegistrationRecord['product'][], category: string): string {
  const prefix = `${category} - `;
  return clip(
    products
      .map(p => (p.category === category && p.name.startsWith(prefix) ? p.name.slice(prefix.length) : p.name))
      .join(', '),
    255,
  );
}

export function buildRegistrationLeadPayload(
  record: RegistrationRecord,
): Record<string, string | number | boolean> {
  const { person } = record.input;
  const products = record.products?.length ? record.products : [record.product];
  const primaryProduct = products[0];
  const fullName = personFullName(person) || record.refCode;
  const category = primaryProduct.category || 'Chakra Meditation';

  const payload: Record<string, string | number | boolean> = {
    Name: clip(fullName, 120),
    Email: clip(person.email, 100),
    Phone: clip(person.phone, 30),
    Reference_Code: clip(record.refCode, 60),
    Registration_Status: mapStatusToZoho(record.status),
    Programme_Category: clip(category, 100),
    Programme_Name: formatProgrammeNamesForZoho(products, category),
    Programme_Mode: clip(primaryProduct.mode, 50),
    Total_Amount_INR: record.totals.total,
    Paid_Amount_INR: 0,
    Due_Amount_INR: record.totals.due,
    Balance_Amount_INR: record.totals.total,
    Payment_Choice: PAYMENT_CHOICE_LABELS[record.input.paymentChoice] || 'None',
    Payment_Status: PAYMENT_STATUS_LABELS[record.paymentStatus] || 'Pending',
    Attendees_Count: record.totals.people,
    ID_Docs_Uploaded: record.documents.length > 0,
  };

  if (record.input.seat) payload.Seat_Preference = clip(record.input.seat, 200);
  if (isIsoDate(person.dob)) payload.Date_of_Birth = person.dob;
  if (isIsoDate(primaryProduct.startDate)) payload.Start_Date = primaryProduct.startDate;
  if (isIsoDate(primaryProduct.endDate)) payload.End_Date = primaryProduct.endDate;

  return Object.fromEntries(Object.entries(payload).filter(([, value]) => value !== ''));
}

export async function syncRegistrationToZohoLead(record: RegistrationRecord): Promise<ZohoSyncResult> {
  if (!isZohoCrmConfigured()) {
    return { ok: false, skipped: true, error: 'Zoho CRM credentials are not configured.' };
  }

  const { registrationsModule } = getZohoConfig();
  const payloadRecord = buildRegistrationLeadPayload(record);

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const token = await getAccessToken(attempt > 0);
      const response = await fetch(`${token.apiDomain}/crm/v6/${encodeURIComponent(registrationsModule)}`, {
        method: 'POST',
        headers: {
          Authorization: `Zoho-oauthtoken ${token.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ data: [payloadRecord], trigger: ['workflow'] }),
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
        error: `Zoho CRM rejected registration${detailCode ? ` [${detailCode}]` : ''}: ${detailError}${extra}`,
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

function buildRegistrationNote(record: RegistrationRecord): string {
  const { input, source } = record;
  const { person } = input;
  const selections = registrationSelections(input);
  const products = record.products?.length ? record.products : [record.product];
  const sections: string[] = [];

  const address = [person.address1, person.address2, person.city, person.state, person.postalCode, person.country]
    .filter(Boolean)
    .join(', ');
  if (address) {
    sections.push(`ADDRESS\n${address}`);
  }

  const extraApplicant = [
    person.gender ? `Gender: ${person.gender}` : '',
    person.maritalStatus ? `Marital Status: ${person.maritalStatus}` : '',
    input.registeringFrom ? `Registering From: ${input.registeringFrom}` : '',
    person.emergencyName || person.emergencyPhone
      ? `Emergency Contact: ${person.emergencyName || 'N/A'}${person.emergencyPhone ? ` (${person.emergencyPhone})` : ''}`
      : '',
  ].filter(Boolean);
  if (extraApplicant.length > 0) {
    sections.push(`EXTRA APPLICANT DETAILS\n${extraApplicant.join('\n')}`);
  }

  const sessionLines: string[] = [];
  for (const product of products) {
    const selection = selections.find(s => s.productId === product.id);
    if (product.session) sessionLines.push(`• ${product.session}`);
    if (product.havan > 0) sessionLines.push(`  Havan (${product.name}): ${selection?.havan ? 'Yes' : 'No'}`);
  }
  if (sessionLines.length > 0) {
    sections.push(`SESSION & HAVAN DETAILS\n${sessionLines.join('\n')}`);
  }

  if (input.dependents.length > 0 || input.moreDependents) {
    const depLines = ['ADDITIONAL ATTENDEES'];
    input.dependents.forEach((d, idx) => {
      const depAddr = d.sameAddress
        ? 'Same as primary applicant'
        : [d.address1, d.address2, d.city, d.state, d.postalCode, d.country].filter(Boolean).join(', ');
      depLines.push(`${idx + 1}. ${d.fullName} (${d.attendeeType}, ${d.relationship})`);
      depLines.push(`   DOB: ${d.dob} | Email: ${d.email || 'Guardian'} | Phone: ${d.phone || 'Guardian'}`);
      if (d.seat) depLines.push(`   Seat: ${d.seat}`);
      depLines.push(`   Address: ${depAddr}`);
    });
    if (input.moreDependents) {
      depLines.push('Note: Applicant indicated there are more than 3 additional attendees.');
    }
    sections.push(depLines.join('\n'));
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

  sections.push(
    [
      'CONSENTS & SOURCE',
      `Referral: ${input.referral || 'N/A'}`,
      `Booking: ${input.bookingConsent ? 'Yes' : 'No'} | Terms: ${input.termsConsent ? 'Yes' : 'No'} | Balance: ${input.balanceConsent ? 'Yes' : 'No'} | Marketing: ${input.marketingConsent ? 'Yes' : 'No'}`,
      source.utmSource || source.utmMedium || source.utmCampaign
        ? `UTM: source=${source.utmSource || '-'}, medium=${source.utmMedium || '-'}, campaign=${source.utmCampaign || '-'}`
        : `Source Page: ${source.page}`,
    ].join('\n'),
  );

  return clip(sections.join('\n\n'), 32000);
}

export async function addRegistrationNoteToZoho(
  zohoRecordId: string,
  record: RegistrationRecord,
): Promise<ZohoSyncResult> {
  if (!isZohoCrmConfigured() || !zohoRecordId) {
    return { ok: false, skipped: true, error: 'Zoho CRM record ID missing.' };
  }
  const { registrationsModule } = getZohoConfig();
  try {
    const response = await zohoRequest(
      `/crm/v6/${encodeURIComponent(registrationsModule)}/${encodeURIComponent(zohoRecordId)}/Notes`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          data: [
            {
              Note_Title: `Registration Details — ${record.refCode}`,
              Note_Content: buildRegistrationNote(record),
            },
          ],
        }),
      },
    );
    const data = (await response.json().catch(() => ({}))) as ZohoCreateResponse;
    const item = data.data?.[0];
    if (response.ok && item?.status === 'success') {
      return { ok: true, leadId: item.details?.id };
    }
    return { ok: false, error: item?.message || data.message || `HTTP ${response.status}` };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Unknown Zoho Note error' };
  }
}

export async function uploadRegistrationDocumentsToZoho(
  zohoRecordId: string,
  documents: RegistrationRecord['documents'],
  files: Map<string, Buffer>,
): Promise<{ uploaded: number; failed: string[] }> {
  if (!isZohoCrmConfigured() || !zohoRecordId || documents.length === 0) {
    return { uploaded: 0, failed: [] };
  }
  const { registrationsModule } = getZohoConfig();
  let uploaded = 0;
  const failed: string[] = [];

  for (const doc of documents) {
    const buffer = files.get(doc.key);
    if (!buffer) continue;
    try {
      const form = new FormData();
      form.append('file', new Blob([new Uint8Array(buffer)], { type: doc.mime }), doc.name);
      const response = await zohoRequest(
        `/crm/v6/${encodeURIComponent(registrationsModule)}/${encodeURIComponent(zohoRecordId)}/Attachments`,
        { method: 'POST', body: form },
      );
      const data = (await response.json().catch(() => ({}))) as ZohoCreateResponse;
      if (response.ok && data.data?.[0]?.status === 'success') {
        uploaded += 1;
      } else {
        failed.push(`${doc.name}: ${data.data?.[0]?.message || data.message || response.status}`);
      }
    } catch (error) {
      failed.push(`${doc.name}: ${error instanceof Error ? error.message : 'upload failed'}`);
    }
  }

  return { uploaded, failed };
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
  const { registrationsModule } = getZohoConfig();
  const criteria = `(Reference_Code:equals:${refCode.trim()})`;
  const response = await zohoRequest(
    `/crm/v6/${encodeURIComponent(registrationsModule)}/search?criteria=${encodeURIComponent(criteria)}`,
  );
  if (response.status === 204) return null;
  const data = (await response.json().catch(() => ({}))) as { data?: Array<{ id?: string }> };
  return response.ok ? data.data?.[0]?.id ?? null : null;
}

export async function updateZohoLeadStatus(record: RegistrationRecord): Promise<ZohoSyncResult> {
  if (!isZohoCrmConfigured()) {
    return { ok: false, skipped: true, error: 'Zoho CRM credentials are not configured.' };
  }
  const { registrationsModule } = getZohoConfig();
  try {
    const recordId = record.zohoLeadId || (await findZohoLeadIdByRefCode(record.refCode));
    if (!recordId) {
      return { ok: false, skipped: true, error: `No Zoho Registration found for ${record.refCode}.` };
    }
    const response = await zohoRequest(`/crm/v6/${encodeURIComponent(registrationsModule)}/${encodeURIComponent(recordId)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        data: [{ Registration_Status: mapStatusToZoho(record.status) }],
        trigger: [],
      }),
    });
    const payload = (await response.json().catch(() => ({}))) as ZohoCreateResponse;
    const item = payload.data?.[0];
    if (response.ok && item?.status === 'success') {
      return { ok: true, leadId: recordId };
    }
    const detailError = item?.message || payload.message || `HTTP ${response.status}`;
    return { ok: false, error: `Zoho status update failed: ${detailError}` };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Unknown Zoho CRM error' };
  }
}

const ENQUIRY_TO_ZOHO_LEAD_STATUS: Record<EnquiryStatus, string> = {
  new: 'New',
  contacted: 'Contacted',
  follow_up: 'Follow-up',
  converted: 'Converted',
  resolved: 'Resolved',
  junk: 'Junk',
};

function splitFullName(fullName: string): { firstName: string; lastName: string } {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) {
    return { firstName: '', lastName: parts[0] || 'Enquiry' };
  }
  return {
    firstName: parts.slice(0, -1).join(' '),
    lastName: parts[parts.length - 1],
  };
}

export async function syncEnquiryToZohoLead(enquiry: EnquiryRecord): Promise<ZohoSyncResult> {
  if (!isZohoCrmConfigured()) {
    return { ok: false, skipped: true, error: 'Zoho CRM credentials are not configured.' };
  }

  const leadsModule = process.env.ZOHO_LEADS_MODULE?.trim() || 'Leads';
  const { firstName, lastName } = splitFullName(enquiry.fullName);
  const lead = Object.fromEntries(
    Object.entries({
      Company: clip(enquiry.topic || 'General Enquiry', 200),
      First_Name: clip(firstName, 40),
      Last_Name: clip(lastName, 80),
      Email: clip(enquiry.email, 100),
      Phone: clip(enquiry.phone, 30),
      Mobile: clip(enquiry.phone, 30),
      Reference_Code: clip(enquiry.refCode, 60),
      Enquiry_For: clip(enquiry.topic || 'General Enquiry', 200),
      Lead_Source: 'Website Enquiry',
      Lead_Status: ENQUIRY_TO_ZOHO_LEAD_STATUS[enquiry.status] || 'New',
      Description: clip(enquiry.message, 32000),
    }).filter(([, value]) => value !== ''),
  );

  try {
    const response = await zohoRequest(`/crm/v6/${encodeURIComponent(leadsModule)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: [lead], trigger: ['workflow'] }),
    });
    const payload = (await response.json().catch(() => ({}))) as ZohoCreateResponse;
    const item = payload.data?.[0];
    if (response.ok && item?.status === 'success' && item.details?.id) {
      return { ok: true, leadId: item.details.id };
    }
    const detailError = item?.message || payload.message || `HTTP ${response.status}`;
    const detailCode = item?.code || payload.code;
    return {
      ok: false,
      error: `Zoho CRM rejected enquiry lead${detailCode ? ` [${detailCode}]` : ''}: ${detailError}`,
    };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Unknown Zoho CRM error',
    };
  }
}

export async function updateZohoEnquiryLeadStatus(enquiry: EnquiryRecord): Promise<ZohoSyncResult> {
  if (!isZohoCrmConfigured()) {
    return { ok: false, skipped: true, error: 'Zoho CRM credentials are not configured.' };
  }
  const leadsModule = process.env.ZOHO_LEADS_MODULE?.trim() || 'Leads';
  try {
    const criteria = `(Reference_Code:equals:${enquiry.refCode.trim()})`;
    const searchRes = await zohoRequest(
      `/crm/v6/${encodeURIComponent(leadsModule)}/search?criteria=${encodeURIComponent(criteria)}`,
    );
    if (searchRes.status === 204) {
      return { ok: false, skipped: true, error: `No Zoho Lead found for ${enquiry.refCode}.` };
    }
    const sd = (await searchRes.json().catch(() => ({}))) as { data?: Array<{ id?: string }> };
    const leadId = sd.data?.[0]?.id;
    if (!leadId) {
      return { ok: false, skipped: true, error: `No Zoho Lead found for ${enquiry.refCode}.` };
    }
    const response = await zohoRequest(
      `/crm/v6/${encodeURIComponent(leadsModule)}/${encodeURIComponent(leadId)}`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          data: [{ Lead_Status: ENQUIRY_TO_ZOHO_LEAD_STATUS[enquiry.status] || 'New' }],
          trigger: [],
        }),
      },
    );
    const payload = (await response.json().catch(() => ({}))) as ZohoCreateResponse;
    const item = payload.data?.[0];
    if (response.ok && item?.status === 'success') {
      return { ok: true, leadId };
    }
    return { ok: false, error: item?.message || payload.message || `HTTP ${response.status}` };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Unknown Zoho CRM error' };
  }
}

const ZOHO_TO_ENQUIRY_STATUS: Record<string, EnquiryStatus> = {
  new: 'new',
  'not contacted': 'new',
  contacted: 'contacted',
  'follow-up': 'follow_up',
  'contact in future': 'follow_up',
  converted: 'converted',
  qualified: 'converted',
  resolved: 'resolved',
  'not qualified': 'resolved',
  junk: 'junk',
  'junk lead': 'junk',
};

export function mapZohoToEnquiryStatus(zohoStatus: string | undefined | null): EnquiryStatus | null {
  if (!zohoStatus) return null;
  return ZOHO_TO_ENQUIRY_STATUS[zohoStatus.trim().toLowerCase()] ?? null;
}

export async function fetchZohoEnquiryLeadsForSync(): Promise<ZohoLeadSummary[]> {
  if (!isZohoCrmConfigured()) return [];
  const leadsModule = process.env.ZOHO_LEADS_MODULE?.trim() || 'Leads';
  const fields = 'id,Reference_Code,Lead_Status,Modified_Time';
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

export async function fetchZohoLeadsForSync(): Promise<ZohoLeadSummary[]> {
  if (!isZohoCrmConfigured()) return [];
  const { registrationsModule } = getZohoConfig();
  const fields = 'id,Reference_Code,Registration_Status,Modified_Time';
  const records: ZohoLeadSummary[] = [];
  let pageToken: string | undefined;

  for (let page = 0; page < 5; page += 1) {
    const qs = new URLSearchParams({ fields, per_page: '200' });
    if (pageToken) qs.set('page_token', pageToken);
    const response = await zohoRequest(`/crm/v6/${encodeURIComponent(registrationsModule)}?${qs.toString()}`);
    if (response.status === 204) break;
    const data = (await response.json().catch(() => ({}))) as {
      data?: Array<{ id?: string; Reference_Code?: string; Registration_Status?: string; Modified_Time?: string }>;
      info?: { more_records?: boolean; next_page_token?: string };
    };
    if (!response.ok) {
      throw new Error(`Failed to fetch Zoho Registrations (${response.status}).`);
    }
    for (const row of data.data ?? []) {
      if (row.id && row.Registration_Status) {
        records.push({
          id: row.id,
          refCode: (row.Reference_Code ?? '').trim(),
          leadStatus: row.Registration_Status,
          modifiedTime: row.Modified_Time ?? '',
        });
      }
    }
    if (!data.info?.more_records || !data.info.next_page_token) break;
    pageToken = data.info.next_page_token;
  }

  return records;
}
