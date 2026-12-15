import { motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { Bar, CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ACCELERATORS, ROADMAP, TRACK_SUFFIX, type AccelId, type Track } from '../data';
import { accelApplies, fmt, fmtFull, simulate, type Result, type Settings } from '../model';
import { SERIES_COLORS } from './TrajectoryChart';
import { ScrubSlider } from './ui';

const EXP = [
  { key: 'taxes', label: 'Taxes', color: '#8E8E93' },
  { key: 'school', label: 'Tuition', color: '#BF5AF2' },
  { key: 'living', label: 'Living', color: '#FF9F0A' },
  { key: 'childcare', label: 'Childcare', color: '#FF6482' },
  { key: 'loanPayments', label: 'Loan payments', color: '#FF375F' },
] as const;

interface Props {
  active: Result;
  track: Track;
  series: { key: string; label: string; result: Result }[];
  s: Settings;
  setS: React.Dispatch<React.SetStateAction<Settings>>;
}

export function RoadToMillion({ active, track, series, s, setS }: Props) {
  const [showAll, setShowAll] = useState(false);
  const r = active;
  const kind = r.school.kind;
  const yearsTo = r.millionYear;

  const effects = useMemo(() => ACCELERATORS.map((a) => {
    const applies = accelApplies(a.id, r.school);
    if (!applies) return { a, applies, delta: 0, enabled: s.accel.includes(a.id) };
    const enabled = s.accel.includes(a.id);
    const withA = simulate(r.school, track, { ...s, accel: enabled ? s.accel : [...s.accel, a.id] });
    const without = simulate(r.school, track, { ...s, accel: s.accel.filter((x) => x !== a.id) });
    const yOn = withA.millionYear ?? 99, yOff = without.millionYear ?? 99;
    return { a, applies, delta: yOff - yOn, enabled, nwGain: withA.rows[Math.min(9, withA.rows.length - 1)].netWorth - without.rows[Math.min(9, without.rows.length - 1)].netWorth };
  }), [r.school, track, s]);

  const toggle = (id: AccelId) => setS((p) => ({ ...p, accel: p.accel.includes(id) ? p.accel.filter((x) => x !== id) : [...p.accel, id] }));
  const allOn = () => setS((p) => ({ ...p, accel: ACCELERATORS.filter((a) => accelApplies(a.id, r.school)).map((a) => a.id) }));

  const data = r.rows.map((row) => ({ ...row, label: `${row.age}` }));
  const tableRows = showAll ? r.rows : r.rows.slice(0, Math.min(r.rows.length, Math.max(10, (yearsTo ?? 10))));

  return (
    <section className="mt-10" data-tour="million">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
        <div>
          <div className="eyebrow mb-1.5">Road to $1 million · {r.school.short}{kind === 'law' ? (track === 'jdm' ? ' JD-Master’s' : TRACK_SUFFIX[track]) : kind === 'ms' ? '' : kind === 'phd' ? ' Ph.D.' : TRACK_SUFFIX[kind]}</div>
          <h2 className="text-[30px] sm:text-[36px] font-semibold tracking-[-0.02em] leading-tight" data-testid="million-headline">
            {yearsTo ? <>You reach <span style={{ color: 'var(--accent)' }}>$1M</span> at age <span className="tnum">{r.millionAge}</span></> : <>$1M isn’t reached by age {s.age + r.rows.length}</>}
          </h2>
          <p className="text-[15px] mt-1" style={{ color: 'var(--ink-2)' }}>
            {yearsTo ? <><b className="tnum" style={{ color: 'var(--ink)' }}>{yearsTo} years</b> from the start of grad school: {r.schoolYears} in school, {yearsTo - r.schoolYears} working. Savings invested at {Math.round(s.ret * 1000) / 10}% a year.</>
              : <>Try a higher-paying career, a scholarship or the speed-ups below.</>}
          </p>
        </div>
        {series.length > 1 && (
          <div className="flex flex-wrap gap-2">
            {series.map((x, i) => (
              <span key={x.key} className="glass !rounded-full px-3 py-1.5 text-[12.5px] font-medium flex items-center gap-2">
                <i className="w-2.5 h-2.5 rounded-full" style={{ background: SERIES_COLORS[i] }} />{x.label}
                <b className="tnum">{x.result.millionAge ? `age ${x.result.millionAge}` : 'not reached'}</b>
              </span>
            ))}
          </div>
        )}
      </div>

      <Goal r={r} s={s} setS={setS} />

      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="glass p-5 sm:p-6 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <h3 className="text-[17px] font-semibold tracking-tight">Income vs. expenses each year</h3>
            <div className="flex flex-wrap gap-3 text-[12px]" style={{ color: 'var(--ink-2)' }}>
              <span className="flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-sm" style={{ background: '#30D158' }} />Income</span>
              {EXP.map((e) => <span key={e.key} className="flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-sm" style={{ background: e.color }} />{e.label}</span>)}
              <span className="flex items-center gap-1.5"><i className="w-3 h-0.5" style={{ background: '#0A84FF' }} />Net worth</span>
            </div>
          </div>
          <div style={{ width: '100%', height: 340 }} data-testid="million-chart">
            <ResponsiveContainer>
              <ComposedChart data={data} margin={{ top: 10, right: 4, left: 4, bottom: 0 }} barGap={2}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="label" axisLine={false} tickLine={false} tickMargin={6} interval="preserveStartEnd" label={{ value: 'Age', position: 'insideBottomLeft', offset: -2, fontSize: 11 }} />
                <YAxis yAxisId="flow" axisLine={false} tickLine={false} width={58} tickFormatter={(v) => fmt(v as number)} />
                <YAxis yAxisId="nw" orientation="right" axisLine={false} tickLine={false} width={58} tickFormatter={(v) => fmt(v as number)} />
                <ReferenceLine yAxisId="nw" y={1e6} stroke="#0A84FF" strokeDasharray="4 4" label={{ value: '$1M', position: 'insideTopRight', fill: '#0A84FF', fontSize: 11 }} />
                <Tooltip cursor={{ fill: 'var(--fill)' }} content={({ active: a, payload }) => {
                  if (!a || !payload?.length) return null;
                  const row = payload[0].payload as (typeof data)[number];
                  const exp = row.taxes + row.school + row.living + row.childcare + row.loanPayments;
                  return (
                    <div className="glass glass-strong !rounded-2xl px-3.5 py-2.5 text-[12px] min-w-[230px]">
                      <div className="font-semibold">Year {row.year} · age {row.age} · {row.phase}</div>
                      <div className="mb-1.5" style={{ color: 'var(--ink-3)' }}>{row.incomeNote}</div>
                      <Line2 k="Income" v={row.income} c="#30D158" />
                      {row.spouse > 0 && <Line2 k="Spouse share" v={row.spouse} c="#30D158" />}
                      {EXP.map((e) => (row[e.key] > 0 ? <Line2 key={e.key} k={e.label} v={-row[e.key]} c={e.color} /> : null))}
                      <div className="my-1 h-px" style={{ background: 'var(--grid)' }} />
                      <Line2 k={row.borrowed > 0 ? 'Borrowed' : 'Invested'} v={row.borrowed > 0 ? -row.borrowed : row.saved} />
                      <Line2 k="Investment growth" v={row.growth} />
                      <Line2 k="Net worth" v={row.netWorth} bold />
                      <div className="text-[11px] mt-1" style={{ color: 'var(--ink-3)' }}>Expenses total {fmtFull(exp)}</div>
                    </div>
                  );
                }} />
                <Bar yAxisId="flow" dataKey="income" fill="#30D158" radius={[4, 4, 0, 0]} maxBarSize={18} />
                {EXP.map((e, i) => <Bar key={e.key} yAxisId="flow" dataKey={e.key} stackId="exp" fill={e.color} maxBarSize={18} radius={i === EXP.length - 1 ? [4, 4, 0, 0] : 0} />)}
                <Line yAxisId="nw" type="monotone" dataKey="netWorth" stroke="#0A84FF" strokeWidth={2.5} dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
            <ScrubSlider label="Age when grad school starts" testId="age" value={s.age} min={18} max={40} step={1} onChange={(v) => setS((p) => ({ ...p, age: v }))} format={(v) => `${v}`} />
            <ScrubSlider label="Investment return / yr" testId="ret" value={Math.round(s.ret * 1000) / 10} min={0} max={10} step={0.5} onChange={(v) => setS((p) => ({ ...p, ret: v / 100 }))} format={(v) => `${v}%`} />
            <div className="col-span-2 text-[12px] leading-relaxed self-center" style={{ color: 'var(--ink-3)' }}>
              The stock market has historically returned about 7% a year after inflation over long periods, but it swings year to year. All figures are before inflation.
            </div>
          </div>
        </div>

        {/* Speed it up */}
        <div className="glass p-5 min-w-0" data-tour="accel">
          <div className="flex items-center justify-between mb-1">
            <h3 className="text-[17px] font-semibold tracking-tight">Speed it up</h3>
            <div className="flex gap-1.5">
              <button className="chip" onClick={allOn} data-testid="accel-all">All on</button>
              <button className="chip" onClick={() => setS((p) => ({ ...p, accel: [] }))}>Reset</button>
            </div>
          </div>
          <p className="text-[12.5px] mb-3" style={{ color: 'var(--ink-3)' }}>Jobs, internships and habits that move your $1M date. Badges show years saved.</p>
          <div className="space-y-2">
            {effects.map(({ a, applies, delta, enabled }) => (
              <button key={a.id} onClick={() => applies && toggle(a.id)} disabled={!applies} data-testid={`accel-${a.id}`} aria-pressed={enabled && applies}
                className="w-full text-left rounded-2xl px-3.5 py-3 transition-colors"
                style={{ background: enabled && applies ? 'rgba(48,209,88,.12)' : 'var(--fill)', border: `1px solid ${enabled && applies ? 'rgba(48,209,88,.45)' : 'transparent'}`, opacity: applies ? 1 : 0.45, cursor: applies ? 'pointer' : 'not-allowed' }}>
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 w-9 h-[22px] rounded-full relative shrink-0 transition-colors" style={{ background: enabled && applies ? '#30D158' : 'rgba(120,120,128,.32)' }}>
                    <motion.span className="absolute top-[2px] w-[18px] h-[18px] rounded-full bg-white shadow" animate={{ left: enabled && applies ? 16 : 2 }} transition={{ type: 'spring', stiffness: 600, damping: 35 }} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[13.5px] font-semibold leading-snug">{a.label}</span>
                      {applies && <span className="tnum text-[11.5px] font-bold px-2 py-0.5 rounded-full shrink-0" style={{ background: delta > 0 ? 'rgba(48,209,88,.18)' : 'var(--fill)', color: delta > 0 ? 'var(--green)' : 'var(--ink-3)' }}>
                        {delta >= 50 ? 'Makes $1M possible' : delta > 0 ? `−${delta} yr${delta > 1 ? 's' : ''}` : '<1 yr'}</span>}
                    </div>
                    <div className="text-[11.5px] mt-0.5" style={{ color: 'var(--ink-2)' }}>{applies ? a.when : 'Not part of this track'}</div>
                    {applies && <div className="text-[11.5px] mt-1 leading-snug" style={{ color: 'var(--ink-3)' }}>{a.detail}</div>}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Roadmap */}
      <div className="glass p-5 sm:p-6 mt-6" data-tour="roadmap">
        <h3 className="text-[17px] font-semibold tracking-tight mb-4">Jobs & internships to aim for, step by step</h3>
        <ol className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {ROADMAP[kind].map((st, i) => (
            <li key={i} className="rounded-2xl p-4 relative" style={{ background: 'var(--fill)' }}>
              <div className="flex items-center gap-2 mb-2">
                <span className="w-6 h-6 rounded-full grid place-items-center text-[12px] font-bold text-white" style={{ background: 'var(--accent)' }}>{i + 1}</span>
                <span className="eyebrow">{st.when}</span>
              </div>
              <div className="text-[14px] font-semibold leading-snug">{st.job}</div>
              <div className="text-[13px] font-semibold tnum mt-1" style={{ color: 'var(--green)' }}>{st.pay}</div>
              <div className="text-[12.5px] mt-1.5 leading-snug" style={{ color: 'var(--ink-2)' }}>{st.why}</div>
            </li>
          ))}
        </ol>
      </div>

      {/* Year-by-year table */}
      <div className="glass p-5 sm:p-6 mt-6" data-tour="ledger">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <h3 className="text-[17px] font-semibold tracking-tight">Year-by-year ledger</h3>
          <span className="text-[12px]" style={{ color: 'var(--ink-3)' }}>Green row = the year you cross $1M</span>
        </div>
        <div className="overflow-x-auto -mx-1">
          <table className="w-full text-[12.5px] tnum min-w-[1080px]" data-testid="ledger">
            <thead>
              <tr style={{ color: 'var(--ink-3)' }} className="text-left">
                {['Yr · age', 'Phase & income source', 'Income', 'Taxes', 'Tuition', 'Living', 'Childcare', 'Loan pmts', 'Saved / borrowed', 'Inv. growth', 'Loans owed', 'Net worth'].map((h, i) => (
                  <th key={h} className={`font-semibold text-[11px] uppercase tracking-wider py-2 px-2 ${i >= 2 ? 'text-right' : ''}`} style={{ borderBottom: '1px solid var(--grid)' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tableRows.map((row) => {
                const hit = row.year === yearsTo;
                return (
                  <tr key={row.year} style={{ background: hit ? 'rgba(48,209,88,.14)' : undefined }}>
                    <td className="py-2 px-2 whitespace-nowrap" style={{ borderBottom: '1px solid var(--grid)' }}><b>{row.year}</b> · {row.age}</td>
                    <td className="py-2 px-2" style={{ borderBottom: '1px solid var(--grid)' }}><span className="font-medium">{row.phase}</span><span className="block text-[11px]" style={{ color: 'var(--ink-3)' }}>{row.incomeNote}</span></td>
                    <Cell v={row.income + row.spouse} pos />
                    <Cell v={-row.taxes} />
                    <Cell v={-row.school} />
                    <Cell v={-row.living} />
                    <Cell v={-row.childcare} />
                    <Cell v={-row.loanPayments} />
                    <Cell v={row.borrowed > 0 ? -row.borrowed : row.saved} sign />
                    <Cell v={row.growth} pos />
                    <Cell v={row.loanBalance} plain />
                    <td className="py-2 px-2 text-right font-semibold whitespace-nowrap" style={{ borderBottom: '1px solid var(--grid)', color: row.netWorth < 0 ? '#FF375F' : 'var(--ink)' }}>{fmtFull(row.netWorth)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {r.rows.length > tableRows.length && <button className="btn-ghost mt-3" onClick={() => setShowAll(true)}>Show all {r.rows.length} years</button>}
        {showAll && r.rows.length > 10 && <button className="btn-ghost mt-3" onClick={() => setShowAll(false)}>Show fewer</button>}
      </div>
    </section>
  );
}

function Line2({ k, v, c, bold }: { k: string; v: number; c?: string; bold?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4 py-[1px]">
      <span className="flex items-center gap-1.5">{c && <i className="w-2 h-2 rounded-sm" style={{ background: c }} />}{k}</span>
      <span className={`tnum ${bold ? 'font-bold' : ''}`}>{fmtFull(v)}</span>
    </div>
  );
}

function Cell({ v, pos, sign, plain }: { v: number; pos?: boolean; sign?: boolean; plain?: boolean }) {
  const zero = Math.abs(v) < 0.5;
  const color = zero ? 'var(--ink-3)' : plain ? 'var(--ink)' : sign ? (v >= 0 ? 'var(--green)' : '#FF375F') : pos ? 'var(--green)' : 'var(--ink-2)';
  return <td className="py-2 px-2 text-right whitespace-nowrap" style={{ borderBottom: '1px solid var(--grid)', color }}>{zero ? '—' : fmtFull(v)}</td>;
}

export function Goal({ r, s, setS }: { r: Result; s: Settings; setS: React.Dispatch<React.SetStateAction<Settings>> }) {
  const target = s.targetAge;
  const idx = target - s.age; // ledger row where your age equals the target
  const n = idx + 1; // years of investing through the end of that year
  const sim = idx < r.rows.length ? r : simulate(r.school, r.track, s, idx + 1);
  const row = idx >= 1 ? sim.rows[idx] : undefined;
  const nwAtTarget = row ? row.netWorth : undefined;
  const gap = nwAtTarget === undefined ? undefined : Math.max(0, 1e6 - nwAtTarget);
  // extra yearly investing needed across all n years (annuity at s.ret)
  const annuity = s.ret > 0 ? (Math.pow(1 + s.ret, n) - 1) / s.ret : n;
  const fromNow = gap !== undefined && n > 0 ? gap / annuity : undefined;
  const yrsWorking = Math.max(0, n - r.schoolYears);
  const annW = s.ret > 0 ? (Math.pow(1 + s.ret, yrsWorking) - 1) / s.ret : yrsWorking;
  const afterGrad = gap !== undefined && yrsWorking > 0 ? gap / annW : undefined;
  const done = gap === 0;
  return (
    <div className="glass p-5 sm:p-6 mb-6 grid gap-5 lg:grid-cols-[260px_1fr] items-center" data-tour="goal">
      <ScrubSlider label="My goal: $1M by age" testId="target" value={target} min={s.age + 2} max={65} step={1}
        onChange={(v) => setS((p) => ({ ...p, targetAge: v }))} format={(v) => `${v}`} />
      <div data-testid="goal-text">
        {done ? (
          <p className="text-[16px]"><b style={{ color: 'var(--green)' }}>On track.</b> This path reaches $1M by age {target} with your current settings.</p>
        ) : nwAtTarget === undefined ? (
          <p className="text-[15px]" style={{ color: 'var(--ink-2)' }}>Set a goal age at least 2 years after you start grad school.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <div className="label">Net worth at {target} on this path</div>
              <div className="text-[24px] font-semibold tnum tracking-tight">{fmt(nwAtTarget)}</div>
              <div className="text-[12px]" style={{ color: 'var(--ink-3)' }}>Short by {fmt(gap!)}</div>
            </div>
            <div>
              <div className="label">Extra to invest, starting now</div>
              <div className="text-[24px] font-semibold tnum tracking-tight" style={{ color: 'var(--accent)' }}>{fmt(fromNow! / 12)}<span className="text-[14px] font-medium">/mo</span></div>
              <div className="text-[12px]" style={{ color: 'var(--ink-3)' }}>{fmt(fromNow!)}/yr for {n} years, at {Math.round(s.ret * 1000) / 10}%</div>
            </div>
            <div>
              <div className="label">…or only after graduation</div>
              <div className="text-[24px] font-semibold tnum tracking-tight">{afterGrad !== undefined ? <>{fmt(afterGrad / 12)}<span className="text-[14px] font-medium">/mo</span></> : '—'}</div>
              <div className="text-[12px]" style={{ color: 'var(--ink-3)' }}>{yrsWorking > 0 ? `${fmt(afterGrad!)}/yr for ${yrsWorking} working years` : 'You’d still be in school'}</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
