import { useEffect, useRef } from 'react';
import bearLogo from '../assets/bear-logo.png';

/**
 * The Bear College mark drawn as glowing particles.
 *  - assemble: a small cluster of light flies out and settles into the bear (loading)
 *  - swirl:    a loose cluster that orbits and twinkles (refreshing); `progress` 0–1 grows it
 *  - dust:     the bear as drifting, thinning dust (offline)
 */
export type ParticleMode = 'assemble' | 'swirl' | 'dust';

let targetCache: { key: string; pts: [number, number][] } | null = null;
let logoImg: HTMLImageElement | null = null;
const sprites: Record<string, HTMLCanvasElement> = {};

function sprite(color: string, soft = false) {
  const key = `${color}|${soft}`;
  if (sprites[key]) return sprites[key];
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  if (soft) {
    // A calm dot: solid colour centre, short falloff, no white hot-spot.
    grd.addColorStop(0, color);
    grd.addColorStop(0.32, color);
    grd.addColorStop(0.55, color.replace(/rgb\(([^)]+)\)/, 'rgb($1 / .18)'));
    grd.addColorStop(1, 'rgba(0,0,0,0)');
  } else {
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(0.25, color);
    grd.addColorStop(1, 'rgba(0,0,0,0)');
  }
  g.fillStyle = grd; g.fillRect(0, 0, 32, 32);
  sprites[key] = c; return c;
}

function loadLogo(): Promise<HTMLImageElement> {
  if (logoImg?.complete) return Promise.resolve(logoImg);
  return new Promise((res) => { const im = new Image(); im.onload = () => { logoImg = im; res(im); }; im.src = bearLogo; });
}

/** Sample points inside the logo's shape, fitted (contain) into w×h. */
function targets(img: HTMLImageElement, w: number, h: number, step: number) {
  const key = `${w}x${h}x${step}`;
  if (targetCache?.key === key) return targetCache.pts;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  const sc = Math.min(w / img.width, h / img.height);
  const dw = img.width * sc, dh = img.height * sc;
  g.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
  const d = g.getImageData(0, 0, w, h).data;
  const pts: [number, number][] = [];
  for (let y = 0; y < h; y += step) for (let x = 0; x < w; x += step) if (d[(y * w + x) * 4 + 3] > 120) pts.push([x + (Math.random() - 0.5) * step, y + (Math.random() - 0.5) * step]);
  targetCache = { key, pts };
  return pts;
}

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

export function ParticleBear({ mode, width, height, count = 700, duration = 1500, progress = 1, tint = '#8FD3FF', soft, colors, className = '', style }: {
  mode: ParticleMode; width: number; height: number; count?: number; duration?: number; progress?: number; tint?: string;
  /** Calm look for small UI states: solid dots, no additive glow. `colors` = [main, accent] as rgb(r g b). */
  soft?: boolean; colors?: [string, string]; className?: string; style?: React.CSSProperties;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const prog = useRef(progress);
  prog.current = progress;
  useEffect(() => {
    const cv = ref.current; if (!cv) return undefined;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(width * dpr); cv.height = Math.round(height * dpr);
    const g = cv.getContext('2d')!;
    g.scale(dpr, dpr);
    let raf = 0, alive = true;
    const white = soft ? sprite(colors?.[0] ?? 'rgb(191 221 255)', true) : sprite('rgba(235,246,255,.9)');
    const teal = soft ? sprite(colors?.[1] ?? 'rgb(111 182 255)', true) : sprite(tint);
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    loadLogo().then((img) => {
      if (!alive) return;
      const pts = targets(img, Math.round(width), Math.round(height), Math.max(2, Math.round(Math.sqrt((width * height) / (count * 2.4)))));
      const n = mode === 'swirl' ? Math.min(count, soft ? 30 : 46) : Math.min(count, pts.length);
      const cx = width / 2, cy = mode === 'assemble' ? height * 0.36 : height / 2;
      const ps = Array.from({ length: n }, (_, i) => {
        const t = pts[Math.floor(Math.random() * pts.length)] ?? [cx, cy];
        const ang = Math.random() * Math.PI * 2, rad = Math.abs(rnd(-1, 1) * rnd(0, 1)) * Math.min(width, height) * 0.22;
        return {
          sx: cx + Math.cos(ang) * rad, sy: cy + Math.sin(ang) * rad * 0.8, tx: t[0], ty: t[1],
          d: rnd(0, 0.38), r: soft ? (i % 7 === 0 ? rnd(2, 2.6) : rnd(1.1, 1.7)) : i % 9 === 0 ? rnd(3.2, 5) : rnd(1.1, 2.4), seed: Math.random() * 1000,
          orb: rnd(0.15, 1), spd: rnd(0.6, 1.6) * (Math.random() < 0.5 ? -1 : 1), tealish: Math.random() < (soft ? 0.45 : 0.28),
        };
      });
      const t0 = performance.now();
      const frame = (now: number) => {
        if (!alive) return;
        const el = (now - t0) / 1000;
        g.clearRect(0, 0, width, height);
        g.globalCompositeOperation = soft ? 'source-over' : 'lighter';
        for (const p of ps) {
          let x = p.tx, y = p.ty, a = 1, r = p.r;
          if (mode === 'assemble') {
            const T = reduce ? 1 : (now - t0) / duration;
            const k = easeOut(Math.min(1, Math.max(0, (T - p.d) / 0.62)));
            const wob = (1 - k) * 10;
            x = p.sx + (p.tx - p.sx) * k + Math.sin(el * 3 + p.seed) * wob;
            y = p.sy + (p.ty - p.sy) * k + Math.cos(el * 2.6 + p.seed) * wob;
            a = 0.35 + 0.65 * Math.min(1, T * 2.2);
            r = p.r * (k > 0.98 ? 0.85 : 1);
          } else if (mode === 'swirl') {
            const pr = Math.max(0.15, prog.current);
            const R = (6 + p.orb * Math.min(width, height) * 0.34) * (0.55 + 0.45 * pr);
            const ang = p.seed + el * p.spd * 1.3;
            x = cx + Math.cos(ang) * R; y = cy + Math.sin(ang) * R * 0.78;
            a = (0.35 + 0.65 * Math.abs(Math.sin(el * 2.2 + p.seed))) * (0.4 + 0.6 * pr);
            r = p.r * (soft ? 1 : 1.25);
          } else {
            const amp = 2.5 + (p.seed % 7);
            x = p.tx + Math.sin(el * 0.9 + p.seed) * amp; y = p.ty + Math.cos(el * 0.7 + p.seed * 1.3) * amp - ((el * 4 + p.seed) % 14);
            a = 0.22 + 0.5 * Math.abs(Math.sin(el * 0.8 + p.seed));
          }
          g.globalAlpha = soft ? Math.min(1, a * 0.9) : a;
          const s = r * (soft ? 3.2 : 4.2);
          g.drawImage(p.tealish ? teal : white, x - s / 2, y - s / 2, s, s);
        }
        g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    });
    return () => { alive = false; cancelAnimationFrame(raf); };
  }, [mode, width, height, count, duration, tint]);
  return <canvas ref={ref} className={className} style={{ width, height, display: 'block', ...style }} aria-hidden="true" />;
}
