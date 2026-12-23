import { NextResponse } from 'next/server';
import {
  getAdminUsername,
  isAdminAuthenticated,
  isUsingDefaultCredentials,
} from '@/lib/admin-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const authenticated = await isAdminAuthenticated();
  return NextResponse.json({
    authenticated,
    username: authenticated ? getAdminUsername() : undefined,
    usingDefaultCredentials: isUsingDefaultCredentials(),
  });
}
