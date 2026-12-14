import { useMemo } from 'react';
import { HOME, MAP_BOX, PLACES, STATES } from '../usmap';

export type HeatKey = 'loans' | 'tuition' | 'income' | 'networth';
type Theme = 'dark' | 'light';

export interface MapItem { id: string; name: string; value: number; display: string }

/** Low → high colour for each measure: cool blue for the low end, a warm or green colour for the high end. */
const RAMPS: Record<Theme, Record<HeatKey, [string, string, string]>> = {
  dark: {
    loans: ['#4DA3FF', '#B07CFF', '#FF5C7A'],
    tuition: ['#4DA3FF', '#FFC66B', '#FF7A3D'],
    income: ['#4DA3FF', '#7FE0C8', '#5FE3A1'],
    networth: ['#FF5C7A', '#FFC66B', '#5FE3A1'],
  },
  light: {
    loans: ['#1E6FD9', '#7B5CD6', '#D6344F'],
    tuition: ['#1E6FD9', '#E08A1E', '#D9620B'],
    income: ['#1E6FD9', '#0F9B83', '#0E8F57'],
    networth: ['#D6344F', '#E08A1E', '#0E8F57'],
  },
};

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a: string, b: string, t: number) => {
  const A = hex(a), B = hex(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * Math.min(1, Math.max(0, t)))).join(' ')})`;
};

export function heatColor(theme: Theme, key: HeatKey, v: number, lo: number, hi: number) {
  const [a, m, b] = RAMPS[theme][key];
  const t = hi - lo < 1 ? 0.5 : (v - lo) / (hi - lo);
  return t < 0.5 ? mix(a, m, t * 2) : mix(m, b, (t - 0.5) * 2);
}

export function legendStops(theme: Theme, key: HeatKey) {
  return RAMPS[theme][key];
}

/** Great-circle distance in miles. */
export function milesFromHome(id: string) {
  const p = PLACES[id];
  if (!p) return 0;
  const R = 3958.8, toR = Math.PI / 180;
  const dLat = (p.lat - HOME.lat) * toR, dLon = (p.lon - HOME.lon) * toR;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(HOME.lat * toR) * Math.cos(p.lat * toR) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(a)));
}
export const cityOf = (id: string) => PLACES[id]?.city ?? '';

const DOT = 19, DOT_ON = 27;

/** Spread dots that sit on top of each other (New York, Boston) so each can be tapped; a thin line points back to the real spot. */
function relax(items: { id: string; x: number; y: number; r: number }[]) {
  const p = items.map((it) => ({ ...it, ox: it.x, oy: it.y }));
  for (let k = 0; k < 120; k++) {
    for (let i = 0; i < p.length; i++) {
      for (let j = i + 1; j < p.length; j++) {
        let dx = p[j].x - p[i].x, dy = p[j].y - p[i].y;
        let d = Math.hypot(dx, dy);
        const min = p[i].r + p[j].r + 5;
        if (d < min) {
          if (d < 0.01) { const a = (i * 2.4 + j) % (Math.PI * 2); dx = Math.cos(a); dy = Math.sin(a); d = 1; }
          const push = (min - d) / 2;
          p[i].x -= (dx / d) * push; p[i].y -= (dy / d) * push;
          p[j].x += (dx / d) * push; p[j].y += (dy / d) * push;
        }
      }
    }
    for (const q of p) { q.x += (q.ox - q.x) * 0.04; q.y += (q.oy - q.y) * 0.04; }
  }
  return p;
}

export function SchoolMap({ items, metric, theme, activeId, selectedId, onSelect, height = 230 }: {
  items: MapItem[]; metric: HeatKey; theme: Theme; activeId: string; selectedId: string; onSelect: (id: string) => void; height?: number;
}) {
  const vals = items.map((i) => i.value);
  const lo = Math.min(...vals), hi = Math.max(...vals);
  const color = (v: number) => heatColor(theme, metric, v, lo, hi);

  // One colour per state: the average of the schools inside it.
  const stateFill = useMemo(() => {
    const acc: Record<string, number[]> = {};
    for (const it of items) { const st = PLACES[it.id]?.state; if (st) (acc[st] ||= []).push(it.value); }
    return Object.fromEntries(Object.entries(acc).map(([k, v]) => [k, v.reduce((a, b) => a + b, 0) / v.length]));
  }, [items]);
  const stateFirst = useMemo(() => {
    const m: Record<string, string> = {};
    for (const it of items) { const st = PLACES[it.id]?.state; if (st && !m[st]) m[st] = it.id; }
    return m;
  }, [items]);

  const dots = useMemo(() => relax(items.filter((it) => PLACES[it.id]).map((it) => ({ id: it.id, x: PLACES[it.id].x, y: PLACES[it.id].y, r: it.id === selectedId ? DOT_ON : DOT }))), [items, selectedId]);
  const sel = dots.find((d) => d.id === selectedId);
  const selItem = items.find((i) => i.id === selectedId);
  const base = theme === 'dark' ? 'rgb(168 213 242 / .08)' : '#DDE3EC';
  const edge = theme === 'dark' ? '#070A11' : '#F7F9FC';
  const ink = theme === 'dark' ? '#EAF2FF' : '#0B1530';
  const pad = 26;
  const vb = `${MAP_BOX.x - pad} ${MAP_BOX.y - pad} ${MAP_BOX.w + pad * 2} ${MAP_BOX.h + pad * 2}`;
  const arc = sel && Math.hypot(sel.ox - HOME.x, sel.oy - HOME.y) > 30 ? (() => {
    const mx = (HOME.x + sel.ox) / 2, my = (HOME.y + sel.oy) / 2;
    const L = Math.hypot(sel.ox - HOME.x, sel.oy - HOME.y);
    const lift = Math.min(140, L * 0.28);
    return `M${HOME.x},${HOME.y} Q${mx},${my - lift} ${sel.ox},${sel.oy}`;
  })() : null;

  return (
    <svg viewBox={vb} width="100%" height={height} preserveAspectRatio="xMidYMid meet" role="img" aria-label={`Map of schools shaded by ${metric}`} data-testid="school-map" style={{ display: 'block', overflow: 'visible' }}>
      <g>
        {STATES.map((st) => {
          const v = stateFill[st.id];
          const has = v !== undefined;
          return (
            <path key={st.id} d={st.d} onClick={has ? () => onSelect(stateFirst[st.id]) : undefined}
              style={{ fill: has ? color(v) : base, fillOpacity: has ? (theme === 'dark' ? 0.42 : 0.5) : 1, stroke: edge, strokeWidth: 1.2, transition: 'fill .5s ease', cursor: has ? 'pointer' : 'default' }}>
              <title>{st.name}</title>
            </path>
          );
        })}
      </g>
      {arc && <path d={arc} fill="none" stroke={ink} strokeOpacity={0.55} strokeWidth={2.4} strokeDasharray="6 7" strokeLinecap="round" className="map-arc" />}
      <g aria-hidden="true">
        <circle cx={HOME.x} cy={HOME.y} r={34} fill="none" stroke={ink} strokeOpacity={0.35} strokeWidth={2} className="map-pulse" />
        <text x={HOME.x} y={HOME.y + 62} textAnchor="middle" fontSize={28} fontWeight={700} fill={ink} fillOpacity={0.7} letterSpacing={2}>HOME</text>
      </g>
      {dots.map((d) => (d.id !== selectedId && Math.hypot(d.x - d.ox, d.y - d.oy) > 6
        ? <line key={`l-${d.id}`} x1={d.ox} y1={d.oy} x2={d.x} y2={d.y} stroke={ink} strokeOpacity={0.35} strokeWidth={1.5} />
        : null))}
      {dots.map((d) => {
        const it = items.find((i) => i.id === d.id)!;
        const mine = d.id === activeId;
        return (
          <g key={d.id} onClick={() => onSelect(d.id)} style={{ cursor: 'pointer' }} data-testid={`dot-${d.id}`}>
            <circle cx={d.x} cy={d.y} r={36} fill="transparent" />
            <circle cx={d.x} cy={d.y} r={d.r} style={{ fill: color(it.value), stroke: mine ? ink : edge, strokeWidth: mine ? 4 : 3, transition: 'fill .5s ease, r .3s ease' }} />
          </g>
        );
      })}
      {sel && selItem && (() => {
        const label = `${selItem.name} · ${selItem.display}`;
        const w = label.length * 18.6 + 48;
        const above = sel.y - MAP_BOX.y > 90;
        const y = above ? sel.y - sel.r - 72 : sel.y + sel.r + 14;
        const x = Math.min(MAP_BOX.x + MAP_BOX.w - w / 2, Math.max(MAP_BOX.x + w / 2, sel.x));
        return (
          <g pointerEvents="none" className="map-tip">
            <rect x={x - w / 2} y={y} width={w} height={58} rx={29} fill={ink} />
            <text x={x} y={y + 39} textAnchor="middle" fontSize={33} fontWeight={650} fill={edge}>{label}</text>
          </g>
        );
      })()}
    </svg>
  );
}
