import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { fmt, fmtFull, type Result } from '../model';

export type View = 'netWorth' | 'loanBalance' | 'income';
export const SERIES_COLORS = ['#4DA3FF', '#E6C88A', '#C9B8F5', '#7FE0C8'];

export function TrajectoryChart({ series, view, height = 340, compact = false, colors = SERIES_COLORS }: { series: { key: string; label: string; result: Result }[]; view: View; height?: number; compact?: boolean; colors?: string[] }) {
  const data = Array.from({ length: 10 }, (_, i) => {
    const row: Record<string, number | string> = { year: `Yr ${i + 1}` };
    series.forEach((s) => { row[s.key] = Math.round(s.result.years[i][view]); row[`${s.key}__phase`] = s.result.years[i].phase; });
    return row;
  });
  return (
    <div style={{ width: '100%', height }} data-testid="chart">
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 10, right: 12, left: 4, bottom: 0 }}>
          <defs>
            {series.map((s, i) => (
              <linearGradient key={s.key} id={`fill-${i}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={colors[i]} stopOpacity={series.length > 1 ? 0.16 : 0.28} />
                <stop offset="100%" stopColor={colors[i]} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid vertical={false} strokeDasharray="0" />
          <XAxis dataKey="year" axisLine={false} tickLine={false} tickMargin={8} interval={compact ? 1 : 0} />
          <YAxis axisLine={false} tickLine={false} width={compact ? 52 : 64} tickFormatter={(v) => fmt(v as number)} />
          <ReferenceLine y={0} stroke="var(--ink-3)" strokeDasharray="3 4" strokeOpacity={0.6} />
          <Tooltip
            cursor={{ stroke: 'var(--ink-3)', strokeOpacity: 0.4 }}
            content={({ active, payload, label }) => {
              if (!active || !payload?.length) return null;
              return (
                <div className="glass glass-strong !rounded-2xl px-3.5 py-2.5 text-[12px] min-w-[180px] max-w-[300px]">
                  <div className="font-semibold mb-1.5">{label}</div>
                  {series.map((s, i) => {
                    const p = payload.find((x) => x.dataKey === s.key);
                    if (!p) return null;
                    const phase = (p.payload as Record<string, string>)[`${s.key}__phase`];
                    return (
                      <div key={s.key} className="flex items-center justify-between gap-4 py-0.5">
                        <span className="flex items-center gap-1.5"><i className="inline-block w-2 h-2 rounded-full" style={{ background: colors[i] }} />{s.label} <span style={{ color: 'var(--ink-3)' }}>· {phase}</span></span>
                        <b className="tnum">{fmtFull(p.value as number)}</b>
                      </div>
                    );
                  })}
                </div>
              );
            }}
          />
          {series.map((s, i) => (
            <Area key={s.key} type="monotone" dataKey={s.key} stroke={colors[i]} strokeWidth={i === 0 ? 3 : 2.25}
              fill={`url(#fill-${i})`} dot={false} activeDot={{ r: 5, strokeWidth: 2, stroke: '#070A11' }} animationDuration={500} />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
