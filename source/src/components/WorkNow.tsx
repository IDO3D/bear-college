import { BACHELOR_MAJORS, WORK_NOW_SOURCE, type BachelorMajor } from '../data';
import { fmt, type Settings } from '../model';

export interface WorkNowView {
  major: BachelorMajor;
  salary: number;
  custom: boolean;
  crossover: number | null;
  gradAt: (age: number) => number | null;
  workAt: (age: number) => number | null;
  gradMillion: number | null;
  workMillion: number | null;
  schoolEnd: number; // age when grad school ends
}

/** Grad school vs. starting work now, on the same assumptions. */
export function WorkNowCard({ v, s, setS, pathName, colors }: {
  v: WorkNowView; s: Settings; setS: React.Dispatch<React.SetStateAction<Settings>>; pathName: string;
  colors: { grad: string; work: string; up: string; down: string };
}) {
  const ages = [s.age + 9, 45, 60].filter((a, i, arr) => arr.indexOf(a) === i && a > s.age);
  const head = v.crossover === null
    ? { t: 'Working now stays ahead', d: `On these numbers, ${pathName} doesn’t catch up with starting work at ${fmt(v.salary)}.` }
    : v.crossover <= v.schoolEnd + 1
      ? { t: `Grad school pulls ahead by ${v.crossover}`, d: `Right after school, ${pathName} out-earns working now and stays ahead.` }
      : { t: `Grad school pulls ahead at ${v.crossover}`, d: `Working now leads until ${v.crossover}; after that ${pathName} stays ahead.` };

  return (
    <section className="glass p-5" data-testid="worknow">
      <div className="flex items-baseline justify-between gap-3">
        <div className="text-[15px] font-semibold">Grad school vs. working now</div>
        <div className="text-[11px]" style={{ color: 'var(--ink-3)' }}>Same assumptions</div>
      </div>
      <div className="display text-[22px] font-semibold tracking-tight leading-snug mt-3" data-testid="worknow-head">{head.t}</div>
      <p className="text-[12.5px] mt-1" style={{ color: 'var(--ink-2)' }}>{head.d}</p>

      <div className="mt-4 rounded-[18px] overflow-hidden hairline">
        <div className="grid grid-cols-[1fr_auto_auto] gap-x-4 px-3.5 py-2 text-[11px] font-semibold" style={{ color: 'var(--ink-3)', background: 'rgb(var(--fg-rgb) / .03)' }}>
          <span>Net worth at</span>
          <span className="flex items-center gap-1.5 justify-end"><i className="w-2.5 h-2.5 rounded-full" style={{ background: colors.grad }} />Grad school</span>
          <span className="flex items-center gap-1.5 justify-end"><i className="w-3 border-t-2 border-dashed" style={{ borderColor: colors.work }} />Work now</span>
        </div>
        {ages.map((a) => {
          const g = v.gradAt(a), w = v.workAt(a);
          if (g === null || w === null) return null;
          return (
            <div key={a} className="grid grid-cols-[1fr_auto_auto] gap-x-4 px-3.5 py-2.5 text-[13.5px] tnum" style={{ borderTop: '1px solid var(--grid)' }}>
              <span style={{ color: 'var(--ink-2)' }}>Age {a}</span>
              <span className="font-semibold text-right min-w-[64px]" style={{ color: g >= w ? colors.up : g < 0 ? colors.down : 'var(--ink)' }}>{fmt(g)}</span>
              <span className="font-semibold text-right min-w-[64px]" style={{ color: w > g ? colors.up : w < 0 ? colors.down : 'var(--ink)' }}>{fmt(w)}</span>
            </div>
          );
        })}
        <div className="grid grid-cols-[1fr_auto_auto] gap-x-4 px-3.5 py-2.5 text-[13.5px] tnum" style={{ borderTop: '1px solid var(--grid)' }}>
          <span style={{ color: 'var(--ink-2)' }}>Reaches $1M</span>
          <span className="font-semibold text-right min-w-[64px]">{v.gradMillion ? `Age ${v.gradMillion}` : '—'}</span>
          <span className="font-semibold text-right min-w-[64px]">{v.workMillion ? `Age ${v.workMillion}` : '—'}</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5 mt-4">
        <label className="block min-w-0">
          <span className="block text-[11.5px] font-semibold mb-1.5" style={{ color: 'var(--ink-3)' }}>Your undergrad major</span>
          <span className="relative block">
            <select value={v.major.id} onChange={(e) => setS((p) => ({ ...p, baseMajor: e.target.value, baseSalary: null }))} data-testid="worknow-major"
              className="w-full rounded-2xl pl-3.5 pr-8 py-2.5 text-[16px] outline-none hairline appearance-none truncate"
              style={{ background: 'rgb(var(--fg-rgb) / .04)', color: 'var(--ink)', WebkitAppearance: 'none', WebkitTextFillColor: 'var(--ink)' }}>
              {BACHELOR_MAJORS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
            </select>
            <svg className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--ink-3)' }} aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
          </span>
        </label>
        <label className="block min-w-0">
          <span className="block text-[11.5px] font-semibold mb-1.5" style={{ color: 'var(--ink-3)' }}>Starting salary</span>
          <span className="relative block">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[16px]" style={{ color: 'var(--ink-3)' }}>$</span>
            <input type="text" inputMode="numeric" value={v.salary.toLocaleString('en-US')} data-testid="worknow-salary"
              onChange={(e) => { const n = Number(e.target.value.replace(/[^0-9]/g, '')); setS((p) => ({ ...p, baseSalary: n > 0 ? Math.min(n, 1_000_000) : null })); }}
              className="w-full rounded-2xl pl-7 pr-3 py-2.5 text-[16px] outline-none hairline tnum" style={{ background: 'rgb(var(--fg-rgb) / .04)', color: 'var(--ink)' }} />
          </span>
        </label>
      </div>
      {v.custom && (
        <button className="text-[12px] font-medium mt-2" style={{ color: 'var(--accent-soft)' }} onClick={() => setS((p) => ({ ...p, baseSalary: null }))} data-testid="worknow-reset">
          Use the {v.major.label.toLowerCase()} median ({fmt(v.major.salary)})
        </button>
      )}
      <p className="text-[11px] leading-relaxed mt-3" style={{ color: 'var(--ink-3)' }}>
        {v.custom ? 'Your salary.' : `Median for ${v.major.label.toLowerCase()} grads.`} Source: {WORK_NOW_SOURCE}. Both paths use the same raises, taxes, investment return and living costs (capped at 90% of take-home pay); working now has no grad-school loans. Estimates, not financial advice.
      </p>
    </section>
  );
}
