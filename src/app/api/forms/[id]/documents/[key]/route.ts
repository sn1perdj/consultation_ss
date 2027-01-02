import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { getRegistration, getRegistrationFile, validRegistrationId } from '@/lib/registration-store';

export const runtime = 'nodejs';
export async function GET(request: Request, context: { params: Promise<{ id: string; key: string }> }) {
  if (!(await isAdminAuthenticated())) return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401 });
  const { id, key } = await context.params;
  if (!validRegistrationId(id) || !/^(mainId|dependentId[0-2])$/.test(key)) return NextResponse.json({ error: 'Document not found.' }, { status: 404 });
  try {
    const record = await getRegistration(id), document = record?.documents.find(d => d.key === key);
    if (!document) return NextResponse.json({ error: 'Document not found.' }, { status: 404 });
    const content = await getRegistrationFile(id, key);
    if (!content) return NextResponse.json({ error: 'Document not found.' }, { status: 404 });
    const inline = new URL(request.url).searchParams.get('view') === '1';
    const disposition = inline ? 'inline' : 'attachment';
    return new NextResponse(new Uint8Array(content), { headers: { 'Content-Type': document.mime, 'Content-Disposition': `${disposition}; filename="${document.name}"`, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' } });
  } catch { return NextResponse.json({ error: 'Unable to retrieve document.' }, { status: 503 }); }
}
