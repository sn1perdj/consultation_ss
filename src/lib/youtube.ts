export interface YouTubeVideo {
  id: string;
  title: string;
  thumbnail: string;
  url: string;
  publishedAt?: string;
  publishedText: string;
  viewCountText: string;
  duration: string;
}

export interface YouTubeChannelStats {
  subscriberText: string;
  videoCountText: string;
}

export interface YouTubeFeedResponse {
  channelName: string;
  channelHandle: string;
  channelId: string;
  channelUrl: string;
  stats: YouTubeChannelStats;
  source: 'api' | 'rss' | 'scrape' | 'fallback';
  fetchedAt: string;
  videos: YouTubeVideo[];
}

export const SHIVA_SCIENCE_CHANNEL_ID = 'UCUL2stJx5mxMOWM-GPU4c9g';
export const SHIVA_SCIENCE_CHANNEL_NAME = 'Shiva Science';
export const SHIVA_SCIENCE_CHANNEL_HANDLE = '@shiva.science';
export const SHIVA_SCIENCE_CHANNEL_URL = 'https://www.youtube.com/@shiva.science';
const SHIVA_SCIENCE_VIDEOS_URL = 'https://www.youtube.com/@shiva.science/videos';
const SHIVA_SCIENCE_RSS_URL = `https://www.youtube.com/feeds/videos.xml?channel_id=${SHIVA_SCIENCE_CHANNEL_ID}`;

export const DEFAULT_CHANNEL_STATS: YouTubeChannelStats = {
  subscriberText: '51K subscribers',
  videoCountText: '1K+ videos',
};

