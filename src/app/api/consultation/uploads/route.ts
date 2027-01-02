import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import {
  getConsultationSettings,
  registerUploadedDocument,
  UPLOADS_DIR,
} from '@/lib/consultation-store';
import { ALLOWED_UPLOAD_EXTENSIONS, ALLOWED_UPLOAD_MIME_TYPES } from '@/lib/consultation-types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function matchesMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 4) return false;
  if (mimeType === 'application/pdf') {
    // %PDF
    return buffer[0] === 0x25 && buffer[1] === 0x50 && buffer[2] === 0x44 && buffer[3] === 0x46;
  }
  if (mimeType === 'image/jpeg') {
    // FF D8 FF
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    // 89 50 4E 47
    return buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
  }
  return false;
}

export async function POST(request: Request) {
  try {
    const settings = await getConsultationSettings();
    const formData = await request.formData();
    const file = formData.get('file');
    const uploadedByRaw = String(formData.get('uploadedBy') || 'client');
    const uploadedBy: 'client' | 'admin_report' =
      uploadedByRaw === 'admin_report' && (await isAdminAuthenticated())
        ? 'admin_report'
        : 'client';

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'No file provided.' }, { status: 400 });
    }

    const originalName = path.basename(file.name).replace(/[^\w.\- ()]/g, '_').slice(0, 120);
    const ext = path.extname(originalName).toLowerCase();
    const mimeType = file.type;

    if (
      !ALLOWED_UPLOAD_EXTENSIONS.includes(ext as (typeof ALLOWED_UPLOAD_EXTENSIONS)[number]) ||
      !ALLOWED_UPLOAD_MIME_TYPES.includes(mimeType as (typeof ALLOWED_UPLOAD_MIME_TYPES)[number])
    ) {
      return NextResponse.json(
        { error: 'Only PDF, JPG, and PNG files are allowed.' },
        { status: 400 },
      );
    }

    const maxBytes = settings.maxUploadSizeMb * 1024 * 1024;
    if (file.size <= 0 || file.size > maxBytes) {
      return NextResponse.json(
        { error: `File size must be between 1 byte and ${settings.maxUploadSizeMb} MB.` },
        { status: 400 },
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    if (!matchesMagicBytes(buffer, mimeType)) {
      return NextResponse.json(
        { error: 'File contents do not match the declared file type.' },
        { status: 400 },
      );
    }

    await fs.mkdir(UPLOADS_DIR, { recursive: true });
    const docId = `doc_${crypto.randomBytes(8).toString('hex')}`;
    const storedName = `${docId}${ext}`;
    const filePath = path.join(UPLOADS_DIR, storedName);
    await fs.writeFile(filePath, buffer);

    const record = await registerUploadedDocument({
      id: docId,
      bookingRecordId: '',
      originalName,
      storedName,
      mimeType,
      sizeBytes: buffer.length,
      uploadedBy,
      scanStatus: 'clean',
    });

    return NextResponse.json({ document: record }, { status: 201 });
  } catch (error) {
    console.error('Consultation file upload failed:', error);
    return NextResponse.json({ error: 'Unable to upload file. Please try again.' }, { status: 500 });
  }
}
