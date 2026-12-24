'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Flame,
  Heart,
  MapPin,
  Sparkles,
  SunMedium,
  Users,
  X,
} from 'lucide-react';
import '@/styles/ashram.css';

interface AshramPhoto {
  id: string;
  title: string;
  caption: string;
  src: string;
  icon: 'pin' | 'sun' | 'flame' | 'sparkles' | 'heart';
}

const ASHRAM_PHOTOS: Record<'leftTop' | 'leftBottom' | 'center' | 'rightTop' | 'rightBottom', AshramPhoto> = {
  leftTop: {
    id: 'satsang',
    title: 'Guided Satsang',
    caption: 'Interactive discourses and spiritual Q&A with P.P. Bhaiyaji at Dhamse Ashram.',
    src: '/resources/ashram-satsang.webp',
    icon: 'sun',
  },
  leftBottom: {
    id: 'abhishek',
    title: 'Sacred Abhishek',
    caption: 'Devotees offering sacred abhishek to the Shivling during ashram sadhana.',
    src: '/resources/ashram-abhishek.webp',
    icon: 'flame',
  },
  center: {
    id: 'meditation-hall',
    title: 'Meditation Halls',
    caption: 'Spacious meditation hall at Dhamse Ashram where seekers practice together under P.P. Bhaiyaji.',
    src: '/resources/ashram-meditation-hall.webp',
    icon: 'pin',
  },
  rightTop: {
    id: 'healing',
    title: 'Energy Healing',
    caption: 'Hands-on pendulum dowsing, chakra balancing and vibrational healing sessions.',
    src: '/resources/ashram-healing.webp',
    icon: 'sparkles',
  },
  rightBottom: {
    id: 'guidance',
    title: 'Personal Guidance',
    caption: 'Warm, compassionate one-on-one spiritual support from P.P. Bhaiyaji and team.',
    src: '/resources/ashram-guidance.webp',
    icon: 'heart',
  },
};

