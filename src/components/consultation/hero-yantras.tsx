'use client';

import type { CSSProperties } from 'react';

/**
 * Sacred Hero Yantra Pair flanking Param Pujya Bhaiyaji:
 * - Left (behind right shoulder): Maha Mrityunjaya Yantra with celestial silver-blue & white orbital energy
 * - Center (behind crown): Delicate golden halo arch with upward light ray (no opaque background circle)
 * - Right (behind left shoulder): Sri Yantra (Shree Yantra) with radiant solar-gold orbital energy
 */

function YantraDust({ variant }: { variant: 'mm' | 'sri' }) {
  const tint = variant === 'mm' ? '#C6E7FF' : '#FFE493';

  return (
    <g clipPath={`url(#${variant}DustBounds)`} pointerEvents="none">
      <defs>
        <clipPath id={`${variant}DustBounds`}>
          <circle cx="180" cy="180" r="86" />
        </clipPath>
        <filter id={`${variant}DustGlow`} x="-200%" y="-200%" width="500%" height="500%">
          <feDropShadow dx="0" dy="0" stdDeviation="1.6" floodColor={tint} />
        </filter>
      </defs>
      {Array.from({ length: 26 }, (_, i) => {
        // Round computed values so SSR and client serialize identical attributes.
        const round = (value: number) => Number(value.toFixed(2));
        const angle = i * 2.39996 + (variant === 'mm' ? 0 : 0.8);
        const radius = Math.sqrt((i + 0.5) / 26) * 75;
        const style = {
          '--dust-x': `${round(Math.sin(i * 4.7) * 22)}px`,
          '--dust-y': `${round(Math.cos(i * 3.1) * 26)}px`,
          animationDuration: `${round(4.5 + (i % 7) * 0.7)}s`,
          animationDelay: `${round(-i * 0.63)}s`,
        } as CSSProperties;

        return (
          <g key={i} className="cp-yantra-dust" style={style}>
            <circle
              cx={round(180 + Math.cos(angle) * radius)}
              cy={round(180 + Math.sin(angle) * radius)}
              r={i % 4 === 0 ? 1.5 : 0.85}
              fill={i % 3 === 0 ? '#FFFFFF' : tint}
              filter={`url(#${variant}DustGlow)`}
            />
          </g>
        );
      })}
    </g>
  );
}

/** Layered luminous strands with a sharp white core and a wider coloured bloom. */
function YantraEnergy({ variant }: { variant: 'mm' | 'sri' }) {
  const cool = variant === 'mm';
  const tint = cool ? '#A9D8FF' : '#FFD260';
  const glow = cool ? '#75BAFF' : '#FFB51F';
  const paths = [
    'M70 362 C-30 326 -35 162 28 58 C78 -24 230 -41 325 24 C410 83 409 259 329 346 C270 410 129 403 70 362',
    'M16 242 C-19 140 47 13 151 -12 C262 -40 374 45 386 161 C400 275 326 382 211 394 C109 405 21 341 16 242',
    'M103 -9 C216 -42 351 23 382 128 C415 242 354 348 251 381 C140 416 12 353 -14 244 C-36 150 14 29 103 -9',
  ];

  return (
    <>
      <defs>
        <linearGradient id={`${variant}Ribbon`} x1="5%" y1="90%" x2="95%" y2="10%">
          <stop offset="0%" stopColor={tint} stopOpacity="0.12" />
          <stop offset="24%" stopColor={tint} stopOpacity="0.95" />
          <stop offset="39%" stopColor="#FFFFFF" />
          <stop offset="52%" stopColor={tint} stopOpacity="0.35" />
          <stop offset="72%" stopColor="#FFFFFF" />
          <stop offset="88%" stopColor={tint} stopOpacity="0.9" />
          <stop offset="100%" stopColor={tint} stopOpacity="0.08" />
        </linearGradient>
        <filter id={`${variant}RibbonBloom`} x="-25%" y="-25%" width="150%" height="150%">
          <feDropShadow dx="0" dy="0" stdDeviation="5" floodColor={glow} floodOpacity="0.95" />
          <feDropShadow dx="0" dy="0" stdDeviation="1.3" floodColor={tint} />
        </filter>
      </defs>
      <g transform="translate(180 180) scale(1.1) translate(-180 -180)">
      {paths.map((d, i) => (
        <g key={d} className={`cp-orbit cp-orbit--${variant}-${i + 1}`}>
          <path d={d} stroke={glow} strokeWidth="9" opacity="0.17" filter={`url(#${variant}RibbonBloom)`} />
          <path d={d} stroke={`url(#${variant}Ribbon)`} strokeWidth={i === 0 ? 3.2 : 1.8} filter={`url(#${variant}RibbonBloom)`} />
          <path d={d} stroke="#FFFFFF" strokeWidth="0.85" strokeDasharray="230 95 110 240 170 410" opacity="0.98" />
          {Array.from({ length: 5 }, (_, j) => (
            <ellipse
              key={j}
              cx="180"
              cy="180"
              rx={196 + j * 3}
              ry={204 - j * 4}
              transform={`rotate(${i * 37 + j * 11} 180 180)`}
              stroke={j % 2 ? '#FFFFFF' : tint}
              strokeWidth={j % 2 ? 0.55 : 0.9}
              strokeDasharray={`${150 + j * 27} ${70 + j * 17} ${210 - j * 19} ${320 + j * 31}`}
              opacity={0.65 - j * 0.07}
            />
          ))}
          <g filter={`url(#${variant}RibbonBloom)`}>
            {[[62, 30], [298, 18], [383, 201], [279, 365], [37, 306]].map(([x, y], j) => (
              <g key={j} transform={`translate(${x} ${y})`}>
                <circle r={j % 2 ? 1.6 : 2.4} fill="#FFFFFF" />
                <path d="M-7 0 H7 M0 -9 V9" stroke={tint} strokeWidth="0.8" />
              </g>
            ))}
          </g>
        </g>
      ))}
      </g>
    </>
  );
}

