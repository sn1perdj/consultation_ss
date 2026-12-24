import { NextResponse } from 'next/server';
import {
  fetchShivaScienceVideos,
  type YouTubeFeedResponse,
} from '@/lib/youtube';

export const dynamic = 'force-dynamic';

const CACHE_TTL_MS = 60_000;
let cachedFeed: { data: YouTubeFeedResponse; expiresAt: number } | null = null;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const forceRefresh = searchParams.get('refresh') === '1';
  const rawLimit = Number(searchParams.get('limit') ?? 11);
  const limit = Number.isFinite(rawLimit) ? Math.min(15, Math.max(4, Math.trunc(rawLimit))) : 11;

  if (
    !forceRefresh &&
    cachedFeed &&
    cachedFeed.expiresAt > Date.now() &&
    cachedFeed.data.videos.length >= limit
  ) {
    return NextResponse.json(
      {
        ...cachedFeed.data,
        videos: cachedFeed.data.videos.slice(0, limit),
      },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120',
        },
      },
    );
  }

  const data = await fetchShivaScienceVideos(Math.max(limit, 11));
  cachedFeed = {
    data,
    expiresAt: Date.now() + (data.source === 'fallback' ? 15_000 : CACHE_TTL_MS),
  };

  return NextResponse.json(
    {
      ...data,
      videos: data.videos.slice(0, limit),
    },
    {
      headers: {
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120',
      },
    },
  );
}
