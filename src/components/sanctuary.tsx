'use client';

import Image from 'next/image';
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { devis } from '@/lib/devis';

const STEP = (Math.PI * 2) / 16;

// Arc-length lookup for ellipse (rx=42, ry=20) so all 16 Devis space evenly with no side bunching
const ORBIT_RX = 43;
const ORBIT_RY = 22;
const ORBIT_CY = 53;
const ARC_SAMPLES = 360;
const ARC_TABLE = (() => {
  const lengths = [0];
  let total = 0;
  let px = ORBIT_RX;
  let py = 0;
  for (let i = 1; i <= ARC_SAMPLES; i++) {
    const t = (i / ARC_SAMPLES) * Math.PI * 2;
    const x = Math.cos(t) * ORBIT_RX;
    const y = Math.sin(t) * ORBIT_RY;
    total += Math.hypot(x - px, y - py);
    lengths.push(total);
    px = x;
    py = y;
  }
  return { lengths, total };
})();

function ellipseAngleFromArc(rawAngle: number): number {
  const norm = ((rawAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  // Gently widen front (+π/2) spacing and bring back (-π/2) to a balanced 4-4 split behind the Shivling
  const warped = ((norm - 0.24 * Math.cos(norm)) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
  const targetLen = (warped / (Math.PI * 2)) * ARC_TABLE.total;
  let lo = 0;
  let hi = ARC_SAMPLES;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (ARC_TABLE.lengths[mid] < targetLen) lo = mid + 1;
    else hi = mid;
  }
  const prev = Math.max(0, lo - 1);
  const span = ARC_TABLE.lengths[lo] - ARC_TABLE.lengths[prev] || 1;
  const frac = (targetLen - ARC_TABLE.lengths[prev]) / span;
  return ((prev + frac) / ARC_SAMPLES) * Math.PI * 2;
}

// Deterministic organic variation for natural, non-repetitive abhishek drops
const LING_DROPS = [
  { left: 46, delay: 0.0, dur: 3.9, size: 4.5, drift: 'a' },
  { left: 53, delay: 1.4, dur: 4.6, size: 3.8, drift: 'b' },
  { left: 41, delay: 2.3, dur: 4.2, size: 5.0, drift: 'c' },
  { left: 58, delay: 0.7, dur: 4.9, size: 3.6, drift: 'd' },
  { left: 36, delay: 3.1, dur: 4.4, size: 4.2, drift: 'a' },
  { left: 62, delay: 1.9, dur: 5.1, size: 3.5, drift: 'c' },
  { left: 49, delay: 3.6, dur: 3.7, size: 4.8, drift: 'b' },
  { left: 44, delay: 2.7, dur: 4.7, size: 3.9, drift: 'd' },
  { left: 55, delay: 0.4, dur: 5.3, size: 4.0, drift: 'a' },
  { left: 32, delay: 1.7, dur: 4.5, size: 3.4, drift: 'b' },
] as const;

const CHANNEL_BEADS = [
  { delay: 0.0, dur: 3.6, y: 0, size: 4.0 },
  { delay: 0.9, dur: 4.3, y: 2, size: 3.4 },
  { delay: 1.7, dur: 3.9, y: -1, size: 4.4 },
  { delay: 2.5, dur: 4.6, y: 1, size: 3.2 },
  { delay: 3.1, dur: 4.1, y: 3, size: 3.8 },
] as const;

const BASIN_DROPS = [
  { left: 18, top: 44, size: 3.2, delay: 0.2, dur: 3.8 },
  { left: 26, top: 62, size: 2.6, delay: 1.5, dur: 4.4 },
  { left: 34, top: 76, size: 3.0, delay: 2.8, dur: 4.1 },
  { left: 66, top: 72, size: 3.4, delay: 0.9, dur: 4.7 },
  { left: 74, top: 58, size: 2.8, delay: 2.1, dur: 3.9 },
  { left: 82, top: 42, size: 3.1, delay: 3.2, dur: 4.5 },
  { left: 70, top: 28, size: 2.5, delay: 1.1, dur: 5.0 },
  { left: 28, top: 26, size: 2.7, delay: 2.4, dur: 4.2 },
] as const;

export default function Sanctuary() {
  const [rotation, setRotation] = useState(0);
  const [introDone, setIntroDone] = useState(false);
  const sceneRef = useRef<HTMLDivElement>(null);
  const target = useRef(0);
  const position = useRef(0);
  const frame = useRef(0);
  const drag = useRef<{ id: number; x: number; y: number; rotation: number; moved: boolean } | null>(null);
  const reducedMotion = useRef(false);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotion.current = media.matches;
    const introTimer = window.setTimeout(() => setIntroDone(true), media.matches ? 0 : 2900);
    const updateMotion = () => { reducedMotion.current = media.matches; };
    media.addEventListener('change', updateMotion);
    const scene = sceneRef.current;
    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey) return;
      event.preventDefault();
      const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      const units = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? scene!.clientHeight : 1;
      target.current -= Math.max(-180, Math.min(180, delta * units)) * 0.004;
    };
    scene?.addEventListener('wheel', onWheel, { passive: false });
    const animate = () => {
      const difference = target.current - position.current;
      if (Math.abs(difference) > 0.0001) {
        position.current += reducedMotion.current ? difference : difference * 0.12;
        setRotation(position.current);
      }
      frame.current = requestAnimationFrame(animate);
    };
    frame.current = requestAnimationFrame(animate);
    return () => {
      if (introTimer) window.clearTimeout(introTimer);
      cancelAnimationFrame(frame.current);
      scene?.removeEventListener('wheel', onWheel);
      media.removeEventListener('change', updateMotion);
    };
  }, []);

  function beginDrag(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, rotation: target.current, moved: false };
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const start = drag.current;
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.hypot(dx, dy) > 6 && !start.moved) {
      start.moved = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    if (start.moved) target.current = start.rotation - (Math.abs(dx) > Math.abs(dy) ? dx : dy) * 0.009;
  }

  function endDrag(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.id !== event.pointerId) return;
    if (drag.current.moved) target.current = Math.round(target.current / STEP) * STEP;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    window.setTimeout(() => { drag.current = null; }, 0);
  }

  return (
    <div id="home" className="page-shell">
      <header className="sacred-header" aria-label="Shiva Science Header">
        <div className="header-top">
          <a className="brand" href="#home" aria-label="Shiva Science home">
            <span className="brand-symbol" aria-hidden="true">ॐ</span>
            <h1>SHIVA <span>SCIENCE</span></h1>
          </a>
        </div>

        <div
          className={`sacred-scene${introDone ? ' intro-done' : ' intro-active'}`}
          ref={sceneRef}
          tabIndex={0}
          role="region"
          aria-roledescription="carousel"
          aria-label="Sixteen Chandra Devis around Shiva. Scroll, drag, or use arrow keys to rotate."
          onPointerDown={beginDrag}
          onPointerMove={moveDrag}
          onPointerUp={endDrag}
          onPointerCancel={() => { drag.current = null; }}
          onKeyDown={event => {
            if (['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
              event.preventDefault();
              if (event.key === 'Home') target.current = 0;
              else if (event.key === 'End') target.current = STEP;
              else target.current += ['ArrowRight', 'ArrowDown'].includes(event.key) ? STEP : -STEP;
            }
          }}
        >
          <div className="ambient-halo" aria-hidden="true" />
          <div className="orbital-path" aria-hidden="true" />
          <div className="shivling-wrap">
            <Image
              className="shivling-img"
              src="/resources/shiv_ling.png"
              alt="Shivling at the center of the sixteen Chandra Devis"
              width={1312}
              height={1199}
              sizes="(max-width: 600px) 250px, (max-width: 900px) 340px, 450px"
              preload
              draggable={false}
            />
            <div className="ling-droplets" aria-hidden="true">
              {LING_DROPS.map((drop, i) => (
                <span
                  key={i}
                  className={`ling-drop drift-${drop.drift}`}
                  style={{
                    '--left': `${drop.left}%`,
                    '--delay': `${drop.delay}s`,
                    '--dur': `${drop.dur}s`,
                    '--size': `${drop.size}px`,
                  } as CSSProperties}
                />
              ))}
            </div>
            <div className="basin-water" aria-hidden="true">
              <span className="basin-ripple r1" />
              <span className="basin-ripple r2" />
              <span className="basin-ripple r3" />
              {BASIN_DROPS.map((drop, i) => (
                <span
                  key={i}
                  className="basin-drop"
                  style={{
                    '--left': `${drop.left}%`,
                    '--top': `${drop.top}%`,
                    '--size': `${drop.size}px`,
                    '--delay': `${drop.delay}s`,
                    '--dur': `${drop.dur}s`,
                  } as CSSProperties}
                />
              ))}
            </div>
            <div className="channel-droplets" aria-hidden="true">
              {CHANNEL_BEADS.map((bead, i) => (
                <span
                  key={i}
                  className="channel-bead"
                  style={{
                    '--delay': `${bead.delay}s`,
                    '--dur': `${bead.dur}s`,
                    '--y': `${bead.y}px`,
                    '--size': `${bead.size}px`,
                  } as CSSProperties}
                />
              ))}
            </div>
            <div className="spout-water" aria-hidden="true"><i /><i /><i /></div>
            <div className="spout-splash" aria-hidden="true" />
          </div>
          {devis.map((devi, index) => {
            const rawAngle = index * STEP + rotation - Math.PI / 2;
            const angle = ellipseAngleFromArc(rawAngle);
            const depth = (Math.sin(angle) + 1) / 2;
            const frontBoost = Math.pow(depth, 3.2) * 0.28;
            const entryX = Math.cos(angle) * 280;
            const entryY = Math.sin(angle) * 165;
            const entryDelay = 1.05 + (index % 8) * 0.08;
            return (
              <button
                key={devi.number}
                className="devi"
                style={{
                  '--x': `${(50 + Math.cos(angle) * ORBIT_RX).toFixed(2)}%`,
                  '--y': `${(ORBIT_CY + Math.sin(angle) * ORBIT_RY).toFixed(2)}%`,
                  '--scale': (0.62 + depth * 0.42 + frontBoost).toFixed(3),
                  '--opacity': (0.66 + depth * 0.34).toFixed(3),
                  '--softness': `${((1 - depth) * 0.25).toFixed(2)}px`,
                  '--entry-x': `${entryX.toFixed(1)}px`,
                  '--entry-y': `${entryY.toFixed(1)}px`,
                  '--entry-delay': `${entryDelay.toFixed(2)}s`,
                  zIndex: 10 + Math.round(depth * 40),
                } as CSSProperties}
                aria-label={`${devi.hindiName}. Bring to the front.`}
                onClick={() => {
                  if (drag.current?.moved) return;
                  const desired = Math.PI - index * STEP;
                  const shortest = Math.atan2(Math.sin(desired - target.current), Math.cos(desired - target.current));
                  target.current += shortest;
                }}
              >
                <Image
                  src={devi.image}
                  alt={`देवी ${devi.hindiName}`}
                  width={1199}
                  height={1312}
                  sizes="(max-width: 600px) 54px, (max-width: 900px) 72px, 88px"
                  draggable={false}
                />
                <span className="devi-label">{devi.hindiName}</span>
              </button>
            );
          })}
        </div>
      </header>

      <main className="hero-wrapper">
        <section className="guru-section" aria-labelledby="guru-heading">
          <div className="guru-content">
            <p className="guru-eyebrow">Meet P.P. Bhaiyaji</p>
            <h2 id="guru-heading" className="guru-title">
              A Guide for Modern Seekers
            </h2>
            <p className="guru-text">
              P.P. Bhaiyaji brings the depth of ancient spiritual wisdom together
              with contemporary understanding, making meditation, sadhana, and
              healing accessible to all.
            </p>
            <p className="guru-text">
              Through practical guidance and lived experience at Shiva Science
              Charitable Trust, he helps seekers awaken their inner potential
              and live a more conscious, balanced, and fulfilling life.
            </p>
            <blockquote className="guru-quote">
              <p>
                &ldquo;Real transformation happens when knowledge becomes
                experience.&rdquo;
              </p>
              <cite>&mdash; P.P. Bhaiyaji</cite>
            </blockquote>
          </div>

          <div className="guru-media">
            <div className="guru-aura" aria-hidden="true" />
            <Image
              className="guru-image"
              src="/resources/bhaiyaji.png"
              alt="Guru P.P. Bhaiyaji"
              width={1254}
              height={1254}
              sizes="(max-width: 900px) 88vw, 480px"
            />
          </div>
        </section>
      </main>
    </div>
  );
}
