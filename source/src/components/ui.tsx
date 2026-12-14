import { useId, useRef } from 'react';

export function Crest({ monogram, accent, size = 44 }: { monogram: string; accent: [string, string]; size?: number }) {
  const id = useId().replace(/:/g, '');
  const fs = monogram.length >= 3 ? 11 : monogram.length === 2 ? 14 : 19;
  return (
    <svg width={size} height={size * 1.12} viewBox="0 0 40 45" aria-hidden="true">
      <defs>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={accent[0]} />
          <stop offset="1" stopColor={accent[1]} />
        </linearGradient>
        <linearGradient id={`s${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".45" />
          <stop offset=".5" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d="M20 1.5 37 6.5v15.2c0 10.1-7 17.8-17 21.8C10 39.5 3 31.8 3 21.7V6.5Z" fill={`url(#g${id})`} />
      <path d="M20 1.5 37 6.5v15.2c0 10.1-7 17.8-17 21.8C10 39.5 3 31.8 3 21.7V6.5Z" fill={`url(#s${id})`} />
      <path d="M20 4.6 34 8.8v12.9c0 8.4-5.7 15-14 18.6C11.7 36.7 6 30.1 6 21.7V8.8Z" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth=".8" />
      <text x="20" y="25.5" textAnchor="middle" fill="#fff" fontSize={fs} fontWeight="700" letterSpacing=".4"
        style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif' }}>{monogram}</text>
    </svg>
  );
}

export function Segmented<T extends string>({ value, options, onChange, label, layoutId }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string; layoutId: string }) {
  return (
    <div className="seg" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} role="radio" aria-checked={value === o.value} data-testid={`${layoutId}-${o.value}`} onClick={() => onChange(o.value)}>
          {value === o.value && <span className="thumb seg-pop" data-for={layoutId} />}
          <span style={{ position: 'relative' }}>{o.label}</span>
        </button>
      ))}
    </div>
  );
}

/** Number pill you can drag left/right to change, plus a slider bar. */
export function ScrubSlider({ label, value, min, max, step, onChange, format, hint, disabled, testId }: {
  label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void;
  format: (v: number) => string; hint?: string; disabled?: boolean; testId?: string;
}) {
  const start = useRef<{ x: number; v: number } | null>(null);
  const clamp = (v: number) => Math.min(max, Math.max(min, Math.round(v / step) * step));
  const pxPerStep = Math.max(2, 220 / ((max - min) / step));
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div className={disabled ? 'opacity-40 pointer-events-none' : ''}>
      <div className="flex items-center justify-between mb-1.5 gap-3">
        <span className="label">{label}</span>
        <span
          className="scrub tnum text-[13px] font-semibold px-2.5 py-1 rounded-lg whitespace-nowrap shrink-0"
          style={{ background: 'var(--fill)' }}
          role="spinbutton" tabIndex={0} aria-label={label} aria-valuenow={value} aria-valuemin={min} aria-valuemax={max}
          title="Drag left or right"
          onPointerDown={(e) => { (e.target as HTMLElement).setPointerCapture(e.pointerId); start.current = { x: e.clientX, v: value }; }}
          onPointerMove={(e) => { if (!start.current) return; onChange(clamp(start.current.v + ((e.clientX - start.current.x) / pxPerStep) * step)); }}
          onPointerUp={() => { start.current = null; }}
          onPointerCancel={() => { start.current = null; }}
          onKeyDown={(e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowUp') onChange(clamp(value + step)); if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') onChange(clamp(value - step)); }}
        >⟷ {format(value)}</span>
      </div>
      <input type="range" className="ar" min={min} max={max} step={step} value={value} aria-label={`${label} slider`} data-testid={testId}
        style={{ ['--p' as string]: `${pct}%` }} onChange={(e) => onChange(+e.target.value)} disabled={disabled} />
      {hint && <p className="text-[11px] mt-1" style={{ color: 'var(--ink-3)' }}>{hint}</p>}
    </div>
  );
}

export function Panel({ title, children, className = '', right, tour }: { title: string; children: React.ReactNode; className?: string; right?: React.ReactNode; tour?: string }) {
  return (
    <section className={`glass p-5 ${className}`} data-tour={tour}>
      <div className="flex items-center justify-between mb-4 gap-2">
        <h3 className="text-[15px] font-semibold tracking-tight">{title}</h3>
        {right}
      </div>
      <div className="space-y-5">{children}</div>
    </section>
  );
}
