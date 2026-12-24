'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Bell,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  HeartPulse,
  MoreVertical,
  Play,
  SquarePlay,
  X,
} from 'lucide-react';
import {
  DEFAULT_CHANNEL_STATS,
  FALLBACK_YOUTUBE_VIDEOS,
  SHIVA_SCIENCE_CHANNEL_HANDLE,
  SHIVA_SCIENCE_CHANNEL_URL,
  type YouTubeChannelStats,
  type YouTubeFeedResponse,
  type YouTubeVideo,
} from '@/lib/youtube';
import '@/styles/youtube.css';

function YouTubeLotusOrnament({ width = 44, height = 26 }: { width?: number; height?: number }) {
  return (
    <svg viewBox="0 0 48 28" width={width} height={height} fill="none" aria-hidden="true">
      <path
        d="M24 3 C20.4 9.2, 20 16.4, 24 22.8 C28 16.4, 27.6 9.2, 24 3 Z"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinejoin="round"
      />
      <path
        d="M22.2 22.4 C16.2 19.4, 13.4 13.8, 13.4 7.8 C17.4 10.6, 20.6 15.6, 22.2 22.4 Z"
        stroke="currentColor"
        strokeWidth="1.55"
        strokeLinejoin="round"
      />
      <path
        d="M25.8 22.4 C31.8 19.4, 34.6 13.8, 34.6 7.8 C30.6 10.6, 27.4 15.6, 25.8 22.4 Z"
        stroke="currentColor"
        strokeWidth="1.55"
        strokeLinejoin="round"
      />
      <path
        d="M20.6 23.2 C13.2 22.6, 7.6 19, 4.8 13.6 C10.6 14.4, 16 17.6, 20.6 23.2 Z"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinejoin="round"
      />
      <path
        d="M27.4 23.2 C34.8 22.6, 40.4 19, 43.2 13.6 C37.4 14.4, 32 17.6, 27.4 23.2 Z"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function TrishulGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="21" height="21" fill="none" aria-hidden="true">
      <path d="M12 2.5V21.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M12 2.5L10 6H14L12 2.5Z" fill="currentColor" />
      <path
        d="M5.5 6C4.8 9.6 6.6 12.8 12 13.4C17.4 12.8 19.2 9.6 18.5 6"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M9.2 16.8H14.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function CornerLotusWatermark({ side }: { side: 'left' | 'right' }) {
  return (
    <svg
      className={`yt-bg-lotus is-${side}`}
      viewBox="0 0 260 220"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M130 20 C104 68, 102 122, 130 176 C158 122, 156 68, 130 20 Z"
        fill="rgba(229, 204, 164, 0.24)"
        stroke="rgba(181, 136, 53, 0.14)"
        strokeWidth="1.2"
      />
      <path
        d="M122 172 C76 148, 52 106, 52 54 C84 78, 108 118, 122 172 Z"
        fill="rgba(229, 204, 164, 0.2)"
        stroke="rgba(181, 136, 53, 0.12)"
        strokeWidth="1.1"
      />
      <path
        d="M138 172 C184 148, 208 106, 208 54 C176 78, 152 118, 138 172 Z"
        fill="rgba(229, 204, 164, 0.2)"
        stroke="rgba(181, 136, 53, 0.12)"
        strokeWidth="1.1"
      />
      <path
        d="M112 178 C62 176, 22 152, 8 108 C48 112, 86 136, 112 178 Z"
        fill="rgba(229, 204, 164, 0.16)"
        stroke="rgba(181, 136, 53, 0.11)"
        strokeWidth="1"
      />
      <path
        d="M148 178 C198 176, 238 152, 252 108 C212 112, 174 136, 148 178 Z"
        fill="rgba(229, 204, 164, 0.16)"
        stroke="rgba(181, 136, 53, 0.11)"
        strokeWidth="1"
      />
    </svg>
  );
}

function YouTubeRedIcon({ size = 18 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" aria-hidden="true">
      <rect x="2" y="5" width="20" height="14" rx="4.2" fill="#e1281d" />
      <path d="M10 9.1L15.6 12L10 14.9V9.1Z" fill="#fff" />
    </svg>
  );
}

function YouTubeWhitePillIcon() {
  return (
    <span className="yt-cta-play" aria-hidden="true">
      <Play size={13} fill="currentColor" strokeWidth={1.5} />
    </span>
  );
}

function VerifiedBadge() {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-label="Verified channel">
      <circle cx="10" cy="10" r="8.5" fill="#d38e1f" />
      <path
        d="M6.4 10.2L8.8 12.6L13.8 7.6"
        stroke="#fffdf8"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function VideoCard({
  video,
  isPinned = false,
  isClone = false,
  onPlay,
}: {
  video: YouTubeVideo;
  isPinned?: boolean;
  isClone?: boolean;
  onPlay: (video: YouTubeVideo) => void;
}) {
  return (
    <article
      className={`yt-card${isPinned ? ' is-pinned' : ''}${isClone ? ' is-clone' : ''}`}
      aria-hidden={isClone ? true : undefined}
    >
      <button
        type="button"
        className="yt-thumb-btn"
        onClick={() => onPlay(video)}
        tabIndex={isClone ? -1 : undefined}
        aria-label={`Play video: ${video.title}`}
      >
        <div className="yt-thumb">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={video.thumbnail}
            alt={video.title}
            loading={isPinned ? 'eager' : 'lazy'}
            className="yt-thumb-img"
          />
          <span className="yt-thumb-scrim" aria-hidden="true" />

          {isPinned && <span className="yt-badge-latest">Latest</span>}

          {video.duration && (
            <span className="yt-duration">
              <Play size={9} fill="currentColor" strokeWidth={1.5} aria-hidden="true" />
              <span>{video.duration}</span>
            </span>
          )}
        </div>
      </button>

      <div className="yt-card-body">
        <h3 className="yt-card-title">
          <button
            type="button"
            className="yt-title-btn"
            onClick={() => onPlay(video)}
            tabIndex={isClone ? -1 : undefined}
          >
            {video.title}
          </button>
        </h3>

        <div className="yt-card-footer">
          <div className="yt-channel-mini">
            <YouTubeRedIcon size={17} />
            <div className="yt-mini-meta">
              <span className="yt-mini-name">Shiva Science</span>
              <span className="yt-mini-stats">
                {video.viewCountText}
                {video.viewCountText && video.publishedText ? ' · ' : ''}
                {video.publishedText}
              </span>
            </div>
          </div>

          <a
            href={video.url}
            target="_blank"
            rel="noopener noreferrer"
            className="yt-more-link"
            tabIndex={isClone ? -1 : undefined}
            aria-label={`Open ${video.title} on YouTube`}
            title="Open on YouTube"
          >
            <MoreVertical size={15} strokeWidth={2} aria-hidden="true" />
          </a>
        </div>
      </div>
    </article>
  );
}

function MobileVideoCard({
  video,
  variant,
  onPlay,
  onSelect,
}: {
  video: YouTubeVideo;
  variant: 'prev' | 'active' | 'next';
  onPlay: (video: YouTubeVideo) => void;
  onSelect?: () => void;
}) {
  const handleCardAction = () => {
    if (variant === 'active') {
      onPlay(video);
    } else if (onSelect) {
      onSelect();
    }
  };

  return (
    <article
      className={`yt-mcard is-${variant}`}
      aria-hidden={variant !== 'active' ? true : undefined}
    >
      <button
        type="button"
        className="yt-mcard-thumb-btn"
        onClick={handleCardAction}
        tabIndex={variant === 'active' ? undefined : -1}
        aria-label={variant === 'active' ? `Play video: ${video.title}` : `Show video: ${video.title}`}
      >
        <div className="yt-mcard-thumb">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={video.thumbnail}
            alt={video.title}
            loading={variant === 'active' ? 'eager' : 'lazy'}
            className="yt-mcard-thumb-img"
          />
          <span className="yt-thumb-scrim" aria-hidden="true" />
          {video.duration && (
            <span className="yt-mcard-duration">{video.duration}</span>
          )}
        </div>
      </button>

      <div className="yt-mcard-body">
        <h3 className="yt-mcard-title">
          <button
            type="button"
            className="yt-mcard-title-btn"
            onClick={handleCardAction}
            tabIndex={variant === 'active' ? undefined : -1}
          >
            {video.title}
          </button>
        </h3>

        <div className="yt-mcard-footer">
          <div className="yt-mcard-mini">
            {variant === 'active' && <YouTubeRedIcon size={17} />}
            <div className="yt-mcard-meta">
              {variant === 'active' && <span className="yt-mcard-channel">Shiva Science</span>}
              <span className="yt-mcard-stats">
                {video.viewCountText}
                {video.viewCountText && video.publishedText ? ' · ' : ''}
                {video.publishedText}
              </span>
            </div>
          </div>

          {variant === 'active' && (
            <a
              href={video.url}
              target="_blank"
              rel="noopener noreferrer"
              className="yt-mcard-more"
              aria-label={`Open ${video.title} on YouTube`}
              title="Open on YouTube"
            >
              <MoreVertical size={15} strokeWidth={2} aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

const POLL_INTERVAL_MS = 5 * 60 * 1000;

export default function YouTubeSection() {
  const [videos, setVideos] = useState<YouTubeVideo[]>(FALLBACK_YOUTUBE_VIDEOS);
  const [stats, setStats] = useState<YouTubeChannelStats>(DEFAULT_CHANNEL_STATS);
  const [isPaused, setIsPaused] = useState(false);
  const [activeVideo, setActiveVideo] = useState<YouTubeVideo | null>(null);
  const [activeMobileIndex, setActiveMobileIndex] = useState(0);
  const [mobileDirection, setMobileDirection] = useState<1 | -1>(1);
  const [isMobilePaused, setIsMobilePaused] = useState(false);
  const scrollViewportRef = useRef<HTMLDivElement>(null);
  const touchStartXRef = useRef<number | null>(null);

  useEffect(() => {
    let cancelled = false;

    const fetchFeed = () => {
      fetch('/api/youtube?limit=11', { cache: 'no-store' })
        .then(res => (res.ok ? res.json() : null))
        .then((data: Partial<YouTubeFeedResponse> | null) => {
          if (!cancelled && data) {
            if (Array.isArray(data.videos) && data.videos.length > 0) {
              setVideos(data.videos);
            }
            if (data.stats?.subscriberText) {
              setStats(data.stats);
            }
          }
        })
        .catch(() => {
          // Keep last loaded videos visible on transient network failure
        });
    };

    fetchFeed();

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchFeed();
      }
    }, POLL_INTERVAL_MS);

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchFeed();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  useEffect(() => {
    if (!activeVideo) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActiveVideo(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeVideo]);

  const latestVideo = videos[0] ?? FALLBACK_YOUTUBE_VIDEOS[0];
  const scrollingVideos = videos.slice(1, 11);
  const totalMobileVideos = videos.length;
  const safeMobileIndex = totalMobileVideos > 0 ? activeMobileIndex % totalMobileVideos : 0;
  const prevMobileVideo =
    videos[(safeMobileIndex - 1 + totalMobileVideos) % totalMobileVideos] ?? latestVideo;
  const activeMobileVideo = videos[safeMobileIndex] ?? latestVideo;
  const nextMobileVideo = videos[(safeMobileIndex + 1) % totalMobileVideos] ?? latestVideo;

  const nudge = (direction: -1 | 1) => {
    const el = scrollViewportRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * 290, behavior: 'smooth' });
  };

  const stepMobile = (direction: -1 | 1) => {
    if (totalMobileVideos === 0) return;
    setMobileDirection(direction);
    setActiveMobileIndex(prev => (prev + direction + totalMobileVideos) % totalMobileVideos);
  };

  useEffect(() => {
    if (totalMobileVideos <= 1 || activeVideo || isMobilePaused) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        setMobileDirection(1);
        setActiveMobileIndex(prev => (prev + 1) % totalMobileVideos);
      }
    }, 1500);

    return () => window.clearInterval(timer);
  }, [totalMobileVideos, activeVideo, isMobilePaused]);

  const handleMobileTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    setIsMobilePaused(true);
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleMobileTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const startX = touchStartXRef.current;
    const endX = e.changedTouches[0]?.clientX ?? null;
    touchStartXRef.current = null;
    window.setTimeout(() => setIsMobilePaused(false), 1800);
    if (startX === null || endX === null) return;
    const delta = endX - startX;
    if (Math.abs(delta) < 36) return;
    stepMobile(delta < 0 ? 1 : -1);
  };

  return (
    <section
      id="youtube"
      className="yt-section"
      aria-labelledby="yt-heading"
    >
      <CornerLotusWatermark side="left" />
      <CornerLotusWatermark side="right" />

      <div className="yt-inner">
        <header className="yt-header">
          <div className="yt-ornament" aria-hidden="true">
            <span className="yt-ornament-line" />
            <span className="yt-lotus-icon">
              <YouTubeLotusOrnament />
            </span>
            <span className="yt-ornament-line" />
          </div>

          <p className="yt-eyebrow">Shiva Science Channel</p>

          <h2 id="yt-heading" className="yt-title">
            Divine Teachings &amp; Practices
          </h2>

          <p className="yt-subtitle">
            Discourses, meditations, chakra wisdom &amp; healing from our channel.
          </p>
        </header>

        {/* Channel Banner Bar */}
        <div className="yt-banner">
          <div className="yt-banner-identity">
            <div className="yt-banner-logo">
              <Image
                src="/resources/logo.png"
                alt="Shiva Science Channel"
                width={58}
                height={58}
                className="yt-banner-logo-img"
              />
            </div>
            <div className="yt-banner-text">
              <div className="yt-banner-name-row">
                <span className="yt-banner-name">Shiva Science</span>
                <VerifiedBadge />
              </div>
              <p className="yt-banner-handle">{SHIVA_SCIENCE_CHANNEL_HANDLE}</p>
              <p className="yt-banner-stats">
                {stats.subscriberText} &middot; {stats.videoCountText}
              </p>
            </div>
          </div>

          <div className="yt-banner-pillars" aria-label="Channel topics">
            <div className="yt-pillar">
              <SquarePlay size={21} strokeWidth={1.65} aria-hidden="true" />
              <span>Discourses<br />by P.P. Bhaiyaji</span>
            </div>
            <div className="yt-pillar">
              <YouTubeLotusOrnament width={28} height={19} />
              <span>Guided<br />Meditations</span>
            </div>
            <div className="yt-pillar">
              <TrishulGlyph />
              <span>Sadhana &amp;<br />Mantra Science</span>
            </div>
            <div className="yt-pillar">
              <HeartPulse size={21} strokeWidth={1.65} aria-hidden="true" />
              <span>Healing &amp;<br />Wellbeing</span>
            </div>
          </div>

          <div className="yt-banner-actions">
            <a
              href={`${SHIVA_SCIENCE_CHANNEL_URL}?sub_confirmation=1`}
              target="_blank"
              rel="noopener noreferrer"
              className="yt-subscribe-btn"
            >
              <span className="yt-sub-play" aria-hidden="true">
                <Play size={10} fill="currentColor" strokeWidth={1.5} />
              </span>
              <span>Subscribe</span>
            </a>
            <a
              href={`${SHIVA_SCIENCE_CHANNEL_URL}?sub_confirmation=1`}
              target="_blank"
              rel="noopener noreferrer"
              className="yt-bell-btn"
              aria-label="Turn on channel notifications on YouTube"
              title="Subscribe with notifications"
            >
              <Bell size={17} strokeWidth={1.9} aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Sticky Latest Video (Left) + Infinite Scrolling 10 Recent Videos (Right) */}
        <div className="yt-rail-shell">
          <button
            type="button"
            className="yt-arrow is-prev"
            aria-label="Scroll recent videos left"
            onClick={() => nudge(-1)}
          >
            <ChevronLeft size={20} strokeWidth={2.2} aria-hidden="true" />
          </button>

          <div className="yt-rail-layout">
            {/* Pinned / Sticky Latest Upload */}
            <div className="yt-pinned-slot">
              <VideoCard video={latestVideo} isPinned onPlay={setActiveVideo} />
            </div>

            {/* Infinite Scrolling Marquee of the other 10 Recent Uploads */}
            <div
              ref={scrollViewportRef}
              className="yt-marquee-viewport"
              onMouseEnter={() => setIsPaused(true)}
              onMouseLeave={() => setIsPaused(false)}
              onTouchStart={() => setIsPaused(true)}
              onTouchEnd={() => setIsPaused(false)}
            >
              <div className={`yt-marquee-track${isPaused ? ' is-paused' : ''}`}>
                {scrollingVideos.map(video => (
                  <VideoCard key={video.id} video={video} onPlay={setActiveVideo} />
                ))}
                {scrollingVideos.map(video => (
                  <VideoCard
                    key={`clone-${video.id}`}
                    video={video}
                    isClone
                    onPlay={setActiveVideo}
                  />
                ))}
              </div>
            </div>
          </div>

          <button
            type="button"
            className="yt-arrow is-next"
            aria-label="Scroll recent videos right"
            onClick={() => nudge(1)}
          >
            <ChevronRight size={20} strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>

        {/* Mobile-only centered peeking carousel */}
        <div className="yt-mobile-carousel">
          <div
            className={`yt-mobile-stage${mobileDirection < 0 ? ' is-dir-prev' : ' is-dir-next'}`}
            onTouchStart={handleMobileTouchStart}
            onTouchEnd={handleMobileTouchEnd}
            onMouseEnter={() => setIsMobilePaused(true)}
            onMouseLeave={() => setIsMobilePaused(false)}
          >
            <MobileVideoCard
              key={`prev-${prevMobileVideo.id}`}
              video={prevMobileVideo}
              variant="prev"
              onPlay={setActiveVideo}
              onSelect={() => stepMobile(-1)}
            />
            <MobileVideoCard
              key={`active-${activeMobileVideo.id}`}
              video={activeMobileVideo}
              variant="active"
              onPlay={setActiveVideo}
            />
            <MobileVideoCard
              key={`next-${nextMobileVideo.id}`}
              video={nextMobileVideo}
              variant="next"
              onPlay={setActiveVideo}
              onSelect={() => stepMobile(1)}
            />
          </div>

          <div className="yt-mobile-controls">
            <div className="yt-mobile-dots" aria-label="Video slide indicator">
              {videos.map((video, dotIdx) => (
                <button
                  key={video.id}
                  type="button"
                  className={`yt-mobile-dot${safeMobileIndex === dotIdx ? ' is-active' : ''}`}
                  aria-label={`Show video ${dotIdx + 1} of ${totalMobileVideos}`}
                  aria-current={safeMobileIndex === dotIdx ? 'true' : undefined}
                  onClick={() => {
                    setMobileDirection(dotIdx >= safeMobileIndex ? 1 : -1);
                    setActiveMobileIndex(dotIdx);
                  }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Bottom CTA */}
        <div className="yt-cta-wrap">
          <a
            href={SHIVA_SCIENCE_CHANNEL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="yt-cta"
          >
            <YouTubeWhitePillIcon />
            <span>Watch More on YouTube</span>
            <ArrowRight size={17} strokeWidth={2.1} aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* Inline Video Player Modal */}
      {activeVideo && (
        <div
          className="yt-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="yt-modal-title"
          onClick={() => setActiveVideo(null)}
        >
          <div className="yt-modal" onClick={e => e.stopPropagation()}>
            <div className="yt-modal-head">
              <h3 id="yt-modal-title" className="yt-modal-title">
                {activeVideo.title}
              </h3>
              <button
                type="button"
                className="yt-modal-close"
                aria-label="Close video player"
                onClick={() => setActiveVideo(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="yt-modal-player">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${activeVideo.id}?autoplay=1&rel=0`}
                title={activeVideo.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            </div>

            <div className="yt-modal-foot">
              <div className="yt-modal-meta">
                {activeVideo.publishedText && <span>{activeVideo.publishedText}</span>}
                {activeVideo.publishedText && activeVideo.viewCountText && (
                  <span aria-hidden="true">&middot;</span>
                )}
                {activeVideo.viewCountText && <span>{activeVideo.viewCountText}</span>}
              </div>
              <a
                href={activeVideo.url}
                target="_blank"
                rel="noopener noreferrer"
                className="yt-modal-ext"
              >
                <span>Open on YouTube</span>
                <ExternalLink size={13} strokeWidth={2} aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