export const FALLBACK_YOUTUBE_VIDEOS: YouTubeVideo[] = [
  {
    id: 'y18_ZjN67tI',
    title: 'Lust Must Be Conquered',
    thumbnail: 'https://i.ytimg.com/vi/y18_ZjN67tI/hqdefault.jpg',
    url: 'https://www.youtube.com/watch?v=y18_ZjN67tI',
    publishedText: '22h ago',
    viewCountText: '5.1K views',
    duration: '17:55',
  },
  {
    id: 'VigTQ3ILRVU',
    title: 'How to be Happy in Life?',
    thumbnail: 'https://i.ytimg.com/vi/VigTQ3ILRVU/hqdefault.jpg',
    url: 'https://www.youtube.com/watch?v=VigTQ3ILRVU',
    publishedText: '2d ago',
    viewCountText: '2.1K views',
    duration: '16:12',
  },
  {
    id: 'jyCo2Zmv5a0',
    title: '7 CHAKRAS । THE UNTOLD TRUTH',
    thumbnail: 'https://i.ytimg.com/vi/jyCo2Zmv5a0/hqdefault.jpg',
    url: 'https://www.youtube.com/watch?v=jyCo2Zmv5a0',
    publishedText: '6d ago',
    viewCountText: '5.2K views',
    duration: '17:50',
  },
  {
    id: 'OG2gDagvLdc',
    title: 'Third Eye Opening का रहस्य | Kundalini Awakening',
    thumbnail: 'https://i.ytimg.com/vi/OG2gDagvLdc/hqdefault.jpg',
    url: 'https://www.youtube.com/watch?v=OG2gDagvLdc',
    publishedText: '9d ago',
    viewCountText: '9.1K views',
    duration: '8:28',
  },
  {
    id: 'r-c3zIJA8mU',
    title: 'महाभारत एक SECRET CODE है?',
    thumbnail: 'https://i.ytimg.com/vi/r-c3zIJA8mU/hqdefault.jpg',
    url: 'https://www.youtube.com/watch?v=r-c3zIJA8mU',
    publishedText: '13d ago',
    viewCountText: '9.5K views',
    duration: '14:27',
  },
  {
    id: '_2Ie_P9GmTg',
    title: 'मोक्ष का मार्गः महामृत्युंजय मंत्र और शिव साधना की गहराई',
    thumbnail: 'https://i.ytimg.com/vi/_2Ie_P9GmTg/hqdefault.jpg',
    url: 'https://www.youtube.com/watch?v=_2Ie_P9GmTg',
    publishedText: '2w ago',
    viewCountText: '2.6K views',
    duration: '6:32',
  },
  {
    id: 'GJx2JAm5bxk',
    title: 'सपनों और पिछले जन्म का क्या संबंध है? | Dreams, Past Life & Subconscious Mind',
    thumbnail: 'https://i.ytimg.com/vi/GJx2JAm5bxk/hqdefault.jpg',
    url: 'https://www.youtube.com/watch?v=GJx2JAm5bxk',
    publishedText: '3w ago',
    viewCountText: '7.2K views',
    duration: '28:26',
  },
  {
    id: 'IFQOOCylF9g',
    title: 'Why Do We Go Through Tough Times in Life? | Karma | Bhaiyaji',
    thumbnail: 'https://i.ytimg.com/vi/IFQOOCylF9g/hqdefault.jpg',
    url: 'https://www.youtube.com/watch?v=IFQOOCylF9g',
    publishedText: '3w ago',
    viewCountText: '5.3K views',
    duration: '15:38',
  },
  {
    id: 'C3lNF8ieWCc',
    title: 'Third Eye खुलने के बाद क्या दिखाई देता है? | Bhaiyaji',
    thumbnail: 'https://i.ytimg.com/vi/C3lNF8ieWCc/hqdefault.jpg',
    url: 'https://www.youtube.com/watch?v=C3lNF8ieWCc',
    publishedText: '3w ago',
    viewCountText: '11K views',
    duration: '14:56',
  },
  {
    id: 'SNK05D9q6e8',
    title: 'Vastu, Karma & Pitru Dosh | क्या आपका घर आपकी किस्मत बिगाड़ रहा है?',
    thumbnail: 'https://i.ytimg.com/vi/SNK05D9q6e8/hqdefault.jpg',
    url: 'https://www.youtube.com/watch?v=SNK05D9q6e8',
    publishedText: '1mo ago',
    viewCountText: '5.6K views',
    duration: '22:12',
  },
  {
    id: 'LcCRoyTs99E',
    title: 'मन की हर जिद को कैसे रोकें? | Stop Overthinking Now',
    thumbnail: 'https://i.ytimg.com/vi/LcCRoyTs99E/hqdefault.jpg',
    url: 'https://www.youtube.com/watch?v=LcCRoyTs99E',
    publishedText: '1mo ago',
    viewCountText: '5.5K views',
    duration: '17:39',
  },
];

