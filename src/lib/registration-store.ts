import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { getDb } from '@/lib/db';
import { normalizeRegistrationStatus, type RegistrationRecord, type RegistrationStatus } from '@/lib/registration';

function normalizeRecord(record: RegistrationRecord): RegistrationRecord {
  const status = normalizeRegistrationStatus(record.status);
  return status === record.status ? record : { ...record, status };
}

const directory = path.join(process.cwd(), 'data', 'registration-forms');
export const validRegistrationId = (id: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
export const registrationStorage = () => process.env.DATABASE_URL?.trim() ? 'postgres' : 'local';
function assertLocalAllowed() {
  if (process.env.VERCEL || process.env.NODE_ENV === 'production') throw new Error('Registration database is not configured.');
}
interface LocalRecord { record: RegistrationRecord; files: Record<string, string>; }
export async function getRegistration(id: string): Promise<RegistrationRecord | null> {
  if (!validRegistrationId(id)) return null;
  if (registrationStorage() === 'postgres') {
    const result = await getDb().query<{ record: RegistrationRecord }>('SELECT record FROM registration_forms WHERE id = $1', [id]);
    return result.rows[0]?.record ? normalizeRecord(result.rows[0].record) : null;
  }
  assertLocalAllowed();
  try { return normalizeRecord((JSON.parse(await fs.readFile(path.join(directory, `${id}.json`), 'utf8')) as LocalRecord).record); }
  catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null; throw error; }
}
export async function saveRegistration(record: RegistrationRecord, files: Map<string, Buffer>): Promise<void> {
  if (registrationStorage() === 'postgres') {
    const client = await getDb().connect();
    try {
      await client.query('BEGIN');
      await client.query('INSERT INTO registration_forms (id, record) VALUES ($1, $2::jsonb)', [record.id, JSON.stringify(record)]);
      for (const [key, content] of files) await client.query('INSERT INTO registration_form_documents (registration_id, document_key, content) VALUES ($1, $2, $3)', [record.id, key, content]);
      await client.query('COMMIT');
    } catch (error) { await client.query('ROLLBACK'); throw error; }
    finally { client.release(); }
    return;
  }
  assertLocalAllowed();
  await fs.mkdir(directory, { recursive: true });
  const local: LocalRecord = { record, files: Object.fromEntries([...files].map(([key, buffer]) => [key, buffer.toString('base64')])) };
  // Publish a fully written file atomically; exclusive creation also makes retries idempotent.
  const temporary = path.join(directory, `${record.id}.${randomUUID()}.tmp`);
  try {
    await fs.writeFile(temporary, JSON.stringify(local), { mode: 0o600, flag: 'wx' });
    await fs.link(temporary, path.join(directory, `${record.id}.json`));
  } finally { await fs.unlink(temporary).catch(() => {}); }
}
export interface RegistrationListFilters {
  programme?: string;
  level?: string;
  dateStart?: string;
  dateEnd?: string;
}

export interface AvailableSessionDate {
  startDate: string;
  endDate: string;
  category: string;
  productId: string;
}

function matchesProductFilters(
  products: RegistrationRecord['product'][],
  filters: RegistrationListFilters,
): boolean {
  const { programme = '', level = '', dateStart = '', dateEnd = '' } = filters;
  if (!programme && !level && !dateStart) return true;
  return products.some(p => {
    if (programme && p.category !== programme) return false;
    if (level && p.id !== level) return false;
    if (dateStart) {
      const start = p.startDate || '';
      const end = p.endDate || start;
      if (!start) return false;
      if (dateEnd) {
        if (start !== dateStart || (p.endDate || '') !== dateEnd) return false;
      } else {
        if (start > dateStart || end < dateStart) return false;
      }
    }
    return true;
  });
}