function AshramLotusOrnament({ width = 44, height = 26 }: { width?: number; height?: number }) {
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

function CornerLotusWatermark({ side }: { side: 'left' | 'right' }) {
  return (
    <svg
      className={`ashram-bg-lotus is-${side}`}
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

function PhotoGlyph({ type }: { type: AshramPhoto['icon'] }) {
  if (type === 'pin') return <MapPin size={16} strokeWidth={2.1} aria-hidden="true" />;
  if (type === 'sun') return <SunMedium size={16} strokeWidth={2.1} aria-hidden="true" />;
  if (type === 'flame') return <Flame size={16} strokeWidth={2.1} aria-hidden="true" />;
  if (type === 'sparkles') return <Sparkles size={16} strokeWidth={2.1} aria-hidden="true" />;
  return <Heart size={16} strokeWidth={2.1} aria-hidden="true" />;
}

function MeditateIcon() {
  return (
    <svg viewBox="0 0 32 32" width="32" height="32" fill="currentColor" aria-hidden="true">
      <circle cx="16" cy="7.5" r="3.2" />
      <path d="M16 12.2c-2.6 0-4.4 1.5-5.3 3.9l-2 4.6-3.1 1.4a1.6 1.6 0 0 0 .7 3.1h2.4l3.5-1.1c.6.9 1.6 1.5 2.8 1.5h2c1.2 0 2.2-.6 2.8-1.5l3.5 1.1h2.4a1.6 1.6 0 0 0 .7-3.1l-3.1-1.4-2-4.6c-.9-2.4-2.7-3.9-5.3-3.9Z" />
    </svg>
  );
}

function PhotoTile({
  photo,
  variant = 'side',
  onOpen,
}: {
  photo: AshramPhoto;
  variant?: 'side' | 'center';
  onOpen: (photo: AshramPhoto) => void;
}) {
  return (
    <button
      type="button"
      className={`ashram-tile is-${variant}`}
      onClick={() => onOpen(photo)}
      aria-label={`View photo: ${photo.title}`}
    >
      <Image
        src={photo.src}
        alt={photo.title}
        fill
        sizes={
          variant === 'center'
            ? '(max-width: 900px) 100vw, 50vw'
            : '(max-width: 900px) 50vw, 25vw'
        }
        className="ashram-tile-img"
      />
      <span className="ashram-tile-scrim" aria-hidden="true" />
      <span className="ashram-tile-label">
        <PhotoGlyph type={photo.icon} />
        <span>{photo.title}</span>
      </span>
    </button>
  );
}

const FEATURES = [
  {
    id: 'chakra',
    label: ['Chakra Meditation', 'Programs'],
    icon: 'meditate',
  },
  {
    id: 'healing',
    label: ['Healing &', 'Divine Sessions'],
    icon: 'lotus',
  },
  {
    id: 'satsang',
    label: ['Spiritual Satsang', '& Events'],
    icon: 'users',
  },
  {
    id: 'wisdom',
    label: ['Sacred Knowledge', '& Wisdom'],
    icon: 'book',
  },
  {
    id: 'community',
    label: ['A Supportive', 'Spiritual Community'],
    icon: 'heart',
  },
] as const;

export default function AshramSection() {
  const [selectedPhoto, setSelectedPhoto] = useState<AshramPhoto | null>(null);

  useEffect(() => {
    if (!selectedPhoto) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelectedPhoto(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedPhoto]);

  return (
    <section
      id="ashram"
      className="ashram-section"
      aria-labelledby="ashram-heading"
    >
      <CornerLotusWatermark side="left" />
      <CornerLotusWatermark side="right" />

      {/* Subtle golden misty hills at bottom (no Shiva — Shiva stays only in footer) */}
      <div className="ashram-hills" aria-hidden="true">
        <svg viewBox="0 0 1440 120" preserveAspectRatio="none" fill="none">
          <path
            d="M0 78 C160 40, 340 82, 540 54 C740 26, 940 72, 1140 44 C1280 24, 1380 48, 1440 36 L1440 120 L0 120 Z"
            fill="rgba(218, 192, 152, 0.28)"
          />
          <path
            d="M0 94 C180 68, 380 96, 620 72 C840 50, 1060 88, 1280 66 C1360 58, 1410 64, 1440 60 L1440 120 L0 120 Z"
            fill="rgba(202, 170, 124, 0.22)"
          />
        </svg>
      </div>

      <div className="ashram-inner">
        <header className="ashram-header">
          <div className="ashram-ornament" aria-hidden="true">
            <span className="ashram-ornament-line" />
            <span className="ashram-lotus-icon">
              <AshramLotusOrnament />
            </span>
            <span className="ashram-ornament-line" />
          </div>

          <h2 id="ashram-heading" className="ashram-title">
            Life at Dhamse Ashram
          </h2>

          <p className="ashram-subtitle">
            A sacred space to meditate, heal and transform
          </p>
        </header>

        {/* Bento Gallery Grid */}
        <div className="ashram-grid">
          <div className="ashram-col-side">
            <PhotoTile photo={ASHRAM_PHOTOS.leftTop} onOpen={setSelectedPhoto} />
            <PhotoTile photo={ASHRAM_PHOTOS.leftBottom} onOpen={setSelectedPhoto} />
          </div>

          <div className="ashram-col-center">
            <PhotoTile photo={ASHRAM_PHOTOS.center} variant="center" onOpen={setSelectedPhoto} />
          </div>

          <div className="ashram-col-side">
            <PhotoTile photo={ASHRAM_PHOTOS.rightTop} onOpen={setSelectedPhoto} />
            <PhotoTile photo={ASHRAM_PHOTOS.rightBottom} onOpen={setSelectedPhoto} />
          </div>
        </div>

        {/* 5 Feature Highlights Row */}
        <ul className="ashram-features" aria-label="Highlights of Dhamse Ashram">
          {FEATURES.map(feature => (
            <li key={feature.id} className="ashram-feature">
              <span className="ashram-feature-icon" aria-hidden="true">
                {feature.icon === 'meditate' && <MeditateIcon />}
                {feature.icon === 'lotus' && <AshramLotusOrnament width={42} height={26} />}
                {feature.icon === 'users' && <Users size={29} strokeWidth={1.8} />}
                {feature.icon === 'book' && <BookOpen size={29} strokeWidth={1.8} />}
                {feature.icon === 'heart' && <Heart size={28} strokeWidth={1.9} />}
              </span>
              <span className="ashram-feature-label">
                {feature.label[0]}
                <br />
                {feature.label[1]}
              </span>
            </li>
          ))}
        </ul>

        {/* Primary CTA */}
        <div className="ashram-cta-wrap">
          <a
            href="https://shivascience.com/gallery/"
            target="_blank"
            rel="noopener noreferrer"
            className="ashram-cta"
          >
            <span>Explore Ashram Life</span>
            <ArrowRight size={17} strokeWidth={2.1} aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* Lightbox Modal */}
      {selectedPhoto && (
        <div
          className="ashram-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ashram-modal-title"
          onClick={() => setSelectedPhoto(null)}
        >
          <div className="ashram-modal" onClick={e => e.stopPropagation()}>
            <button
              type="button"
              className="ashram-modal-close"
              aria-label="Close photo"
              onClick={() => setSelectedPhoto(null)}
            >
              <X size={18} />
            </button>
            <div className="ashram-modal-media">
              <Image
                src={selectedPhoto.src}
                alt={selectedPhoto.title}
                fill
                sizes="(max-width: 767px) 94vw, 860px"
                className="ashram-modal-img"
              />
            </div>
            <div className="ashram-modal-body">
              <h3 id="ashram-modal-title" className="ashram-modal-title">
                {selectedPhoto.title}
              </h3>
              <p className="ashram-modal-caption">{selectedPhoto.caption}</p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
