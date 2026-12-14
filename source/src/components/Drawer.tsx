import { AnimatePresence, motion } from 'framer-motion';
import { useEffect } from 'react';
import { FELLOWSHIPS, LOAN_RULES, type Track } from '../data';
import { fmtFull } from '../model';

export type DrawerId = 'loans' | 'scholarships' | 'method' | 'lawpaths' | null;

export function Drawer({ open, onClose }: { open: DrawerId; onClose: () => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="fixed inset-0 z-40" style={{ background: 'rgba(0,0,0,.18)' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.aside
            role="dialog" aria-modal="true" aria-label="Reference"
            className="glass glass-strong fixed z-50 top-3 bottom-3 right-3 w-[min(460px,calc(100vw-24px))] overflow-y-auto p-6 !rounded-[28px]"
            initial={{ x: 480, opacity: 0.6 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 480, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 360, damping: 36 }}
          >
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-[22px] font-semibold tracking-tight">
                {open === 'loans' ? 'Federal loans & work-study' : open === 'scholarships' ? 'Scholarships & fellowships' : open === 'lawpaths' ? 'Which law path?' : 'How the simulation works'}
              </h2>
              <button className="btn-ghost !rounded-full !px-3" onClick={onClose} aria-label="Close">✕</button>
            </div>
            {open === 'loans' && <Loans />}
            {open === 'scholarships' && <Scholarships />}
            {open === 'method' && <Method />}
            {open === 'lawpaths' && <LawPaths />}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return <div className="flex justify-between gap-4 py-2.5 text-[14px]" style={{ borderBottom: '1px solid var(--grid)' }}><span style={{ color: 'var(--ink-2)' }}>{k}</span><b className="tnum text-right">{v}</b></div>;
}

export function Loans() {
  return (
    <div className="space-y-6 text-[14px] leading-relaxed">
      <div className="glass !rounded-2xl p-4" style={{ background: 'rgba(255,159,10,.12)' }}>
        <b>Grad PLUS ended July 1, 2026.</b> New graduate and professional borrowers can no longer borrow up to the full cost of attendance from the government. Anything above the caps below needs private loans, scholarships or savings.
      </div>
      <div>
        <div className="eyebrow mb-1">Law (professional students)</div>
        <Row k="Annual federal cap" v={fmtFull(LOAN_RULES.lawAnnual)} />
        <Row k="Aggregate cap" v={fmtFull(LOAN_RULES.lawAggregate)} />
      </div>
      <div>
        <div className="eyebrow mb-1">Ph.D. & HCI Master’s (graduate students)</div>
        <Row k="Annual federal cap" v={fmtFull(LOAN_RULES.phdAnnual)} />
        <Row k="Aggregate cap" v={fmtFull(LOAN_RULES.phdAggregate)} />
      </div>
      <div>
        <div className="eyebrow mb-1">All students</div>
        <Row k="Lifetime federal cap (undergrad + grad)" v={fmtFull(LOAN_RULES.lifetime)} />
        <Row k="Grad Direct Unsubsidized rate, 2026-27" v="8.07% fixed" />
        <Row k="Origination fee" v="1.057%" />
        <Row k="Private loan rate (model estimate)" v="9.5%" />
      </div>
      <div>
        <div className="eyebrow mb-2">Federal Work-Study</div>
        <p style={{ color: 'var(--ink-2)' }}>Most law schools use Federal Work-Study to pay students in unpaid public-interest summer jobs. Stanford Law, for example, guarantees $7,560 for a first public-interest summer and $8,560 for a second. NYU funds every 1L and 2L who takes a qualifying summer job. Caps elsewhere can be as low as $3,500, and some schools offer law students none. Ph.D. students rarely use Work-Study because the stipend is the job.</p>
      </div>
    </div>
  );
}

export function Scholarships() {
  return (
    <div className="space-y-3">
      {FELLOWSHIPS.map((f) => (
        <div key={f.id} className="glass !rounded-2xl p-4">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="font-semibold text-[16px]">{f.label}</h3>
            <span className="tnum text-[13px] font-semibold" style={{ color: 'var(--accent)' }}>{f.amount}</span>
          </div>
          <p className="text-[13px] mt-1.5" style={{ color: 'var(--ink-2)' }}>{f.detail}</p>
          <div className="mt-3 grid grid-cols-[88px_1fr] gap-y-1 text-[12.5px]">
            <span style={{ color: 'var(--ink-3)' }}>Eligibility</span><span>{f.eligibility}</span>
            <span style={{ color: 'var(--ink-3)' }}>Deadline</span><span>{f.deadline}</span>
          </div>
        </div>
      ))}
      <div className="glass !rounded-2xl p-4 text-[13px]" style={{ color: 'var(--ink-2)' }}>
        <b style={{ color: 'var(--ink)' }}>School aid.</b> Yale's median need-based grant is about $35,100 a year. Michigan Law's scholarships carry no conditions. Texas can waive non-resident tuition through a Nonresident Tuition Exemption. Use the <i>Merit half-ride</i> and <i>Full ride</i> chips to test those offers.
      </div>
    </div>
  );
}

export function Method() {
  return (
    <ul className="space-y-3 text-[14px] leading-relaxed list-disc pl-5" style={{ color: 'var(--ink-2)' }}>
      <li><b style={{ color: 'var(--ink)' }}>Each school year:</b> tuition after scholarship + living + childcare, minus after-tax stipend, work-study, side income, summer pay, 30% of a spouse’s income and child tax credits. Any shortfall is borrowed, federal first up to the cap, then private. Any surplus is saved.</li>
      <li><b style={{ color: 'var(--ink)' }}>HCI Master’s:</b> published tuition is paid each year (CMU’s MHCI is one 12-month year; Georgia Tech and Michigan take two), plus $33K a year of living costs. Loans are capped at $20,500 a year. Summer internship pay isn’t included, so add it with the side-income slider.</li>
      <li><b style={{ color: 'var(--ink)' }}>Law living costs</b> are each school's budget minus tuition. Ph.D. living is $33,000 a year everywhere, so a bigger stipend means more savings.</li>
      <li><b style={{ color: 'var(--ink)' }}>After graduation:</b> after-tax salary rising 5% a year for 10 years and 3% after, minus $55K household living costs (+$15K if married; they grow 3% a year, with inflation, but never more than 90% of take-home pay after loans and never below a $30K bare-bones budget), childcare and 10-year loan payments. Public-service careers use the Repayment Assistance Plan (RAP), the plan for loans made after July 1, 2026: 1% to 10% of income, $50 a month less per child, unpaid interest waived. PSLF forgives the rest after 120 payments.</li>
      <li><b style={{ color: 'var(--ink)' }}>Road to $1M:</b> runs up to 45 years. Money left over each year is invested at your chosen return (7% by default). Raises are 5% a year for 10 years, then 3%.</li>
      <li><b style={{ color: 'var(--ink)' }}>Working now:</b> the dashed line skips grad school and starts work the same year at the median early-career pay for your undergrad major (New York Fed, Feb 2026 release, 2024 data), or a salary you enter. Same raises, taxes, living costs and returns; no grad-school loans.</li>
      <li><b style={{ color: 'var(--ink)' }}>Net worth</b> = investments minus loans owed. Costs and stipends grow 4% a year. Taxes use a rough combined rate of 8–38%.</li>
      <li><b style={{ color: 'var(--ink)' }}>Up to date for 2026-27</b> (checked December 2026): every law school, OU, Michigan’s MSI, CMU’s master’s rate and the Georgia Tech, Stanford, Cornell, Northwestern, UW and UCSD stipends. <b style={{ color: 'var(--ink)' }}>Still estimates:</b> Columbia, Duke and UVA haven’t posted 2026-27 law budgets yet; CMU doesn’t publish an HCI Ph.D. stipend; MIT is its minimum plus the official 3%; Michigan’s 2026-27 stipend is still being negotiated; OU’s living budget and most married budgets are carried over. Check each against your offer letters.</li>
    </ul>
  );
}

const PATHS: { track: Track; name: string; years: string; verdict: string; best?: boolean }[] = [
  { track: 'jd', name: 'JD', years: '3 yrs', verdict: 'The fastest and cheapest way to practice any kind of law. Start here unless a specific job needs a second degree.', best: true },
  { track: 'jdm', name: 'JD + Master’s in HCI', years: '4 yrs', verdict: 'Law plus a design and technology master’s, for tech, privacy and product law. About a year later to work than the JD alone.' },
  { track: 'jdmba', name: 'JD/MBA (corporate & in-house)', years: '4 yrs', verdict: 'Law plus business. Strong for deals, in-house counsel and starting a company. One extra year of tuition.' },
  { track: 'jdmsw', name: 'JD/MSW (family & social work)', years: '4 yrs', verdict: 'Law plus social work for child welfare and family law. Lower pay, but these jobs qualify for loan forgiveness.' },
  { track: 'jdmpa', name: 'JD/MPA (government)', years: '4 yrs', verdict: 'Law plus public administration for agency, city and tribal government work. Qualifies for loan forgiveness.' },
  { track: 'jdmph', name: 'JD/MPH (health law)', years: '4 yrs', verdict: 'Law plus public health for hospitals, regulators and health policy.' },
  { track: 'llm', name: 'JD + LL.M. (a specialty such as tax, IP or energy)', years: '4 yrs', verdict: 'Adds a specialty and a year of tuition with no salary. Worth it mainly for tax law, or if a target employer asks for it.' },
  { track: 'jdphd', name: 'JD/PhD in HCI', years: '~7 yrs', verdict: 'Law plus a funded research doctorate, for research or teaching law. You apply to both programs and the timing is long.' },
  { track: 'sjd', name: 'JD → LL.M. → S.J.D.', years: '~7 yrs', verdict: 'Slow and costly, and built mostly for foreign-trained lawyers going into academia.' },
];
const AREAS: [string, string][] = [
  ['Corporate, business & startups', 'JD alone, or JD/MBA if you want to run deals or a company'],
  ['Criminal law (prosecutor or defender)', 'JD, plus trial advocacy, clinics and moot court'],
  ['Family, child welfare & social work', 'JD/MSW helps; legal aid and clinics matter most'],
  ['Government & policy', 'JD/MPA helps for agency and city leadership'],
  ['Health law', 'JD/MPH for hospitals, regulators and health policy'],
  ['Entertainment, IP & tech', 'JD; an HCI or technical background helps for tech and patent work'],
  ['Tax', 'JD, often followed by a tax LL.M.'],
  ['Teaching law', 'JD, a clerkship, and often a PhD (JD/PhD)'],
];

export interface PathStat { track: string; debt: number; nw10: number; millionAge: number | null; schoolYears: number; startAge: number; netWorth: number[] }

const k$ = (v: number) => { const a = Math.abs(v); const t = a >= 1e6 ? `$${(a / 1e6).toFixed(2)}M` : `$${Math.round(a / 1e3)}K`; return v < 0 ? `−${t}` : t; };

/** Degree badges: each credential in the path as a small icon. */
const DEG: Record<string, { label: string; icon: React.ReactNode }[]> = {
  jd: [{ label: 'JD', icon: <path d="M12 3v18M5 21h14M4 8h16M7 8l-3 6a3 3 0 0 0 6 0Zm10 0-3 6a3 3 0 0 0 6 0Z" /> }],
  jdm: [{ label: 'JD', icon: <path d="M12 3v18M5 21h14M4 8h16M7 8l-3 6a3 3 0 0 0 6 0Zm10 0-3 6a3 3 0 0 0 6 0Z" /> }, { label: 'MA', icon: <><rect x="3" y="5" width="18" height="12" rx="2" /><path d="m10 9 5 2-5 2Z" /><path d="M8 21h8" /></> }],
  jdmba: [{ label: 'JD', icon: <path d="M12 3v18M5 21h14M4 8h16M7 8l-3 6a3 3 0 0 0 6 0Zm10 0-3 6a3 3 0 0 0 6 0Z" /> }, { label: 'MBA', icon: <><path d="M22 9 12 4 2 9l10 5 10-5Z" /><path d="M6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5" /></> }],
  jdmsw: [{ label: 'JD', icon: <path d="M12 3v18M5 21h14M4 8h16M7 8l-3 6a3 3 0 0 0 6 0Zm10 0-3 6a3 3 0 0 0 6 0Z" /> }, { label: 'MSW', icon: <><path d="M22 9 12 4 2 9l10 5 10-5Z" /><path d="M6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5" /></> }],
  jdmpa: [{ label: 'JD', icon: <path d="M12 3v18M5 21h14M4 8h16M7 8l-3 6a3 3 0 0 0 6 0Zm10 0-3 6a3 3 0 0 0 6 0Z" /> }, { label: 'MPA', icon: <><path d="M22 9 12 4 2 9l10 5 10-5Z" /><path d="M6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5" /></> }],
  jdmph: [{ label: 'JD', icon: <path d="M12 3v18M5 21h14M4 8h16M7 8l-3 6a3 3 0 0 0 6 0Zm10 0-3 6a3 3 0 0 0 6 0Z" /> }, { label: 'MPH', icon: <><path d="M22 9 12 4 2 9l10 5 10-5Z" /><path d="M6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5" /></> }],
  jdphd: [{ label: 'JD', icon: <path d="M12 3v18M5 21h14M4 8h16M7 8l-3 6a3 3 0 0 0 6 0Zm10 0-3 6a3 3 0 0 0 6 0Z" /> }, { label: 'PhD', icon: <><path d="m2 9 10-5 10 5-10 5Z" /><path d="M6 11v5c3 2 9 2 12 0v-5M22 9v6" /></> }],
  llm: [{ label: 'JD', icon: <path d="M12 3v18M5 21h14M4 8h16M7 8l-3 6a3 3 0 0 0 6 0Zm10 0-3 6a3 3 0 0 0 6 0Z" /> }, { label: 'LL.M.', icon: <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5Zm0 0v16" /> }],
  sjd: [{ label: 'JD', icon: <path d="M12 3v18M5 21h14M4 8h16M7 8l-3 6a3 3 0 0 0 6 0Zm10 0-3 6a3 3 0 0 0 6 0Z" /> }, { label: 'LL.M.', icon: <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5Zm0 0v16" /> }, { label: 'S.J.D.', icon: <><path d="m2 9 10-5 10 5-10 5Z" /><path d="M6 11v5c3 2 9 2 12 0v-5M22 9v6" /></> }],
};

function PathsChart({ stats, colors }: { stats: PathStat[]; colors: string[] }) {
  const W = 320, H = 150, P = 8;
  const all = stats.flatMap((x) => x.netWorth);
  const lo = Math.min(0, ...all), hi = Math.max(0, ...all), span = hi - lo || 1;
  const x = (i: number) => P + (i / 9) * (W - P * 2 - 34);
  const y = (v: number) => P + (1 - (v - lo) / span) * (H - P * 2);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" aria-label="Net worth over 10 years for each law path" role="img">
      <line x1={P} x2={W - P} y1={y(0)} y2={y(0)} stroke="currentColor" strokeOpacity=".2" strokeDasharray="3 4" />
      <text x={P} y={y(0) - 4} fontSize="9" fill="currentColor" fillOpacity=".45">$0</text>
      {stats.map((st, k) => {
        const d = st.netWorth.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
        const last = st.netWorth[st.netWorth.length - 1];
        return (
          <g key={st.track}>
            <path d={d} fill="none" stroke={colors[k]} strokeWidth={k === 0 ? 2.6 : 1.8} strokeLinejoin="round" strokeLinecap="round" opacity={k === 0 ? 1 : 0.9} />
            <circle cx={x(9)} cy={y(last)} r="3" fill={colors[k]} />
            <text x={x(9) + 6} y={y(last) + 3} fontSize="9.5" fontWeight="700" fill={colors[k]}>{k$(last)}</text>
          </g>
        );
      })}
    </svg>
  );
}

export function LawPaths({ stats, school, colors = ['#4DA3FF', '#E6C88A', '#C9B8F5', '#7FE0C8', '#FF9F7A', '#FF6B81', '#5FE3A1', '#A8D4FF', '#F2A7D8'] }: { stats?: PathStat[]; school?: string; colors?: string[] }) {
  const byTrack = Object.fromEntries((stats ?? []).map((x) => [x.track, x]));
  const ordered = PATHS.map((p) => byTrack[p.track]).filter(Boolean) as PathStat[];
  return (
    <div className="space-y-5 text-[14px] leading-relaxed">
      {ordered.length === PATHS.length && (
        <div className="glass !rounded-2xl p-4" data-testid="paths-chart">
          <div className="text-[13px] font-semibold">Net worth over 10 years{school ? ` · ${school}` : ''}</div>
          <div className="text-[11.5px]" style={{ color: 'var(--ink-3)' }}>Same settings as your plan, one line per path</div>
          <div className="mt-2" style={{ color: 'var(--ink)' }}><PathsChart stats={ordered} colors={colors} /></div>
          <div className="flex flex-wrap gap-x-3 gap-y-1 mt-1 text-[11px]" style={{ color: 'var(--ink-2)' }}>
            {PATHS.map((p, k) => <span key={p.track} className="flex items-center gap-1.5"><i className="w-2.5 h-[3px] rounded-full" style={{ background: colors[k] }} />{DEG[p.track].map((d) => d.label).join(' + ')}</span>)}
          </div>
        </div>
      )}
      <div className="space-y-2.5">
        {PATHS.map((p, k) => {
          const st = byTrack[p.track];
          return (
            <div key={p.name} className="glass !rounded-2xl p-4" style={p.best ? { background: 'rgba(77,163,255,.14)' } : undefined} data-testid={`path-${p.track}`}>
              <div className="flex items-center gap-1.5 mb-2.5">
                {DEG[p.track].map((d, i) => (
                  <span key={d.label} className="flex items-center gap-1.5">
                    {i > 0 && <span className="text-[11px]" style={{ color: 'var(--ink-3)' }}>+</span>}
                    <span className="flex items-center gap-1.5 rounded-full pl-1.5 pr-2.5 py-1" style={{ background: 'rgb(var(--fg-rgb) / .06)' }}>
                      <span className="w-6 h-6 rounded-full grid place-items-center" style={{ background: colors[k], color: '#0B1220' }}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d.icon}</svg>
                      </span>
                      <span className="text-[11px] font-bold tracking-wide">{d.label}</span>
                    </span>
                  </span>
                ))}
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="font-semibold text-[15px] leading-snug">{p.best ? '★ ' : ''}{p.name}</h3>
                <span className="text-[12px] tnum whitespace-nowrap" style={{ color: 'var(--ink-3)' }}>{p.years}</span>
              </div>
              <p className="text-[13px] mt-1" style={{ color: 'var(--ink-2)' }}>{p.verdict}</p>
              {st && (
                <>
                  <div className="flex gap-[3px] mt-3" aria-label={`${st.schoolYears} years in school, then working`}>
                    {Array.from({ length: 10 }, (_, i) => (
                      <span key={i} className="flex-1 h-2.5 rounded-[3px]" style={{ background: i < st.schoolYears ? colors[k] : 'rgb(var(--fg-rgb) / .12)' }} />
                    ))}
                  </div>
                  <div className="flex justify-between text-[10.5px] mt-1 tnum" style={{ color: 'var(--ink-3)' }}>
                    <span>Age {st.startAge}</span><span>{st.schoolYears} yrs school · working at {st.startAge + st.schoolYears}</span><span>{st.startAge + 9}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 mt-3">
                    {[['You’d owe', k$(st.debt), ''], ['Year 10', k$(st.nw10), st.nw10 < 0 ? 'var(--red)' : ''], ['$1M at', st.millionAge ? `${st.millionAge}` : '—', 'var(--gold)']].map(([a, b, c]) => (
                      <div key={a} className="rounded-xl px-2.5 py-2" style={{ background: 'rgb(var(--fg-rgb) / .05)' }}>
                        <div className="text-[10px]" style={{ color: 'var(--ink-3)' }}>{a}</div>
                        <div className="text-[14px] font-semibold tnum" style={{ color: c || 'var(--ink)' }}>{b}</div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
      <p className="text-[13px]" style={{ color: 'var(--ink-2)' }}>Switch between these with the path tabs at the top of Compare, then pick the career you want under Adjust. Every number uses your own settings.</p>
      <div>
        <div className="eyebrow mb-1">Practices and the degree that helps</div>
        {AREAS.map(([k, v]) => (
          <div key={k} className="py-2.5" style={{ borderBottom: '1px solid var(--grid)' }}>
            <b className="text-[13px]">{k}</b>
            <div className="text-[13px]" style={{ color: 'var(--ink-2)' }}>{v}</div>
          </div>
        ))}
      </div>
      <p className="text-[12.5px]" style={{ color: 'var(--ink-3)' }}>Utility patent work needs a science or engineering degree for the USPTO patent bar; design patents have a separate bar worth checking. JD/PhD figures assume law-school costs for 3 years, then a $32K stipend. LL.M. and S.J.D. tuition are estimates.</p>
    </div>
  );
}