export async function listRegistrations(
  query: string,
  status: string,
  page: number,
  filters: RegistrationListFilters = {},
) {
  const size = 25, offset = (page - 1) * size;
  const programme = (filters.programme || '').trim();
  const level = (filters.level || '').trim();
  const dateStart = (filters.dateStart || '').trim();
  const dateEnd = (filters.dateEnd || '').trim();
  if (registrationStorage() === 'postgres') {
    const productFilter = `($4 = '' AND $5 = '' AND $6 = '') OR EXISTS (
      SELECT 1
      FROM jsonb_array_elements(
        CASE
          WHEN jsonb_typeof(record->'products') = 'array' AND jsonb_array_length(record->'products') > 0
            THEN record->'products'
          ELSE jsonb_build_array(record->'product')
        END
      ) AS p
      WHERE ($4 = '' OR p->>'category' = $4)
        AND ($5 = '' OR p->>'id' = $5)
        AND (
          $6 = ''
          OR ($7 <> '' AND p->>'startDate' = $6 AND COALESCE(p->>'endDate', '') = $7)
          OR ($7 = '' AND COALESCE(p->>'startDate', '') <> '' AND p->>'startDate' <= $6 AND COALESCE(NULLIF(p->>'endDate', ''), p->>'startDate') >= $6)
        )
    )`;
    const statusFilter = `(
      ($3 = 'all' AND record->>'status' <> 'archived')
      OR ($3 = 'pending' AND record->>'status' IN ('pending', 'new', 'contacted'))
      OR ($3 = 'cancelled' AND record->>'status' IN ('cancelled', 'closed'))
      OR ($3 NOT IN ('all', 'pending', 'cancelled') AND record->>'status' = $3)
    )`;
    const filter = `($1 = '' OR concat_ws(' ', record->>'refCode', record->'input'->'person'->>'firstName', record->'input'->'person'->>'middleName', record->'input'->'person'->>'lastName', record->'input'->'person'->>'email', record->'input'->'person'->>'phone', record->'product'->>'name', record->>'products') ILIKE $2 ESCAPE '\\') AND ${statusFilter} AND (${productFilter})`;
    const args = [query, `%${query.replace(/[\\%_]/g, '\\$&')}%`, status, programme, level, dateStart, dateEnd];
    const [count, newCount, result, dateRows] = await Promise.all([
      getDb().query<{ count: string }>(`SELECT COUNT(*) FROM registration_forms WHERE ${filter}`, args),
      getDb().query<{ count: string }>(`SELECT COUNT(*) FROM registration_forms WHERE record->>'status' IN ('pending', 'new', 'contacted')`),
      getDb().query<{ record: RegistrationRecord }>(`SELECT record FROM registration_forms WHERE ${filter} ORDER BY created_at DESC, id DESC LIMIT 25 OFFSET $8`, [...args, offset]),
      getDb().query<AvailableSessionDate>(`
        SELECT DISTINCT
          COALESCE(p->>'startDate', '') AS "startDate",
          COALESCE(p->>'endDate', '') AS "endDate",
          COALESCE(p->>'category', '') AS "category",
          COALESCE(p->>'id', '') AS "productId"
        FROM registration_forms,
        jsonb_array_elements(
          CASE
            WHEN jsonb_typeof(record->'products') = 'array' AND jsonb_array_length(record->'products') > 0
              THEN record->'products'
            ELSE jsonb_build_array(record->'product')
          END
        ) AS p
        WHERE COALESCE(p->>'startDate', '') <> ''
        ORDER BY "startDate" DESC
      `),
    ]);
    return {
      submissions: result.rows.map(r => normalizeRecord(r.record)),
      total: Number(count.rows[0].count),
      newCount: Number(newCount.rows[0].count),
      availableDates: dateRows.rows,
      page,
      storage: 'postgres',
    };
  }
  assertLocalAllowed();
  await fs.mkdir(directory, { recursive: true });
  const names = (await fs.readdir(directory)).filter(n => n.endsWith('.json'));
  const records = await Promise.all(names.map(async n => normalizeRecord((JSON.parse(await fs.readFile(path.join(directory, n), 'utf8')) as LocalRecord).record)));
  const newCount = records.filter(r => r.status === 'pending').length;
  const dateMap = new Map<string, AvailableSessionDate>();
  for (const r of records) {
    for (const p of (r.products && r.products.length ? r.products : [r.product])) {
      if (p.startDate) {
        const key = `${p.category}|${p.id}|${p.startDate}|${p.endDate || ''}`;
        if (!dateMap.has(key)) {
          dateMap.set(key, {
            startDate: p.startDate,
            endDate: p.endDate || '',
            category: p.category,
            productId: p.id,
          });
        }
      }
    }
  }
  const availableDates = [...dateMap.values()].sort((a, b) => b.startDate.localeCompare(a.startDate));
  const q = query.toLowerCase();
  const filtered = records
    .filter(r => {
      const products = r.products && r.products.length ? r.products : [r.product];
      const statusOk = status === 'all' ? r.status !== 'archived' : r.status === status;
      const queryOk = [
        r.refCode,
        r.input.person.firstName,
        r.input.person.middleName,
        r.input.person.lastName,
        r.input.person.email,
        r.input.person.phone,
        ...products.map(p => p.name),
      ].join(' ').toLowerCase().includes(q);
      return statusOk && queryOk && matchesProductFilters(products, { programme, level, dateStart, dateEnd });
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return { submissions: filtered.slice(offset, offset + size), total: filtered.length, newCount, availableDates, page, storage: 'local' };
}
// Serialize local admin updates so two requests cannot overwrite the same file concurrently.
let localUpdate: Promise<unknown> = Promise.resolve();
export async function updateRegistration(id: string, status: RegistrationStatus, adminNotes: string) {
  if (registrationStorage() === 'postgres') {
    const result = await getDb().query<{ record: RegistrationRecord }>(`UPDATE registration_forms SET record = record || jsonb_build_object('status', $2::text, 'adminNotes', $3::text, 'updatedAt', $4::text) WHERE id = $1 RETURNING record`, [id, status, adminNotes, new Date().toISOString()]);
    return result.rows[0]?.record ?? null;
  }
  assertLocalAllowed();
  const job = localUpdate.then(async () => {
    const target = path.join(directory, `${id}.json`);
    let data: LocalRecord;
    try { data = JSON.parse(await fs.readFile(target, 'utf8')) as LocalRecord; }
    catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null; throw error; }
    data.record = { ...data.record, status, adminNotes, updatedAt: new Date().toISOString() };
    const temp = `${target}.${randomUUID()}.tmp`;
    try { await fs.writeFile(temp, JSON.stringify(data), { mode: 0o600 }); await fs.rename(temp, target); }
    finally { await fs.unlink(temp).catch(() => {}); }
    return data.record;
  });
  localUpdate = job.catch(() => {});
  return job;
}
export async function setRegistrationZohoLeadId(id: string, zohoLeadId: string): Promise<void> {
  if (!validRegistrationId(id) || !zohoLeadId.trim()) return;
  if (registrationStorage() === 'postgres') {
    await getDb().query(
      `UPDATE registration_forms SET record = record || jsonb_build_object('zohoLeadId', $2::text) WHERE id = $1`,
      [id, zohoLeadId.trim()],
    );
    return;
  }
  assertLocalAllowed();
  const job = localUpdate.then(async () => {
    const target = path.join(directory, `${id}.json`);
    let data: LocalRecord;
    try { data = JSON.parse(await fs.readFile(target, 'utf8')) as LocalRecord; }
    catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') return; throw error; }
    data.record = { ...data.record, zohoLeadId: zohoLeadId.trim() };
    const temp = `${target}.${randomUUID()}.tmp`;
    try { await fs.writeFile(temp, JSON.stringify(data), { mode: 0o600 }); await fs.rename(temp, target); }
    finally { await fs.unlink(temp).catch(() => {}); }
  });
  localUpdate = job.catch(() => {});
  return job;
}
export async function findRegistrationByZoho(opts: { zohoLeadId?: string; refCode?: string }): Promise<RegistrationRecord | null> {
  const leadId = opts.zohoLeadId?.trim() || '';
  const refCode = opts.refCode?.trim() || '';
  if (!leadId && !refCode) return null;
  if (registrationStorage() === 'postgres') {
    const result = await getDb().query<{ record: RegistrationRecord }>(
      `SELECT record FROM registration_forms WHERE ($1 <> '' AND record->>'zohoLeadId' = $1) OR ($2 <> '' AND record->>'refCode' = $2) ORDER BY created_at DESC LIMIT 1`,
      [leadId, refCode],
    );
    return result.rows[0]?.record ?? null;
  }
  assertLocalAllowed();
  await fs.mkdir(directory, { recursive: true });
  const names = (await fs.readdir(directory)).filter(n => n.endsWith('.json'));
  for (const name of names) {
    const data = JSON.parse(await fs.readFile(path.join(directory, name), 'utf8')) as LocalRecord;
    if ((leadId && data.record.zohoLeadId === leadId) || (refCode && data.record.refCode === refCode)) {
      return data.record;
    }
  }
  return null;
}
export async function listAllRegistrationsForSync(): Promise<RegistrationRecord[]> {
  if (registrationStorage() === 'postgres') {
    const result = await getDb().query<{ record: RegistrationRecord }>(
      `SELECT record FROM registration_forms ORDER BY created_at DESC LIMIT 500`,
    );
    return result.rows.map(r => r.record);
  }
  assertLocalAllowed();
  await fs.mkdir(directory, { recursive: true });
  const names = (await fs.readdir(directory)).filter(n => n.endsWith('.json'));
  const records = await Promise.all(
    names.map(async n => (JSON.parse(await fs.readFile(path.join(directory, n), 'utf8')) as LocalRecord).record),
  );
  return records.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
export async function deleteRegistration(id: string): Promise<'deleted' | 'not_found' | 'not_archived'> {
  if (registrationStorage() === 'postgres') {
    const client = await getDb().connect();
    try {
      await client.query('BEGIN');
      const existing = await client.query<{ status: string | null }>(
        `SELECT record->>'status' AS status FROM registration_forms WHERE id = $1 FOR UPDATE`,
        [id],
      );
      if (existing.rowCount === 0) {
        await client.query('ROLLBACK');
        return 'not_found';
      }
      if (existing.rows[0]?.status !== 'archived') {
        await client.query('ROLLBACK');
        return 'not_archived';
      }
      await client.query('DELETE FROM registration_form_documents WHERE registration_id = $1', [id]);
      await client.query('DELETE FROM registration_forms WHERE id = $1', [id]);
      await client.query('COMMIT');
      return 'deleted';
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
  assertLocalAllowed();
  const job = localUpdate.then(async (): Promise<'deleted' | 'not_found' | 'not_archived'> => {
    const target = path.join(directory, `${id}.json`);
    let data: LocalRecord;
    try { data = JSON.parse(await fs.readFile(target, 'utf8')) as LocalRecord; }
    catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') return 'not_found'; throw error; }
    if (data.record.status !== 'archived') return 'not_archived';
    await fs.unlink(target);
    return 'deleted';
  });
  localUpdate = job.catch(() => {});
  return job;
}
export async function getRegistrationFile(id: string, key: string): Promise<Buffer | null> {
  if (registrationStorage() === 'postgres') {
    const result = await getDb().query<{ content: Buffer }>('SELECT content FROM registration_form_documents WHERE registration_id = $1 AND document_key = $2', [id, key]);
    return result.rows[0]?.content ?? null;
  }
  assertLocalAllowed();
  try { const value = (JSON.parse(await fs.readFile(path.join(directory, `${id}.json`), 'utf8')) as LocalRecord).files[key]; return value ? Buffer.from(value, 'base64') : null; }
  catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null; throw error; }
}
