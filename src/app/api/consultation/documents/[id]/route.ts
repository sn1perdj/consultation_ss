import fs from 'node:fs/promises';
import path from 'node:path';
import { NextResponse, type NextRequest } from 'next/server';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import {
  getAuthenticatedClientSession,
  verifyDocumentDownloadToken,
} from '@/lib/client-auth';
import { getDocumentById, UPLOADS_DIR } from '@/lib/consultation-store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const doc = await getDocumentById(id);
  if (!doc) {
    return NextResponse.json({ error: 'Document not found.' }, { status: 404 });
  }

  const isAdmin = await isAdminAuthenticated();
  const clientSession = await getAuthenticatedClientSession();
  const expires = request.nextUrl.searchParams.get('expires');
  const token = request.nextUrl.searchParams.get('token');
  const tokenValid = verifyDocumentDownloadToken(id, expires, token);

  const clientOwns = Boolean(
    clientSession && doc.bookingRecordId && clientSession.bookingRecordId === doc.bookingRecordId,
  );

  if (!isAdmin && !clientOwns && !tokenValid) {
    return NextResponse.json({ error: 'Unauthorized document access.' }, { status: 403 });
  }

  const safePath = path.join(UPLOADS_DIR, path.basename(doc.storedName));
  try {
    const buffer = await fs.readFile(safePath);
    const inline = request.nextUrl.searchParams.get('preview') === '1';
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': doc.mimeType,
        'Content-Disposition': `${inline ? 'inline' : 'attachment'}; filename="${doc.originalName.replace(/"/g, '')}"`,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'private, no-store, max-age=0',
      },
    });
  } catch {
    return NextResponse.json({ error: 'File could not be retrieved.' }, { status: 404 });
  }
}