function decodeXmlEntities(value: string): string {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function formatRelativeTime(isoDate: string): string {
  const ts = Date.parse(isoDate);
  if (Number.isNaN(ts)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  const weeks = Math.floor(days / 7);
  if (weeks < 5) return `${weeks}w ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  const years = Math.floor(days / 365);
  return `${years}y ago`;
}

function normalizeViewText(raw?: string): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/view/i.test(trimmed)) return trimmed;
  return `${trimmed} views`;
}

function getBestThumbnail(videoId: string): string {
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
}

function normalizeCompactStat(text: string): string {
  return text
    .replace(/\s*thousand\b/gi, 'K')
    .replace(/\s*million\b/gi, 'M')
    .replace(/\s*billion\b/gi, 'B')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function parseStatsFromAccessibility(label?: string): YouTubeChannelStats | null {
  if (!label) return null;
  const parts = label.split(',').map(s => s.trim()).filter(Boolean);
  const sub = parts.find(p => /subscriber/i.test(p));
  const vid = parts.find(p => /video/i.test(p));
  if (!sub && !vid) return null;
  return {
    subscriberText: sub ? normalizeCompactStat(sub) : DEFAULT_CHANNEL_STATS.subscriberText,
    videoCountText: vid ? normalizeCompactStat(vid) : DEFAULT_CHANNEL_STATS.videoCountText,
  };
}

async function fetchFromDataApi(maxResults: number): Promise<{ videos: YouTubeVideo[]; stats: YouTubeChannelStats } | null> {
  const apiKey = process.env.YOUTUBE_API_KEY?.trim();
  if (!apiKey) return null;

  const url = new URL('https://www.googleapis.com/youtube/v3/search');
  url.searchParams.set('key', apiKey);
  url.searchParams.set('channelId', SHIVA_SCIENCE_CHANNEL_ID);
  url.searchParams.set('part', 'snippet');
  url.searchParams.set('order', 'date');
  url.searchParams.set('type', 'video');
  url.searchParams.set('maxResults', String(maxResults));

  const res = await fetch(url.toString(), {
    signal: AbortSignal.timeout(6500),
    cache: 'no-store',
  });
  if (!res.ok) return null;

  const json = (await res.json()) as {
    items?: Array<{
      id?: { videoId?: string };
      snippet?: {
        title?: string;
        publishedAt?: string;
        thumbnails?: {
          high?: { url?: string };
          medium?: { url?: string };
          default?: { url?: string };
        };
      };
    }>;
  };

  const videos: YouTubeVideo[] = [];
  for (const item of json.items ?? []) {
    const id = item.id?.videoId;
    const title = item.snippet?.title;
    if (!id || !title) continue;
    const publishedAt = item.snippet?.publishedAt;
    videos.push({
      id,
      title: decodeXmlEntities(title),
      thumbnail:
        item.snippet?.thumbnails?.high?.url ||
        item.snippet?.thumbnails?.medium?.url ||
        getBestThumbnail(id),
      url: `https://www.youtube.com/watch?v=${id}`,
      publishedAt,
      publishedText: publishedAt ? formatRelativeTime(publishedAt) : '',
      viewCountText: '',
      duration: '',
    });
  }

  return videos.length > 0 ? { videos, stats: DEFAULT_CHANNEL_STATS } : null;
}

async function fetchFromRss(maxResults: number): Promise<YouTubeVideo[] | null> {
  const res = await fetch(SHIVA_SCIENCE_RSS_URL, {
    signal: AbortSignal.timeout(6500),
    cache: 'no-store',
    headers: {
      'User-Agent': 'Mozilla/5.0 (compatible; ShivaScienceWeb/1.0)',
      Accept: 'application/atom+xml, application/xml, text/xml',
    },
  });
  if (!res.ok) return null;

  const xml = await res.text();
  const entries = xml.match(/<entry>[\s\S]*?<\/entry>/g) ?? [];
  const videos: YouTubeVideo[] = [];

  for (const entry of entries) {
    const idMatch = entry.match(/<yt:videoId>([^<]+)<\/yt:videoId>/);
    const titleMatch = entry.match(/<title>([\s\S]*?)<\/title>/);
    const publishedMatch = entry.match(/<published>([^<]+)<\/published>/);
    const viewsMatch = entry.match(/views="(\d+)"/);

    const id = idMatch?.[1]?.trim();
    const title = titleMatch?.[1]?.trim();
    if (!id || !title) continue;

    const publishedAt = publishedMatch?.[1]?.trim();
    const viewNum = viewsMatch?.[1] ? Number(viewsMatch[1]) : NaN;
    const viewCountText = Number.isFinite(viewNum)
      ? `${new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 }).format(viewNum)} views`
      : '';

    videos.push({
      id,
      title: decodeXmlEntities(title),
      thumbnail: getBestThumbnail(id),
      url: `https://www.youtube.com/watch?v=${id}`,
      publishedAt,
      publishedText: publishedAt ? formatRelativeTime(publishedAt) : '',
      viewCountText,
      duration: '',
    });

    if (videos.length >= maxResults) break;
  }

  return videos.length > 0 ? videos : null;
}