export default function HeroYantras() {
  return (
    <>
      {/* Subtle golden halo arch behind Bhaiyaji's crown — hairline light only, no filled circle */}
      <svg
        className="cp-crown-arc"
        viewBox="0 0 360 220"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="crownArcGrad" x1="0%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#E6A92E" stopOpacity="0" />
            <stop offset="35%" stopColor="#F2B93B" stopOpacity="0.55" />
            <stop offset="85%" stopColor="#FFE89C" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.98" />
          </linearGradient>
          <linearGradient id="crownRayGrad" x1="0%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#FFD766" stopOpacity="0.85" />
            <stop offset="65%" stopColor="#FFF5CC" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
          <radialGradient id="crownStarGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
            <stop offset="35%" stopColor="#FFE17A" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#F2B93B" stopOpacity="0" />
          </radialGradient>
          <filter id="crownGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <g className="cp-connecting-light">
        {/* Outer delicate ring */}
        <path
          d="M 28 205 A 152 152 0 0 1 332 205"
          stroke="url(#crownArcGrad)"
          strokeWidth="2.4"
          filter="url(#crownGlow)"
          className="cp-crown-pulse"
        />
        <path
          d="M 42 205 A 138 138 0 0 1 318 205"
          stroke="url(#crownArcGrad)"
          strokeWidth="0.9"
          strokeDasharray="3 6"
          opacity="0.65"
        />
        {/* Light travels inward from each yantra towards the central glow. */}
        <g filter="url(#crownGlow)" strokeLinecap="round">
          <path d="M28 205 A152 152 0 0 1 180 53" pathLength="100" stroke="#D7EFFF" strokeWidth="2" className="cp-connecting-flow" />
          <path d="M332 205 A152 152 0 0 0 180 53" pathLength="100" stroke="#FFF1B2" strokeWidth="2" className="cp-connecting-flow cp-connecting-flow--gold" />
        </g>
        {/* Upward vertical crown ray */}
        <line
          x1="180"
          y1="145"
          x2="180"
          y2="4"
          stroke="url(#crownRayGrad)"
          strokeWidth="3.2"
          strokeLinecap="round"
          filter="url(#crownGlow)"
          className="cp-crown-ray cp-connecting-ray"
          pathLength="100"
        />
        <line
          x1="180"
          y1="145"
          x2="180"
          y2="16"
          stroke="#FFFFFF"
          strokeWidth="1.2"
          strokeLinecap="round"
          opacity="0.88"
        />
        {/* Crown peak star */}
        <circle cx="180" cy="53" r="18" fill="url(#crownStarGlow)" className="cp-crown-pulse" />
        <circle cx="180" cy="53" r="3" fill="#FFFFFF" />
        </g>
      </svg>

      {/* LEFT — Maha Mrityunjaya Yantra (viewer's left / Bhaiyaji's right shoulder) */}
      <div className="cp-yantra-wrap cp-yantra-wrap--mm" aria-hidden="true">
        <svg className="cp-yantra-svg" viewBox="-52 -52 464 464" fill="none">
          <defs>
            <radialGradient id="mmBackdrop" cx="50%" cy="48%" r="50%">
              <stop offset="0%" stopColor="#FFFCF3" stopOpacity="0.98" />
              <stop offset="58%" stopColor="#E5F0F8" stopOpacity="0.94" />
              <stop offset="82%" stopColor="#E5F0F8" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#E5F0F8" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="mmFrameGold" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#A96516" />
              <stop offset="28%" stopColor="#E9A52D" />
              <stop offset="52%" stopColor="#FFF2B8" />
              <stop offset="76%" stopColor="#DB9220" />
              <stop offset="100%" stopColor="#A96516" />
            </linearGradient>
            <linearGradient id="mmBrightGold" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFBE6" />
              <stop offset="50%" stopColor="#FFE08A" />
              <stop offset="100%" stopColor="#FFC64D" />
            </linearGradient>
            <radialGradient id="mmBodyGrad" cx="50%" cy="46%" r="54%">
              <stop offset="0%" stopColor="#D5A563" />
              <stop offset="60%" stopColor="#BE8548" />
              <stop offset="100%" stopColor="#A66D37" />
            </radialGradient>
            <radialGradient id="mmPetalGrad" cx="50%" cy="22%" r="78%">
              <stop offset="0%" stopColor="#D6A15D" />
              <stop offset="45%" stopColor="#BC8046" />
              <stop offset="100%" stopColor="#A36935" />
            </radialGradient>
            <linearGradient id="mmOrbitBlue1" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#4A90E2" stopOpacity="0" />
              <stop offset="32%" stopColor="#5FA8FF" stopOpacity="0.88" />
              <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.98" />
              <stop offset="78%" stopColor="#8AC7FF" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#4A90E2" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="mmOrbitBlue2" x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#72B8FF" stopOpacity="0" />
              <stop offset="38%" stopColor="#9ED2FF" stopOpacity="0.82" />
              <stop offset="54%" stopColor="#FFF7D6" stopOpacity="0.95" />
              <stop offset="76%" stopColor="#5BA0F5" stopOpacity="0.58" />
              <stop offset="100%" stopColor="#5BA0F5" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="mmOrbitWarm" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#75BAFF" stopOpacity="0" />
              <stop offset="45%" stopColor="#BCE1FF" stopOpacity="0.72" />
              <stop offset="72%" stopColor="#FFD970" stopOpacity="0.75" />
              <stop offset="100%" stopColor="#F4B83A" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="mmPulseStroke" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#87C8FF" stopOpacity="0" />
              <stop offset="45%" stopColor="#FFFFFF" stopOpacity="1" />
              <stop offset="100%" stopColor="#FFD86B" stopOpacity="0" />
            </linearGradient>
            <filter id="mmEnergyGlow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="5.5" result="blur1" />
              <feGaussianBlur stdDeviation="2" result="blur2" />
              <feMerge>
                <feMergeNode in="blur1" />
                <feMergeNode in="blur2" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="mmSoftShadow" x="-15%" y="-15%" width="130%" height="130%">
              <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#7A4815" floodOpacity="0.32" />
            </filter>
            <filter id="mmGoldGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="0" stdDeviation="1.1" floodColor="#FFBE3D" floodOpacity="0.7" />
            </filter>
          </defs>

          <circle cx="180" cy="180" r="218" fill="url(#mmBackdrop)" />

          <YantraEnergy variant="mm" />

          {/* Reference-inspired stepped Bhupura, eight-petal lotus and open Shatkona. */}
          <g filter="url(#mmSoftShadow)">
            <g strokeLinejoin="miter">
              {Array.from({ length: 4 }).map((_, i) => (
                <g key={`mm-gate-${i}`} transform={`rotate(${i * 90} 180 180)`}>
                  <path
                    d="M54 54 H138 V36 H96 V12 H264 V36 H222 V54 H306"
                    stroke="url(#mmFrameGold)"
                    strokeWidth="7"
                  />
                  <path
                    d="M54 54 H138 V36 H96 V12 H264 V36 H222 V54 H306"
                    stroke="url(#mmBrightGold)"
                    strokeWidth="3.5"
                  />
                  <path
                    d="M54 54 H138 V36 H96 V12 H264 V36 H222 V54 H306"
                    stroke="#FFF9D9"
                    strokeWidth="0.8"
                  />
                </g>
              ))}
            </g>

            {/* Broad pointed petals sit outside the circular sanctuary. */}
            {Array.from({ length: 8 }).map((_, i) => (
              <g key={`mm-petal-${i}`} transform={`rotate(${i * 45} 180 180)`}>
                <path
                  d="M140 96 C138 72 176 70 180 36 C184 70 222 72 220 96 C208 112 152 112 140 96 Z"
                  fill="url(#mmPetalGrad)"
                  stroke="url(#mmFrameGold)"
                  strokeWidth="4"
                />
                <path
                  d="M140 96 C138 72 176 70 180 36 C184 70 222 72 220 96"
                  stroke="url(#mmBrightGold)"
                  strokeWidth="1.8"
                />
              </g>
            ))}

            {/* Double gold ring, with no extra disc obscuring Om or the triangles. */}
            <circle cx="180" cy="180" r="96" fill="url(#mmBodyGrad)" stroke="url(#mmFrameGold)" strokeWidth="5" />
            <circle cx="180" cy="180" r="96" stroke="#FFEAB0" strokeWidth="1.2" />
            <circle cx="180" cy="180" r="89" stroke="#FFEAB0" strokeWidth="2" />

            <g filter="url(#mmGoldGlow)" strokeLinejoin="miter">
              <polygon points="180,94 254.5,223 105.5,223" stroke="#F5B83D" strokeWidth="4" />
              <polygon points="180,266 254.5,137 105.5,137" stroke="#F5B83D" strokeWidth="4" />
              <polygon points="180,94 254.5,223 105.5,223" stroke="#FFEAB0" strokeWidth="2.6" />
              <polygon points="180,266 254.5,137 105.5,137" stroke="#FFEAB0" strokeWidth="2.6" />
              <polygon points="180,94 254.5,223 105.5,223" stroke="#FFF9D9" strokeWidth="0.65" />
              <polygon points="180,266 254.5,137 105.5,137" stroke="#FFF9D9" strokeWidth="0.65" />
            </g>

            <text
              x="180"
              y="194"
              textAnchor="middle"
              className="cp-yantra-om"
              fill="#FFF0BC"
              filter="url(#mmGoldGlow)"
            >
              &#x950;
            </text>
          </g>
          <YantraDust variant="mm" />
        </svg>
      </div>

      {/* RIGHT — Sri Yantra / Shree Yantra (viewer's right / Bhaiyaji's left shoulder) */}
      <div className="cp-yantra-wrap cp-yantra-wrap--sri" aria-hidden="true">
        <svg className="cp-yantra-svg" viewBox="-52 -52 464 464" fill="none">
          <defs>
            <radialGradient id="sriBackdrop" cx="50%" cy="48%" r="50%">
              <stop offset="0%" stopColor="#FFFCF3" stopOpacity="0.98" />
              <stop offset="58%" stopColor="#FFF0CC" stopOpacity="0.94" />
              <stop offset="82%" stopColor="#FFF0CC" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#FFF0CC" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="sriFrameGold" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#A96516" />
              <stop offset="28%" stopColor="#E9A52D" />
              <stop offset="52%" stopColor="#FFF2B8" />
              <stop offset="76%" stopColor="#DB9220" />
              <stop offset="100%" stopColor="#A96516" />
            </linearGradient>
            <linearGradient id="sriBrightGold" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFBE6" />
              <stop offset="50%" stopColor="#FFE08A" />
              <stop offset="100%" stopColor="#FFC64D" />
            </linearGradient>
            <radialGradient id="sriBodyGrad" cx="50%" cy="46%" r="54%">
              <stop offset="0%" stopColor="#DFA958" />
              <stop offset="60%" stopColor="#C98A3F" />
              <stop offset="100%" stopColor="#B47332" />
            </radialGradient>
            <radialGradient id="sriPetal16Grad" cx="50%" cy="22%" r="78%">
              <stop offset="0%" stopColor="#DE865A" />
              <stop offset="45%" stopColor="#C86944" />
              <stop offset="100%" stopColor="#AE5035" />
            </radialGradient>
            <linearGradient id="sriOrbitGold1" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F59E0B" stopOpacity="0" />
              <stop offset="30%" stopColor="#FFBA2E" stopOpacity="0.92" />
              <stop offset="54%" stopColor="#FFFDF2" stopOpacity="0.98" />
              <stop offset="78%" stopColor="#FFD24D" stopOpacity="0.72" />
              <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="sriOrbitGold2" x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFB829" stopOpacity="0" />
              <stop offset="38%" stopColor="#FFD966" stopOpacity="0.88" />
              <stop offset="54%" stopColor="#FFFFFF" stopOpacity="0.96" />
              <stop offset="76%" stopColor="#E68A12" stopOpacity="0.62" />
              <stop offset="100%" stopColor="#E68A12" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="sriPulseStroke" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FFD45E" stopOpacity="0" />
              <stop offset="48%" stopColor="#FFFFFF" stopOpacity="1" />
              <stop offset="100%" stopColor="#FFB326" stopOpacity="0" />
            </linearGradient>
            <filter id="sriEnergyGlow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="5.5" result="blur1" />
              <feGaussianBlur stdDeviation="2" result="blur2" />
              <feMerge>
                <feMergeNode in="blur1" />
                <feMergeNode in="blur2" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="sriSoftShadow" x="-15%" y="-15%" width="130%" height="130%">
              <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#7A4815" floodOpacity="0.32" />
            </filter>
            <filter id="sriGoldGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="0" stdDeviation="1.1" floodColor="#FFBE3D" floodOpacity="0.7" />
            </filter>
          </defs>

          <circle cx="180" cy="180" r="218" fill="url(#sriBackdrop)" />

          <YantraEnergy variant="sri" />

          {/* Reference-inspired stepped gold enclosure and red lotus crown. */}
          <g filter="url(#sriSoftShadow)">
            {Array.from({ length: 4 }).map((_, i) => (
              <g key={`sri-gate-${i}`} transform={`rotate(${i * 90} 180 180)`} strokeLinejoin="miter">
                <path d="M54 54 H138 V36 H96 V12 H264 V36 H222 V54 H306" stroke="url(#sriFrameGold)" strokeWidth="7" />
                <path d="M54 54 H138 V36 H96 V12 H264 V36 H222 V54 H306" stroke="url(#sriBrightGold)" strokeWidth="3.5" />
                <path d="M54 54 H138 V36 H96 V12 H264 V36 H222 V54 H306" stroke="#FFF9D9" strokeWidth="0.8" />
              </g>
            ))}

            {/* Single ring of broad, pointed petals as in the supplied artwork. */}
            {Array.from({ length: 12 }).map((_, i) => (
              <g key={`sri-petal-${i}`} transform={`rotate(${i * 30} 180 180)`}>
                <path
                  d="M150 88 C146 65 176 65 180 36 C184 65 214 65 210 88 C202 105 158 105 150 88 Z"
                  fill="url(#sriPetal16Grad)"
                  stroke="url(#sriFrameGold)"
                  strokeWidth="4"
                />
                <path
                  d="M150 88 C146 65 176 65 180 36 C184 65 214 65 210 88"
                  stroke="url(#sriBrightGold)"
                  strokeWidth="1.8"
                />
              </g>
            ))}

            <circle cx="180" cy="180" r="102" fill="url(#sriBodyGrad)" stroke="url(#sriFrameGold)" strokeWidth="5" />
            <circle cx="180" cy="180" r="102" stroke="#FFEAB0" strokeWidth="1.2" />
            <circle cx="180" cy="180" r="96" stroke="#FFEAB0" strokeWidth="2" />

            {/* Four upward and five downward triangles spread across the sanctuary. */}
            <g filter="url(#sriGoldGlow)" strokeLinejoin="miter">
              {[
                '180,90 268,201 92,201',
                '180,116 246,222 114,222',
                '180,137 229,240 131,240',
                '180,154 209,188 151,188',
                '180,268 229,113 131,113',
                '180,237 245,134 115,134',
                '180,217 266,153 94,153',
                '180,199 209,165 151,165',
                '180,195 201,173 159,173',
              ].map((points, i) => (
                <g key={`sri-triangle-${i}`}>
                  <polygon points={points} fill="none" stroke="#F5B83D" strokeWidth="2.8" />
                  <polygon points={points} stroke="#FFEAB0" strokeWidth="1.5" />
                  <polygon points={points} stroke="#FFF9D9" strokeWidth="0.45" />
                </g>
              ))}
            </g>

            <circle cx="180" cy="180" r="7" fill="#FFD536" opacity="0.45" filter="url(#sriGoldGlow)" className="cp-yantra-bindu" />
            <circle cx="180" cy="180" r="3" fill="#FFF9A8" filter="url(#sriGoldGlow)" className="cp-yantra-bindu" />
          </g>
          <YantraDust variant="sri" />
        </svg>
      </div>
    </>
  );
}
