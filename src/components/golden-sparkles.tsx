'use client';

import { useEffect, useRef } from 'react';

interface DustParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  baseAlpha: number;
  phase: number;
  twinkleSpeed: number;
  swayAmp: number;
  swayFreq: number;
  life: number;
  maxLife: number;
}

function rand(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function getCount(width: number): number {
  if (width <= 767) return 20;
  if (width <= 1080) return 44;
  return 64;
}

function spawnDust(width: number, height: number, randomY = true): DustParticle {
  const isMobile = width <= 767;
  const driftUp = Math.random() < 0.72;
  const speedScale = rand(0.5, 1.1);
  return {
    x: rand(-16, width + 16),
    y: randomY ? rand(-16, height + 16) : driftUp ? height + rand(6, 28) : rand(-28, -6),
    vx: rand(-11, 11) * speedScale,
    vy: (driftUp ? -rand(7, 19) : rand(4, 12)) * speedScale,
    size: isMobile ? rand(0.45, 1.05) : rand(0.6, 1.5),
    baseAlpha: isMobile ? rand(0.48, 0.9) : rand(0.58, 0.96),
    phase: rand(0, Math.PI * 2),
    twinkleSpeed: rand(1.4, 3.1),
    swayAmp: rand(7, 20),
    swayFreq: rand(0.32, 0.74),
    life: randomY ? rand(0, 8) : 0,
    maxLife: rand(10, 20),
  };
}

export default function GoldenSparkles() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motionMq.matches) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let particles: DustParticle[] = [];
    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let running = !document.hidden;

    const initParticles = () => {
      const total = getCount(width);
      particles = [];
      for (let i = 0; i < total; i++) {
        particles.push(spawnDust(width, height, true));
      }
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const target = getCount(width);
      if (particles.length === 0 || Math.abs(particles.length - target) > 6) {
        initParticles();
      }
    };

    const drawDust = (p: DustParticle, alpha: number, glint: number) => {
      // Soft luminous white outer glow
      const haloR = p.size * (2.6 + glint * 1.4);
      const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, haloR);
      grad.addColorStop(0, `rgba(255, 255, 255, ${Math.min(1, alpha).toFixed(3)})`);
      grad.addColorStop(0.35, `rgba(255, 253, 246, ${(alpha * 0.68).toFixed(3)})`);
      grad.addColorStop(0.68, `rgba(244, 236, 218, ${(alpha * 0.24).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.x, p.y, haloR, 0, Math.PI * 2);
      ctx.fill();

      // Faint warm shadow-ring keeps white dust legible over bright ivory
      const coreR = Math.max(0.4, p.size * (0.68 + glint * 0.36));
      ctx.fillStyle = `rgba(186, 166, 128, ${(alpha * 0.22).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, coreR * 1.35, 0, Math.PI * 2);
      ctx.fill();

      // Pure shining white pinpoint center
      ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(1, alpha * (0.85 + glint * 0.45)).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, coreR * 0.92, 0, Math.PI * 2);
      ctx.fill();
    };

    const tick = (now: number) => {
      if (!running || motionMq.matches) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.life += dt;

        const swayX = Math.sin(elapsed * p.swayFreq + p.phase) * p.swayAmp * dt;
        const swayY = Math.cos(elapsed * p.swayFreq * 0.74 + p.phase) * (p.swayAmp * 0.24) * dt;
        p.x += p.vx * dt + swayX;
        p.y += p.vy * dt + swayY;

        const pad = 24;
        if (
          p.life >= p.maxLife ||
          p.x < -pad ||
          p.x > width + pad ||
          p.y < -pad ||
          p.y > height + pad
        ) {
          particles[i] = spawnDust(width, height, false);
          continue;
        }

        const lifeRatio = p.life / p.maxLife;
        let lifeEnvelope = 1;
        if (lifeRatio < 0.14) {
          lifeEnvelope = lifeRatio / 0.14;
        } else if (lifeRatio > 0.8) {
          lifeEnvelope = (1 - lifeRatio) / 0.2;
        }

        const wave = 0.5 + 0.5 * Math.sin(elapsed * p.twinkleSpeed + p.phase);
        const glint = Math.pow(wave, 3);
        const alpha = p.baseAlpha * lifeEnvelope * (0.28 + 0.72 * glint);

        if (alpha > 0.02) {
          drawDust(p, alpha, glint);
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        running = false;
        cancelAnimationFrame(rafId);
      } else if (!motionMq.matches) {
        running = true;
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    const onMotionChange = () => {
      if (motionMq.matches) {
        running = false;
        cancelAnimationFrame(rafId);
        ctx.clearRect(0, 0, width, height);
      } else if (!document.hidden) {
        running = true;
        lastTime = performance.now();
        resize();
        rafId = requestAnimationFrame(tick);
      }
    };

    resize();
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVisibilityChange);
    motionMq.addEventListener('change', onMotionChange);

    if (running) {
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      running = false;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      motionMq.removeEventListener('change', onMotionChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100vh',
        pointerEvents: 'none',
        zIndex: 36,
      }}
    />
  );
}