async function fetchFromChannelPage(maxResults: number): Promise<{ videos: YouTubeVideo[]; stats: YouTubeChannelStats } | null> {
  const res = await fetch(SHIVA_SCIENCE_VIDEOS_URL, {
    signal: AbortSignal.timeout(8500),
    cache: 'no-store',
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      'Accept-Language': 'en-US,en;q=0.9',
    },
  });
  if (!res.ok) return null;

  const html = await res.text();
  const dataMatch = html.match(/var ytInitialData = (\{[\s\S]*?\});<\/script>/);
  if (!dataMatch?.[1]) return null;

  const data = JSON.parse(dataMatch[1]) as {
    header?: {
      pageHeaderRenderer?: {
        content?: {
          pageHeaderViewModel?: {
            metadata?: {
              contentMetadataViewModel?: {
                metadataRows?: Array<{
                  metadataParts?: Array<{
                    accessibilityLabel?: string;
                  }>;
                }>;
              };
            };
          };
        };
      };
    };
    contents?: {
      twoColumnBrowseResultsRenderer?: {
        tabs?: Array<{
          tabRenderer?: {
            title?: string;
            selected?: boolean;
            content?: {
              richGridRenderer?: {
                contents?: Array<{
                  richItemRenderer?: {
                    content?: {
                      lockupViewModel?: {
                        contentId?: string;
                        metadata?: {
                          lockupMetadataViewModel?: {
                            title?: { content?: string };
                            metadata?: {
                              contentMetadataViewModel?: {
                                metadataRows?: Array<{
                                  metadataParts?: Array<{
                                    text?: { content?: string };
                                  }>;
                                }>;
                              };
                            };
                          };
                        };
                        contentImage?: {
                          thumbnailViewModel?: {
                            overlays?: Array<{
                              thumbnailBottomOverlayViewModel?: {
                                badges?: Array<{
                                  thumbnailBadgeViewModel?: { text?: string };
                                }>;
                              };
                            }>;
                          };
                        };
                      };
                      videoRenderer?: {
                        videoId?: string;
                        title?: { runs?: Array<{ text?: string }> };
                        publishedTimeText?: { simpleText?: string };
                        shortViewCountText?: { simpleText?: string };
                        viewCountText?: { simpleText?: string };
                        lengthText?: { simpleText?: string };
                      };
                    };
                  };
                }>;
              };
            };
          };
        }>;
      };
    };
  };

  let stats = DEFAULT_CHANNEL_STATS;
  const headerRows =
    data.header?.pageHeaderRenderer?.content?.pageHeaderViewModel?.metadata
      ?.contentMetadataViewModel?.metadataRows ?? [];
  for (const row of headerRows) {
    for (const part of row.metadataParts ?? []) {
      const parsed = parseStatsFromAccessibility(part.accessibilityLabel);
      if (parsed) {
        stats = parsed;
        break;
      }
    }
  }

  const tabs = data.contents?.twoColumnBrowseResultsRenderer?.tabs ?? [];
  const videosTab = tabs.find(t => t.tabRenderer?.title === 'Videos' || t.tabRenderer?.selected);
  const gridItems = videosTab?.tabRenderer?.content?.richGridRenderer?.contents ?? [];

  const videos: YouTubeVideo[] = [];
  const seen = new Set<string>();

  for (const item of gridItems) {
    const content = item.richItemRenderer?.content;
    if (!content) continue;

    if (content.lockupViewModel) {
      const lv = content.lockupViewModel;
      const id = lv.contentId?.trim();
      const title = lv.metadata?.lockupMetadataViewModel?.title?.content?.trim();
      if (!id || !title || seen.has(id)) continue;

      const metaRows =
        lv.metadata?.lockupMetadataViewModel?.metadata?.contentMetadataViewModel?.metadataRows ?? [];
      const parts = metaRows
        .flatMap(r => (r.metadataParts ?? []).map(p => p.text?.content?.trim() ?? ''))
        .filter(Boolean);

      let duration = '';
      for (const ov of lv.contentImage?.thumbnailViewModel?.overlays ?? []) {
        for (const badge of ov.thumbnailBottomOverlayViewModel?.badges ?? []) {
          if (badge.thumbnailBadgeViewModel?.text) {
            duration = badge.thumbnailBadgeViewModel.text.trim();
          }
        }
      }

      seen.add(id);
      videos.push({
        id,
        title,
        thumbnail: getBestThumbnail(id),
        url: `https://www.youtube.com/watch?v=${id}`,
        publishedText: parts[1] ?? '',
        viewCountText: normalizeViewText(parts[0]),
        duration,
      });
    } else if (content.videoRenderer) {
      const vr = content.videoRenderer;
      const id = vr.videoId?.trim();
      const title = vr.title?.runs?.[0]?.text?.trim();
      if (!id || !title || seen.has(id)) continue;

      seen.add(id);
      videos.push({
        id,
        title,
        thumbnail: getBestThumbnail(id),
        url: `https://www.youtube.com/watch?v=${id}`,
        publishedText: vr.publishedTimeText?.simpleText?.trim() ?? '',
        viewCountText: normalizeViewText(
          vr.shortViewCountText?.simpleText || vr.viewCountText?.simpleText,
        ),
        duration: vr.lengthText?.simpleText?.trim() ?? '',
      });
    }

    if (videos.length >= maxResults) break;
  }

  return videos.length > 0 ? { videos, stats } : null;
}

