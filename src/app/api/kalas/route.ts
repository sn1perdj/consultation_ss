import { getDb } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { rows } = await getDb().query('SELECT id, name, image_path FROM chandra_kalas ORDER BY id ASC');
    return Response.json({ kalas: rows });
  } catch (error) {
    console.error('Unable to read Chandra Kalas from PostgreSQL:', error);
    return Response.json({ error: 'Database unavailable. Configure DATABASE_URL and start local PostgreSQL.' }, { status: 503 });
  }
}