export async function fetchShivaScienceVideos(maxResults = 11): Promise<YouTubeFeedResponse> {
  const fetchedAt = new Date().toISOString();

  // 1. Official YouTube Data API v3 (if YOUTUBE_API_KEY is configured)
  try {
    const apiData = await fetchFromDataApi(maxResults);
    if (apiData) {
      return {
        channelName: SHIVA_SCIENCE_CHANNEL_NAME,
        channelHandle: SHIVA_SCIENCE_CHANNEL_HANDLE,
        channelId: SHIVA_SCIENCE_CHANNEL_ID,
        channelUrl: SHIVA_SCIENCE_CHANNEL_URL,
        stats: apiData.stats,
        source: 'api',
        fetchedAt,
        videos: apiData.videos,
      };
    }
  } catch {
    // Fall through to live channel page
  }

  // 2. Zero-key YouTube channel /videos page (includes live subscriber/video counts + duration + views)
  try {
    const scraped = await fetchFromChannelPage(maxResults);
    if (scraped) {
      return {
        channelName: SHIVA_SCIENCE_CHANNEL_NAME,
        channelHandle: SHIVA_SCIENCE_CHANNEL_HANDLE,
        channelId: SHIVA_SCIENCE_CHANNEL_ID,
        channelUrl: SHIVA_SCIENCE_CHANNEL_URL,
        stats: scraped.stats,
        source: 'scrape',
        fetchedAt,
        videos: scraped.videos,
      };
    }
  } catch {
    // Fall through to RSS
  }

  // 3. Zero-key YouTube Atom RSS Feed
  try {
    const rssVideos = await fetchFromRss(maxResults);
    if (rssVideos) {
      return {
        channelName: SHIVA_SCIENCE_CHANNEL_NAME,
        channelHandle: SHIVA_SCIENCE_CHANNEL_HANDLE,
        channelId: SHIVA_SCIENCE_CHANNEL_ID,
        channelUrl: SHIVA_SCIENCE_CHANNEL_URL,
        stats: DEFAULT_CHANNEL_STATS,
        source: 'rss',
        fetchedAt,
        videos: rssVideos,
      };
    }
  } catch {
    // Fall through to fallback
  }

  // 4. Last-known real uploads fallback
  return {
    channelName: SHIVA_SCIENCE_CHANNEL_NAME,
    channelHandle: SHIVA_SCIENCE_CHANNEL_HANDLE,
    channelId: SHIVA_SCIENCE_CHANNEL_ID,
    channelUrl: SHIVA_SCIENCE_CHANNEL_URL,
    stats: DEFAULT_CHANNEL_STATS,
    source: 'fallback',
    fetchedAt,
    videos: FALLBACK_YOUTUBE_VIDEOS.slice(0, maxResults),
  };
}
