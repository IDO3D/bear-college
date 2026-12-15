import { Account } from './components/Account';
import { supabase, type ProfileRow, type Session } from './supabase';
import { usePro, FREE_COMPARE, type ProState } from './pro';
import { ProPanel } from './components/Pro';
import { exportPlanPdf } from './report';
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from 'framer-motion';
import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Area, AreaChart, Bar, CartesianGrid, ComposedChart, Line, ReferenceArea, ReferenceLine, ResponsiveContainer, XAxis, YAxis } from 'recharts';
import { schoolForState } from './home';
import { STATE_NAMES } from './components/Account';
import { ACCELERATORS, CAREERS, DUALS, GOALS, LIFE_STAGES, US_STATES, TRACK_ICON, suggestFromGoals, type Profile, CAREER_INFO, ROADMAP, SCHOOLS, TRACK_INFO, TRACK_SUFFIX, FIELD_OF, kindOf, type Kind, BACHELOR_MAJORS, matchMajor, type AccelId, type FellowshipId, type School, type Track } from './data';
import { accelApplies, careerIdFor, careerPatch, crossoverAge, fmt, fmtFull, fmtPct, GRADE_AGE, roiGrade, simulate, simulateWorkNow, type Result, type Settings, type YearRow } from './model';
import { GradeChip, WorkNowCard, type WorkNowView } from './components/WorkNow';
import { LawPaths, Loans, Method, Scholarships, type PathStat } from './components/Drawer';
import { TrajectoryChart, type View } from './components/TrajectoryChart';
import { Goal } from './components/RoadToMillion';
import { ScrubSlider, Segmented } from './components/ui';
import { SchoolMap, cityOf, legendStops, milesFromHome } from './components/SchoolMap';
import { ParticleBear } from './components/Particles';
import bearLogo from './assets/bear-logo.png';
import ouLogo from './assets/logos/ou.png';
import uchicagoLogo from './assets/logos/uchicago.png';
import harvardLogo from './assets/logos/harvard.png';
import texasLogo from './assets/logos/texas.png';
import mitLogo from './assets/logos/mit.png';
import yaleLogo from './assets/logos/yale.png';
import stanfordLogo from './assets/logos/stanford.png';
import columbiaLogo from './assets/logos/columbia.png';
import dukeLogo from './assets/logos/duke.png';
import uvaLogo from './assets/logos/uva.png';
import michiganLogo from './assets/logos/michigan.png';
import nyuLogo from './assets/logos/nyu.png';
import georgetownLogo from './assets/logos/georgetown.png';

/** School logo files supplied by the user, keyed by school id. Schools not listed show a blank slot. */
const LOGOS: Record<string, string> = { ou: ouLogo, 'oklahoma-hf': ouLogo, 'oklahoma-ms': ouLogo, 'ou-res': ouLogo, uchicago: uchicagoLogo, harvard: harvardLogo, texas: texasLogo, mit: mitLogo, yale: yaleLogo, 'stanford-law': stanfordLogo, 'stanford-phd': stanfordLogo,
  columbia: columbiaLogo, duke: dukeLogo, uva: uvaLogo, 'michigan-law': michiganLogo, umsi: michiganLogo, 'umich-msi': michiganLogo,
  nyu: nyuLogo, georgetown: georgetownLogo,
  'ou-mba': ouLogo, 'ou-dnp': ouLogo, 'ou-med': ouLogo, 'ou-mfa': ouLogo, 'ou-msw': ouLogo, 'ou-mph': ouLogo, 'ou-mscs': ouLogo, 'ou-mseng': ouLogo,
  'duke-msn': dukeLogo, 'harvard-edm': harvardLogo, 'yale-mfa': yaleLogo, 'michigan-msw': michiganLogo, 'columbia-msw': columbiaLogo, 'stanford-mscs': stanfordLogo, 'stanford-mseng': stanfordLogo };

const DEFAULTS: Settings = {
  married: false, spouseIncome: 60000, children: 0, childCost: 15000, childCredit: 2200,
  scholarshipPct: 25, fellowship: 'none', fws: 0, side: 0,
  careerPhd: 'bigtech', careerLaw: 'iptech', careerMs: 'industry-ms', salaryOverride: null,
  age: 22, targetAge: 29, ret: 0.07, accel: [],
};
const TRACKS: { value: Track; label: string; long: string; sub: string }[] = [
  { value: 'jd', label: 'JD · 3 yr', long: 'Law school (JD)', sub: '3 years · the degree every U.S. lawyer needs' },
  { value: 'jdm', label: 'JD + HCI Master’s', long: 'JD + HCI Master’s', sub: '4 years · law plus a master’s in HCI' },
  { value: 'jdmba', label: 'JD/MBA', long: 'JD/MBA', sub: '4 years · law plus business, for corporate and in-house' },
  { value: 'jdmsw', label: 'JD/MSW', long: 'JD/MSW', sub: '4 years · law plus social work, for family and child welfare' },
  { value: 'jdmpa', label: 'JD/MPA', long: 'JD/MPA', sub: '4 years · law plus public administration, for government' },
  { value: 'jdmph', label: 'JD/MPH', long: 'JD/MPH', sub: '4 years · law plus public health, for health law' },
  { value: 'llm', label: 'JD + LL.M.', long: 'JD + LL.M.', sub: '4 years · law plus a one-year Master of Laws' },
  { value: 'jdphd', label: 'JD/PhD', long: 'JD/PhD in HCI', sub: '7 years · law plus an HCI doctorate, funded' },
  { value: 'sjd', label: 'JD → SJD', long: 'JD → LL.M. → S.J.D.', sub: '7 years · a research doctorate in law' },
  { value: 'phd', label: 'HCI Ph.D.', long: 'Ph.D. in HCI', sub: '5 years · funded, with a stipend' },
  { value: 'ms', label: 'HCI Master’s', long: 'HCI Master’s', sub: '1–2 years · the fastest way into UX' },
  { value: 'mba', label: 'MBA', long: 'MBA', sub: '2 years · business, consulting and finance' },
  { value: 'msn', label: 'Nurse practitioner', long: 'Nurse practitioner (MSN/DNP)', sub: '3 years · for registered nurses' },
  { value: 'med', label: 'M.Ed.', long: 'Master of Education', sub: '1–2 years · for teachers and school leaders' },
  { value: 'mfa', label: 'MFA', long: 'Master of Fine Arts', sub: '2–3 years · studio art and design' },
  { value: 'msw', label: 'MSW', long: 'Master of Social Work', sub: '2 years · hospitals, schools and agencies' },
  { value: 'mph', label: 'MPH', long: 'Master of Public Health', sub: '1–2 years · epidemiology and health programs' },
  { value: 'mscs', label: 'MS in CS', long: 'MS in Computer Science', sub: '1–2 years · software and machine learning' },
  { value: 'meng', label: 'MS in Engineering', long: 'MS in Engineering', sub: '2 years · mechanical, electrical, civil' },
];
type Tab = 'plan' | 'compare' | 'adjust' | 'million' | 'resources';
type Sheet = 'menu' | 'account' | 'pro' | 'lawpaths' | 'loans' | 'scholarships' | 'method' | null;
const usd = (v: number) => `$${Math.round(v).toLocaleString('en-US')}`;
const STORE = 'bear-audit-v2';
const GREEN = 'var(--green)', RED = 'var(--red)';
type Theme = 'dark' | 'light';
const PAL: Record<Theme, { green: string; red: string; gold: string; line: string; accent: string; series: string[] }> = {
  dark: { green: '#5FE3A1', red: '#FF6B81', gold: '#E6C88A', line: '#A8D4FF', accent: '#4DA3FF', series: ['#4DA3FF', '#E6C88A', '#C9B8F5', '#7FE0C8', '#FF9F7A', '#FF6B81', '#5FE3A1', '#A8D4FF', '#F2A7D8'] },
  light: { green: '#0E8F57', red: '#D6344F', gold: '#A57B1F', line: '#1E6FD9', accent: '#1E6FD9', series: ['#1E6FD9', '#B8860B', '#7B5CD6', '#0F9B83', '#D9622B', '#D6344F', '#0E8F57', '#3D8BD9', '#B5468F'] },
};
const ThemeCtx = createContext<Theme>('dark');
const usePal = () => PAL[useContext(ThemeCtx)];
const EASE = [0.16, 1, 0.3, 1] as const;

function loadAll(): Record<string, unknown> { try { return JSON.parse(localStorage.getItem(STORE) || '{}'); } catch { return {}; } }
const saved = loadAll();
const get = <T,>(k: string, d: T): T => (saved[k] as T) ?? d;

export default function App() {
  const resume = (() => { try { const v = sessionStorage.getItem('bc-resume'); sessionStorage.removeItem('bc-resume'); return v as Tab | null; } catch { return null; } })();
  // Coming back from Stripe (?pro=…) skips the splash so the Pro screen isn't covered.
  const [splash, setSplash] = useState<'on' | 'out' | 'off'>(() => (resume || new URLSearchParams(location.search).has('pro') ? 'off' : 'on'));
  const [onboarded, setOnboarded] = useState<boolean>(() => get('onboarded', false));
  const [tab, setTab] = useState<Tab>(() => resume ?? 'plan');
  const [refreshKey, setRefreshKey] = useState(0);
  const [track, setTrackRaw] = useState<Track>(() => get('track', 'jd'));
  // Picking a law dual degree also picks the career it is built for (you can change it later).
  const setTrack = (t: Track) => { setTrackRaw(t); const d = DUALS[t]; if (d) setS((p) => ({ ...p, careerLaw: d.career, salaryOverride: null })); };
  const [activePhd, setActivePhd] = useState(() => get('activePhd', 'mit'));
  const [activeLaw, setActiveLaw] = useState(() => get('activeLaw', 'ou-res'));
  const [activeMs, setActiveMs] = useState(() => get('activeMs', 'cmu-mhci'));
  const [activeBy, setActiveBy] = useState<Record<string, string>>(() => get('activeBy', {}));
  const [ouRes, setOuRes] = useState<boolean>(() => get('ouRes', true));
  const [s, setS] = useState<Settings>(() => ({ ...DEFAULTS, ...get('s', {}) }));
  const [pinned, setPinned] = useState<string[]>(() => get('pinned', []));
  const [view, setView] = useState<View>('netWorth');
  const [sheet, setSheet] = useState<Sheet>(null);
  const [appearance, setAppearance] = useState<'system' | Theme>(() => get('appearance', 'dark'));
  const [userName, setUserName] = useState<string>(() => get('name', ''));
  const [profile, setProfile] = useState<Profile>(() => get('profile', { stage: '', field: '', goals: [] }));
  // ── Accounts: sign in, load the saved profile, then auto-save changes ──
  const [session, setSession] = useState<Session | null>(null);
  const [cloudReady, setCloudReady] = useState(false);
  const [cloudTick, setCloudTick] = useState(0);
  const [syncState, setSyncState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session)).catch(() => {});
    const { data } = supabase.auth.onAuthStateChange((_e, sess) => { setSession(sess); if (!sess) setCloudReady(false); });
    return () => data.subscription.unsubscribe();
  }, []);
  const [stepsDone, setStepsDone] = useState<number[]>(() => get('steps', []));
  const [sysDark, setSysDark] = useState(() => { try { return window.matchMedia('(prefers-color-scheme: dark)').matches; } catch { return true; } });
  useEffect(() => {
    try { const mq = window.matchMedia('(prefers-color-scheme: dark)'); const f = () => setSysDark(mq.matches); mq.addEventListener('change', f); return () => mq.removeEventListener('change', f); } catch { return undefined; }
  }, []);
  const theme: Theme = appearance === 'system' ? (sysDark ? 'dark' : 'light') : appearance;
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => setS((p) => ({ ...p, [k]: v }));

  useEffect(() => {
    if (splash === 'off') return undefined;
    const t1 = setTimeout(() => setSplash('out'), 2350);
    const t2 = setTimeout(() => setSplash('off'), 2900);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);
  useEffect(() => {
    try { localStorage.setItem(STORE, JSON.stringify({ onboarded, track, activePhd, activeLaw, activeMs, activeBy, ouRes, s, pinned, appearance, name: userName, steps: stepsDone, profile })); } catch { /* storage unavailable */ }
  }, [onboarded, track, activePhd, activeLaw, activeMs, activeBy, ouRes, s, pinned, appearance, userName, stepsDone, profile]);
  const uid = session?.user.id;
  // ── Pro: read from the server; Stripe's webhook is the only thing that can change it ──
  const [proTick, setProTick] = useState(0);
  const pro = usePro(uid, cloudTick + proTick);
  const [proReason, setProReason] = useState<string | null>(null);
  const askPro = (why: string | null) => { setProReason(why); setSheet('pro'); };
  useEffect(() => {
    const q = new URLSearchParams(location.search).get('pro');
    if (!q) return undefined;
    history.replaceState(null, '', location.pathname);
    if (q === 'open') { askPro(null); return undefined; }
    if (q === 'cancel') { askPro('Checkout was canceled. You weren’t charged.'); return undefined; }
    if (q !== 'success') return undefined;
    // Back from Stripe: the webhook may take a few seconds to turn Pro on.
    askPro('Payment received. Turning on Pro…');
    let n = 0; let gone = false;
    const poll = () => { if (gone) return; setProTick((t) => t + 1); if (++n < 15) window.setTimeout(poll, 2000); };
    poll();
    return () => { gone = true; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (pro.pro && proReason?.startsWith('Payment received')) setProReason(null); }, [pro.pro, proReason]);
  useEffect(() => {
    if (!uid) return;
    let gone = false;
    let tries = 0;
    const load = async (): Promise<void> => {
      let res;
      try { res = await supabase.from('profiles').select('*').eq('id', uid).maybeSingle<ProfileRow>(); } catch { res = { data: null, error: new Error('network') }; }
      const { data, error } = res;
      if (gone) return;
      // Can't reach the server: keep working on this device and try again shortly.
      if (error) { setSyncState('error'); if (tries++ < 20) window.setTimeout(() => { if (!gone) void load(); }, 15000); return; }
      if (data) {
        // An account exists: its saved profile and plan replace what's on this device.
        if (data.name) setUserName(data.name);
        setProfile({ stage: data.stage ?? '', field: data.field ?? '', goals: data.goals ?? [], school: data.school ?? '', gradTerm: data.grad_term ?? '', homeState: data.home_state ?? '',
          bio: data.bio ?? '', linkedin: data.linkedin ?? '', website: data.website ?? '', gpa: data.gpa, testType: (data.test_type as Profile['testType']) ?? undefined, testTarget: data.test_target, applyYear: data.apply_year });
        const pl = data.plan as Record<string, unknown>;
        if (pl && pl.s) {
          if (pl.track) setTrackRaw(pl.track as Track);
          if (pl.activePhd) setActivePhd(pl.activePhd as string);
          if (pl.activeLaw) setActiveLaw(pl.activeLaw as string);
          if (pl.activeMs) setActiveMs(pl.activeMs as string);
          if (pl.activeBy) setActiveBy(pl.activeBy as Record<string, string>);
          if (typeof pl.ouRes === 'boolean') setOuRes(pl.ouRes);
          setS({ ...DEFAULTS, ...(pl.s as Partial<Settings>) });
          if (Array.isArray(pl.pinned)) setPinned(pl.pinned as string[]);
          setOnboarded(true);
        }
      }
      setCloudReady(true);
    };
    void load();
    return () => { gone = true; };
  }, [uid, cloudTick]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!uid || !cloudReady) return;
    setSyncState('saving');
    const t = window.setTimeout(async () => {
      const row = {
        id: uid, name: userName || null, stage: profile.stage || '', field: profile.field || null, goals: profile.goals,
        school: profile.school || null, grad_term: profile.gradTerm || null, home_state: profile.homeState || null, bio: profile.bio || null,
        linkedin: profile.linkedin || null, website: profile.website || null, gpa: profile.gpa ?? null, test_type: profile.testType ?? null,
        test_target: profile.testTarget && ((profile.testType === 'LSAT' && profile.testTarget >= 120 && profile.testTarget <= 180) || (profile.testType === 'GRE' && profile.testTarget >= 260 && profile.testTarget <= 340)) ? profile.testTarget : null,
        apply_year: profile.applyYear && profile.applyYear >= 2025 && profile.applyYear <= 2040 ? profile.applyYear : null,
        plan: { track, activePhd, activeLaw, activeMs, activeBy, ouRes, s, pinned },
      };
      let failed = false;
      try { const { error } = await supabase.from('profiles').upsert(row); failed = !!error; } catch { failed = true; }
      setSyncState(failed ? 'error' : 'saved');
    }, 1200);
    return () => window.clearTimeout(t);
  }, [uid, cloudReady, userName, profile, track, activePhd, activeLaw, activeMs, activeBy, ouRes, s, pinned]);
  useEffect(() => {
    const bg = theme === 'light' ? '#F2F5FA' : '#070A11';
    document.documentElement.style.background = bg; document.body.style.background = bg;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg);
    document.documentElement.style.colorScheme = theme;
  }, [theme]);

  const kind = kindOf(track);
  const hiddenOu = ouRes ? 'ou' : 'ou-res';
  const schools = SCHOOLS.filter((x) => x.kind === kind && x.id !== hiddenOu);
  const switchOu = (res: boolean) => {
    setOuRes(res);
    const from = res ? 'ou' : 'ou-res', to = res ? 'ou-res' : 'ou';
    if (activeLaw === from) setActiveLaw(to);
    setPinned((p) => p.map((k) => (k.startsWith(`${from}|`) ? k.replace(`${from}|`, `${to}|`) : k)));
  };
  const activeId = kind === 'phd' ? activePhd : kind === 'ms' ? activeMs : kind === 'law' ? activeLaw : activeBy[kind] ?? schools[0].id;
  const setActive = (id: string) => (kind === 'phd' ? setActivePhd(id) : kind === 'ms' ? setActiveMs(id) : kind === 'law' ? setActiveLaw(id) : setActiveBy((p) => ({ ...p, [kind]: id })));
  const results = useMemo(() => Object.fromEntries(schools.map((sc) => [sc.id, simulate(sc, track, s)])), [schools, track, s]) as Record<string, Result>;
  const active = results[activeId] ?? results[schools[0].id];
  // ROI grade per school: net worth at 60 vs. skipping grad school and working now
  const grades = useMemo(() => {
    const major = BACHELOR_MAJORS.find((m) => m.id === s.baseMajor) ?? matchMajor(profile.field);
    const w = simulateWorkNow(s, s.baseSalary ?? major.salary);
    const at = (rows: { age: number; netWorth: number }[]) => { const age = Math.min(GRADE_AGE, rows[rows.length - 1].age); return rows.find((x) => x.age === age)!.netWorth; };
    const wNW = at(w.rows);
    return Object.fromEntries(schools.map((sc) => [sc.id, roiGrade(at(simulate(sc, track, s, 45, false).rows), wNW)])) as Record<string, { pct: number; grade: string }>;
  }, [schools, track, s, profile.field]);
  const activeKey = `${active.school.id}|${track}`;
  const label = (id: string, t: Track) => { const sc = SCHOOLS.find((x) => x.id === id)!; return `${sc.short}${TRACK_SUFFIX[sc.kind === 'law' ? t : sc.kind]}`; };
  const series = useMemo(() => [activeKey, ...pinned.filter((k) => k !== activeKey)].slice(0, pro.pro ? 9 : FREE_COMPARE).map((k) => {
    const [id, t] = k.split('|') as [string, Track];
    const sc = SCHOOLS.find((x) => x.id === id)!;
    return { key: k.replace(/[^a-z0-9]/gi, '_'), id: k, label: label(id, t), result: simulate(sc, t, s) };
  }), [activeKey, pinned, s, pro.pro]);
  const lawSchool = SCHOOLS.find((x) => x.id === activeLaw) ?? SCHOOLS.find((x) => x.id === 'ou-res')!;
  const lawStats = useMemo(() => (['jd', 'jdm', 'jdmba', 'jdmsw', 'jdmpa', 'jdmph', 'llm', 'jdphd', 'sjd'] as Track[]).map((t) => {
    const r = simulate(lawSchool, t, s);
    return { track: t, debt: r.debtAtGrad, nw10: r.netWorth10, millionAge: r.millionAge, schoolYears: r.schoolYears, startAge: s.age, netWorth: r.years.map((y) => y.netWorth) };
  }), [lawSchool, s]);
  const togglePin = (id: string) => {
    const k = `${id}|${track}`;
    if (pinned.includes(k)) { setPinned((p) => p.filter((x) => x !== k)); return; }
    const others = pinned.filter((x) => x !== activeKey).length;
    if (!pro.pro && others >= FREE_COMPARE - 1) { askPro(`Free plans compare ${FREE_COMPARE} schools at once. Pro compares as many as you want.`); return; }
    setPinned((p) => [...p, k].slice(pro.pro ? -8 : -(FREE_COMPARE - 1)));
  };
  const exportPdf = () => {
    if (!pro.pro) { askPro('Exporting your plan as a PDF is part of Pro.'); return; }
    setSheet(null); exportPlanPdf(active, label(active.school.id, track), userName, grades[active.school.id]);
  };
  const go = (t: Tab) => { setTab(t); setSheet(null); document.getElementById('root')?.scrollTo(0, 0); };

  return (
    <ThemeCtx.Provider value={theme}>
    <div className={`bear ${theme === 'light' ? 'light' : 'dark'}`} style={{ color: 'var(--ink)', minHeight: '100vh' }}>
      <div className="aurora" aria-hidden="true" />
      <div className="grain" aria-hidden="true" />
      {splash !== 'off' && <Splash leaving={splash === 'out'} />}
      <NetworkStatus />

      {!onboarded && (
        <Onboarding track={track} setTrack={setTrack} active={active} schools={schools} setActive={setActive} s={s} setS={setS} userName={userName} setUserName={setUserName} profile={profile} setProfile={setProfile} switchOu={switchOu} onLogin={() => { setOnboarded(true); setTab('plan'); setSheet('account'); }}
          finish={() => { setOnboarded(true); setTab('plan'); }} />
      )}

      {onboarded && (
        <>
          <div className="relative z-10 mx-auto" style={{ maxWidth: 560 }}>
            <header className="sticky top-0 z-30 px-5 pb-3 top-clear" style={{ background: 'var(--bg)', borderBottom: '1px solid rgb(var(--frost-rgb) / .08)' }}>
              <div className="flex items-center gap-3">
                <BearMark width={22} label="Bear College" />
                <div className="flex-1 min-w-0">
                  <div className="display text-[15px] font-semibold tracking-[.3em] leading-none whitespace-nowrap">BEAR COLLEGE</div>
                  <div className="text-[10px] tracking-[.14em] uppercase mt-1" style={{ color: 'var(--ink-3)' }}>Graduate Financial Audit</div>
                </div>
                <button className="icon-btn press" onClick={() => setAppearance(theme === 'dark' ? 'light' : 'dark')} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} data-testid="theme-toggle">
                  {theme === 'dark'
                    ? <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="12" r="4.2" /><path d="M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M5.5 18.5l1.4-1.4M17.1 6.9l1.4-1.4" /></svg>
                    : <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z" /></svg>}
                </button>
                <button className="icon-btn press" onClick={() => setSheet('menu')} aria-label="Menu" data-testid="menu">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M5 8h14M5 16h9" /></svg>
                </button>
              </div>
              {tab !== 'plan' && <SummaryBar r={active} name={label(active.school.id, track)} onTap={() => go('plan')} />}
            </header>

            <main className="px-5" style={{ paddingBottom: 'calc(112px + env(safe-area-inset-bottom))' }}>
              <div key={`${tab}-${refreshKey}`} className="enter">
                  {tab === 'plan' && <PlanTab r={active} track={track} s={s} setS={setS} name={label(active.school.id, track)} userName={userName} results={results} setActive={setActive} go={go} openLawPaths={() => setSheet('lawpaths')} profileField={profile.field} />}
                  {tab === 'compare' && (
                    <CompareTab grades={grades} track={track} setTrack={setTrack} schools={schools} results={results} activeId={active.school.id} setActive={setActive}
                      pinned={pinned} togglePin={togglePin} openLawPaths={() => setSheet('lawpaths')} ouRes={ouRes} switchOu={switchOu}
                      series={series} view={view} setView={setView} unpin={(id) => setPinned((p) => p.filter((k) => k !== id))} />
                  )}
                  {tab === 'adjust' && <AdjustTab s={s} set={set} setS={setS} kind={kind} active={active} activeId={active.school.id} />}
                  {tab === 'million' && <MillionTab r={active} track={track} series={series} s={s} setS={setS} />}
                  {tab === 'resources' && <ResourcesTab track={track} done={stepsDone} setDone={setStepsDone} />}
              </div>
            </main>
          </div>
          <TabBar tab={tab} go={go} badge={stepsDone.length < 3 ? 'resources' : null} />
          <PullToRefresh disabled={sheet !== null} tab={tab} onRefresh={async () => {
            // A real refresh: look for a newer version of the app, then re-download your saved profile.
            setRefreshKey((k) => k + 1);
            try { const reg = await navigator.serviceWorker?.getRegistration(); await reg?.update(); } catch { /* no service worker here */ }
            let newer = false, offline = false;
            try {
              const r = await fetch(`${location.pathname}?fresh=${Date.now()}`, { cache: 'no-store' });
              const html = r.ok ? await r.text() : '';
              newer = !!html && html.includes('Bear College') && !html.includes(__BUILD_ID__);
            } catch { offline = true; }
            if (newer) {
              try { sessionStorage.setItem('bc-resume', tab); } catch { /* ignore */ }
              window.setTimeout(() => window.location.reload(), 900);
              return 'New version found · updating';
            }
            if (offline) return 'Offline · showing what’s saved on this phone';
            if (uid && syncState !== 'saving') { setCloudTick((t) => t + 1); return 'Up to date · profile synced'; }
            return 'You’re on the latest version';
          }} />
          <MenuDrawer open={sheet === 'menu'} close={() => setSheet(null)} r={active} name={label(active.school.id, track)} userName={userName} setUserName={setUserName}
            appearance={appearance} setAppearance={setAppearance} theme={theme} go={go} openSheet={(x) => setSheet(x)} isLaw={kind === 'law'} email={session?.user.email ?? null}
            replay={() => { setSheet(null); setOnboarded(false); }} reset={() => { setS(DEFAULTS); setPinned([]); setSheet(null); }} isPro={pro.pro} openPro={() => askPro(null)} exportPdf={exportPdf} />
          <SheetView open={sheet === 'menu' ? null : sheet} setOpen={setSheet} lawStats={lawStats} lawSchool={lawSchool.name} colors={PAL[theme].series} appearance={appearance} setAppearance={setAppearance} userName={userName} setUserName={setUserName} replay={() => { setSheet(null); setOnboarded(false); }} reset={() => { setS(DEFAULTS); setPinned([]); setSheet(null); }}
            session={session} profile={profile} setProfile={setProfile} syncState={syncState} pro={pro} proReason={proReason} />
        </>
      )}
    </div>
    </ThemeCtx.Provider>
  );
}

/* ═══════════ Launch & onboarding ═══════════ */

function Splash({ leaving }: { leaving: boolean }) {
  return (
    <div className={`splash ${leaving ? 'splash-out' : ''}`} role="img" aria-label="Bear College">
      <div className="splash-brand">
        <div className="splash-mark">
          <ParticleBear mode="assemble" width={160} height={200} count={1100} duration={1350} />
          <img src={bearLogo} alt="" draggable={false} className="splash-solid" />
        </div>
        <div className="display splash-word">BEAR</div>
        <div className="splash-sub">COLLEGE</div>
      </div>
    </div>
  );
}

/** Pull down at the top of any screen to refresh: the particles gather, then the app reloads. */
function PullToRefresh({ disabled, onRefresh }: { disabled: boolean; onRefresh: () => Promise<string>; tab: Tab }) {
  const theme = useContext(ThemeCtx);
  const dots: [string, string] = theme === 'dark' ? ['rgb(196 222 255)', 'rgb(110 176 255)'] : ['rgb(30 111 217)', 'rgb(123 92 214)'];
  const [pull, setPull] = useState(0);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [top, setTop] = useState(0);
  const dis = useRef(disabled); dis.current = disabled;
  const onRef = useRef(onRefresh); onRef.current = onRefresh;
  useEffect(() => {
    const root = document.getElementById('root'); if (!root) return undefined;
    let y0 = -1, x0 = 0, on = false, cur = 0;
    const start = (e: TouchEvent) => {
      if (dis.current || root.scrollTop > 0 || e.touches.length !== 1) { y0 = -1; return; }
      y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; on = false; cur = 0;
      setTop(document.querySelector('header')?.getBoundingClientRect().bottom ?? 0);
    };
    const move = (e: TouchEvent) => {
      if (y0 < 0) return;
      const dy = e.touches[0].clientY - y0, dx = Math.abs(e.touches[0].clientX - x0);
      if (!on) {
        if (dy > 10 && dy > dx * 1.5 && root.scrollTop <= 0) on = true;
        else { if (dy < -6 || dx > 14) y0 = -1; return; }
      }
      cur = Math.min(150, dy * 0.5); setPull(cur);
    };
    const end = () => {
      if (on) {
        if (cur >= 72) {
          setBusy(true);
          const t0 = Date.now();
          onRef.current().catch(() => 'Couldn’t refresh. Try again.').then((msg) => {
            // Keep the animation on screen at least briefly, then say what happened.
            window.setTimeout(() => { setBusy(false); setNote(msg); window.setTimeout(() => setNote(''), 2200); }, Math.max(0, 800 - (Date.now() - t0)));
          });
        }
        setPull(0);
      }
      y0 = -1; on = false; cur = 0;
    };
    root.addEventListener('touchstart', start, { passive: true });
    root.addEventListener('touchmove', move, { passive: true });
    root.addEventListener('touchend', end); root.addEventListener('touchcancel', end);
    return () => { root.removeEventListener('touchstart', start); root.removeEventListener('touchmove', move); root.removeEventListener('touchend', end); root.removeEventListener('touchcancel', end); };
  }, []);
  const p = busy ? 1 : Math.min(1, pull / 72);
  if (note && !busy && pull <= 0) {
    return (
      <div className="fixed inset-x-0 z-[45] flex justify-center pointer-events-none enter" style={{ top: top + 12 }}>
        <span className="glass !rounded-full px-4 py-2 text-[13px] font-semibold" role="status" data-testid="refresh-note">{note}</span>
      </div>
    );
  }
  if (pull <= 0 && !busy) return null;
  return (
    <div className="fixed inset-x-0 z-[45] flex justify-center pointer-events-none" style={{ top, transform: `translateY(${busy ? 14 : pull - 40}px)`, opacity: busy ? 1 : Math.min(1, p * 1.6), transition: busy ? 'transform .25s cubic-bezier(.16,1,.3,1)' : undefined }} data-testid={busy ? 'refreshing' : 'pull'}>
      <div className="w-12 h-12 rounded-full grid place-items-center relative" style={{ background: 'var(--bar-solid)', border: '1px solid var(--bar-line)', boxShadow: 'var(--bar-shadow)' }}>
        <svg className={`absolute inset-0 ${busy ? 'spin-ring' : ''}`} viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22.5" fill="none" stroke="var(--accent)" strokeOpacity=".7" strokeWidth="1.5" strokeLinecap="round" strokeDasharray={`${(busy ? 0.3 : p) * 141.4} 141.4`} transform="rotate(-90 24 24)" /></svg>
        <ParticleBear mode="swirl" width={38} height={38} progress={p} soft colors={dots} />
      </div>
      <span className="sr-only" role="status">{busy ? 'Refreshing' : ''}</span>
    </div>
  );
}

/** Offline: the bear turns to drifting dust in a small note above the tab bar. Back online: it reforms. */
function NetworkStatus() {
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine !== false));
  const [back, setBack] = useState(false);
  useEffect(() => {
    let t = 0;
    const off = () => { setOnline(false); setBack(false); };
    const on = () => { setOnline(true); setBack(true); window.clearTimeout(t); t = window.setTimeout(() => setBack(false), 2600); };
    window.addEventListener('offline', off); window.addEventListener('online', on);
    return () => { window.removeEventListener('offline', off); window.removeEventListener('online', on); window.clearTimeout(t); };
  }, []);
  if (online && !back) return null;
  return (
    <div className="fixed inset-x-0 z-[46] flex justify-center px-4 pointer-events-none offline-pos" data-testid={online ? 'back-online' : 'offline'}>
      <div className="enter flex items-center gap-3 rounded-[22px] pl-2 pr-4 py-2" style={{ background: 'rgb(var(--card-rgb) / .94)', border: `1px solid ${online ? 'rgb(var(--green-rgb) / .4)' : 'rgb(var(--frost-rgb) / .18)'}`, boxShadow: '0 18px 40px -18px rgba(0,0,0,.7)', backdropFilter: 'blur(18px)', WebkitBackdropFilter: 'blur(18px)' }}>
        <span className="w-12 h-12 rounded-2xl grid place-items-center shrink-0" style={{ background: 'rgb(var(--fg-rgb) / .05)' }}>
          {online ? <ParticleBear mode="assemble" width={40} height={44} count={220} duration={1100} tint="#5FE3A1" /> : <ParticleBear mode="dust" width={40} height={44} count={180} />}
        </span>
        <span>
          <span className="block text-[13.5px] font-semibold">{online ? 'Back online' : 'You’re offline'}</span>
          <span className="block text-[11.5px]" style={{ color: 'var(--ink-3)' }}>{online ? 'Links and updates work again' : 'Your plan still works on this device'}</span>
        </span>
      </div>
    </div>
  );
}


function Onboarding({ track, setTrack, active, schools, setActive, s, setS, finish, userName, setUserName, profile, setProfile, onLogin, switchOu }: {
  onLogin: () => void; switchOu: (res: boolean) => void;
  track: Track; setTrack: (t: Track) => void; active: Result; schools: School[]; setActive: (id: string) => void;
  s: Settings; setS: React.Dispatch<React.SetStateAction<Settings>>; finish: () => void; userName: string; setUserName: (v: string) => void;
  profile: Profile; setProfile: React.Dispatch<React.SetStateAction<Profile>>;
}) {
  const [step, setStep] = useState(0);
  const kind = kindOf(track);
  const careers = CAREERS.filter((c) => c.kind === kind);
  const careerId = careerIdFor(kind, s);
  const career = careers.find((c) => c.id === careerId) ?? careers[0];
  const steps = 5;
  const sug = suggestFromGoals(profile.goals, profile.field);
  const sugKind = sug.tracks[0] ? kindOf(sug.tracks[0]) : null;
  const sugCareer = sugKind && (DUALS[sug.tracks[0]]?.career ?? sug.careers.find((id) => CAREERS.some((c) => c.id === id && c.kind === sugKind)));
  // Paths that fit your goals and major first, best fit first; then the rest
  const pathOrder = TRACKS.map((t, i) => ({ t, r: sug.tracks.includes(t.value) ? sug.tracks.indexOf(t.value) : 100 + i })).sort((a, b) => a.r - b.r).map((x) => x.t);
  const next = () => {
    if (step === 1 && sug.tracks[0]) {
      const t = sug.tracks[0]; setTrack(t);
      const k = kindOf(t);
      const c = DUALS[t]?.career ?? sug.careers.find((id) => CAREERS.some((x) => x.id === id && x.kind === k));
      if (c) setS((p) => ({ ...p, ...careerPatch(k, c, p), salaryOverride: null }));
    }
    return step < steps - 1 ? setStep(step + 1) : finish();
  };
  const toggleGoal = (id: string) => setProfile((p) => ({ ...p, goals: p.goals.includes(id) ? p.goals.filter((g) => g !== id) : [...p.goals, id] }));
  const sc = active.school;
  const picked = useRef(false); // the person tapped a school themselves
  const home = profile.homeState ? schoolForState(kind, profile.homeState) : null;
  const applyHome = (st: string) => {
    if (st) switchOu(st === 'OK');
    const h = st ? schoolForState(kind, st) : null;
    if (h && !picked.current) setActive(h.id);
  };
  useEffect(() => { if (step === 3 && profile.homeState) applyHome(profile.homeState); }, [step, kind]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="relative z-10 mx-auto flex flex-col px-5 top-clear" style={{ maxWidth: 520, height: '100dvh', paddingBottom: 'max(18px, env(safe-area-inset-bottom))' }}>
      <div className="flex items-center gap-1.5 mb-5 shrink-0">
        {Array.from({ length: steps }, (_, i) => (
          <span key={i} className="h-[3px] flex-1 rounded-full overflow-hidden" style={{ background: 'rgb(var(--fg-rgb) / .1)' }}>
            <motion.span className="block h-full" style={{ background: 'var(--accent)' }} initial={false} animate={{ width: i <= step ? '100%' : '0%' }} transition={{ duration: 0.6, ease: EASE }} />
          </span>
        ))}
      </div>
      <div key={step} className="flex-1 min-h-0 overflow-y-auto no-bar enter-x -mx-1 px-1" data-testid={`ob-step-${step}`}>
        {step === 0 && (
          <div className="min-h-full flex flex-col justify-center items-center text-center">
            <div className="ob-logo"><BearMark width={104} /></div>
            <h1 className="text-[34px] leading-[1.05] font-semibold tracking-[-.03em] mt-8">Know what your degree costs <span style={{ color: 'var(--accent-soft)' }}>before it costs you.</span></h1>
            <p className="text-[15px] leading-relaxed mt-3" style={{ color: 'var(--ink-2)' }}>Four quick questions. Then Bear College shows what you’d owe, what you’d earn and when you’d reach your first million.</p>
            <NameField value={userName} onChange={setUserName} className="mt-7 w-full text-left" />
            <button className="mt-4 text-[14px] underline underline-offset-4 press" style={{ color: 'var(--ink-2)' }} onClick={onLogin} data-testid="ob-login">Already have an account? Log in</button>
          </div>
        )}
        {step === 1 && (
          <>
            <ObHead eyebrow="Question 1 of 4" title="What are you aiming for?" note="Pick everything that fits. We’ll suggest a path and a career, and you can change both." />
            <div className="eyebrow mb-2">Where are you now?</div>
            <div className="flex flex-wrap gap-2 mb-5" role="radiogroup" aria-label="Where you are now">
              {LIFE_STAGES.map((x) => (
                <button key={x.id} role="radio" aria-checked={profile.stage === x.id} className="chip press !py-2.5 !px-4" aria-pressed={profile.stage === x.id}
                  onClick={() => setProfile((p) => ({ ...p, stage: p.stage === x.id ? '' : x.id }))} data-testid={`stage-${x.id}`}>{x.label}</button>
              ))}
            </div>
            <label className="block mb-5">
              <span className="eyebrow block mb-2">Your major or field <span className="normal-case tracking-normal font-normal" style={{ color: 'var(--ink-3)' }}>(optional)</span></span>
              <input value={profile.field} onChange={(e) => setProfile((p) => ({ ...p, field: e.target.value.slice(0, 40) }))} placeholder="e.g. Political science, nursing, film" data-testid="field-input"
                className="w-full rounded-2xl px-4 py-3 text-[16px] outline-none hairline" style={{ background: 'rgb(var(--fg-rgb) / .04)', color: 'var(--ink)' }} />
            </label>
            <div className="eyebrow mb-2">Your goals</div>
            <div className="grid grid-cols-2 gap-2" role="group" aria-label="Your goals">
              {GOALS.map((g) => {
                const on = profile.goals.includes(g.id);
                return (
                  <button key={g.id} aria-pressed={on} onClick={() => toggleGoal(g.id)} data-testid={`goal-${g.id}`}
                    className="press relative rounded-[18px] hairline flex items-center gap-2.5 text-left pl-3.5 pr-6 py-3 min-h-[56px]"
                    style={{ background: on ? 'rgb(var(--accent-rgb) / .16)' : 'rgb(var(--fg-rgb) / .035)', borderColor: on ? 'rgb(var(--accent-rgb) / .7)' : undefined }}>
                    <span className="text-[20px] leading-none" style={{ filter: on ? undefined : 'grayscale(.6)', opacity: on ? 1 : 0.8 }}>{g.icon}</span>
                    <span className="text-[13.5px] font-semibold leading-tight">{g.label}</span>
                    {on && <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full grid place-items-center text-[9px] font-bold" style={{ background: 'var(--accent)', color: '#fff' }}>✓</span>}
                  </button>
                );
              })}
            </div>
            {sug.tracks[0] && (
              <div className="glass !rounded-2xl p-4 mt-4" data-testid="goal-suggest">
                <div className="eyebrow mb-1">Suggested for you</div>
                <div className="text-[15px] font-semibold">{TRACKS.find((t) => t.value === sug.tracks[0])?.long}{sugCareer && CAREER_INFO[sugCareer] ? ` → ${CAREER_INFO[sugCareer].short}` : ''}</div>
                <div className="text-[12.5px] mt-1" style={{ color: 'var(--ink-3)' }}>Based on {profile.goals.length > 0 ? 'your goals' : ''}{profile.goals.length > 0 && sug.major ? ' and ' : ''}{sug.major ? `your ${sug.major.toLowerCase()} major` : ''}. Continue to see it, or pick something else on the next screens.</div>
                {sug.notHere && <div className="text-[12.5px] mt-2 leading-snug" style={{ color: 'var(--ink-3)' }} data-testid="suggest-nothere">Bear College doesn’t cover {sug.notHere} yet.</div>}
              </div>
            )}
          </>
        )}
        {step === 2 && (
          <>
            <ObHead eyebrow="Question 2 of 4" title="Which path are you weighing?" />
            <div className="grid grid-cols-3 gap-2.5" role="radiogroup" aria-label="Path">
              {pathOrder.map((t) => (
                <Tile key={t.value} on={track === t.value} onPick={() => setTrack(t.value)} testId={`ob-${t.value}`}
                  top={<><span className="text-[24px] leading-none mb-1" aria-hidden="true" style={{ filter: track === t.value ? undefined : 'grayscale(.5)', opacity: track === t.value ? 1 : 0.85 }}>{TRACK_ICON[t.value]}</span><span className="display text-[19px] font-semibold tracking-tight">{TRACK_INFO[t.value].short}</span></>}
                  label={TRACK_INFO[t.value].years} sub={sug.tracks.slice(0, 2).includes(t.value) ? '★ For you' : FIELD_OF[kindOf(t.value)]} />
              ))}
            </div>
            <Detail title={TRACKS.find((t) => t.value === track)!.long} body={TRACK_INFO[track].what}>
              <DetailRow k="Schools in Bear College" v={schools.map((x) => x.short).join(' · ')} />
              <DetailRow k="Jobs it leads to" v={careers.map((c) => CAREER_INFO[c.id]?.short ?? c.label).join(' · ')} />
            </Detail>
          </>
        )}
        {step === 3 && (
          <>
            <ObHead eyebrow="Question 3 of 4" title="Pick a school to start with." note="You can compare the others later." />
            <label className="block mb-4">
              <span className="eyebrow block mb-2">Your home state <span className="normal-case tracking-normal font-normal" style={{ color: 'var(--ink-3)' }}>(sets in-state tuition and a nearby school)</span></span>
              <span className="relative block">
                <select value={profile.homeState ?? ''} onChange={(e) => { const st = e.target.value; picked.current = false; setProfile((p) => ({ ...p, homeState: st })); applyHome(st); }}
                  className="w-full rounded-2xl px-4 py-3 pr-10 text-[16px] outline-none hairline appearance-none" data-testid="ob-home-state" aria-label="Your home state"
                  style={{ background: 'rgb(var(--fg-rgb) / .04)', color: profile.homeState ? 'var(--ink)' : 'var(--ink-3)', WebkitAppearance: 'none' }}>
                  <option value="">Choose a state</option>{US_STATES.map((st) => <option key={st} value={st}>{STATE_NAMES[st] ?? st}</option>)}
                </select>
                <span aria-hidden="true" className="absolute right-4 top-1/2 -translate-y-1/2 text-[12px]" style={{ color: 'var(--ink-3)' }}>▾</span>
              </span>
              {home && (
                <span className="block text-[12.5px] mt-1.5" style={{ color: 'var(--ink-3)' }} data-testid="ob-home-note">
                  {home.inState ? `Starting you at ${SCHOOLS.find((x) => x.id === home.id)?.name}, in your state.` : `No ${kind === 'law' ? 'law school' : 'program'} in your state here yet. Starting you at the nearest, ${SCHOOLS.find((x) => x.id === home.id)?.name}.`}
                </span>
              )}
            </label>
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="School">
              {schools.map((x) => (
                <Tile key={x.id} on={sc.id === x.id} onPick={() => { picked.current = true; setActive(x.id); }} testId={`ob-${x.id}`} compact
                  top={<LogoSlot school={x} size={38} round />} label={x.short} />
              ))}
            </div>
            <Detail title={sc.name} body={sc.vibe} serif>
              <DetailRow k="Program" v={sc.program} />
              <DetailRow k={sc.kind === 'phd' ? 'Stipend' : 'Tuition / yr'} v={sc.kind === 'phd' ? `${fmt(sc.stipend)} a year, tuition waived` : fmt(sc.tuition)} />
              <DetailRow k="Where" v={cityOf(sc.id)} />
            </Detail>
          </>
        )}
        {step === 4 && (
          <>
            <ObHead eyebrow="Question 4 of 4" title="What do you want to do after?" />
            <div className="grid grid-cols-3 gap-2.5" role="radiogroup" aria-label="Career">
              {careers.map((c) => (
                <Tile key={c.id} on={careerId === c.id} onPick={() => setS((p) => ({ ...p, ...careerPatch(kind, c.id, p), salaryOverride: null }))} testId={`ob-${c.id}`}
                  top={<span className="text-[13.5px] font-semibold leading-tight">{CAREER_INFO[c.id]?.short ?? c.label}</span>}
                  label={fmt(c.salary)} sub={sug.careers.slice(0, 3).includes(c.id) ? '★ For you' : 'to start'} />
              ))}
            </div>
            <CareerDetail c={career} />
          </>
        )}
      </div>
      <div className="flex gap-3 pt-4 shrink-0">
        {step > 0 && <button className="btn-ghost press !rounded-full !px-6 !py-3.5" onClick={() => setStep(step - 1)}>Back</button>}
        <button className="btn-primary press flex-1 !py-3.5" onClick={next} data-testid="ob-next">{step === 0 ? 'Get started' : step === steps - 1 ? 'See my plan' : 'Continue'}</button>
      </div>
    </div>
  );
}

function ObHead({ eyebrow, title, note }: { eyebrow: string; title: string; note?: string }) {
  return (
    <div className="mb-4">
      <div className="eyebrow">{eyebrow}</div>
      <h2 className="text-[26px] font-semibold tracking-[-.02em] mt-1.5 leading-tight">{title}</h2>
      {note && <p className="text-[13px] mt-1" style={{ color: 'var(--ink-3)' }}>{note}</p>}
    </div>
  );
}

function Tile({ on, onPick, top, label, sub, compact, testId }: { on: boolean; onPick: () => void; top: React.ReactNode; label: string; sub?: string; compact?: boolean; testId?: string }) {
  return (
    <button role="radio" aria-checked={on} onClick={onPick} data-testid={testId}
      className={`press relative rounded-[20px] hairline flex flex-col items-center justify-center text-center ${compact ? 'gap-1.5 py-3 px-1' : 'gap-1 py-4 px-2 min-h-[92px]'}`}
      style={{ background: on ? 'rgb(var(--accent-rgb) / .16)' : 'rgb(var(--fg-rgb) / .035)', borderColor: on ? 'rgb(var(--accent-rgb) / .7)' : undefined, boxShadow: on ? '0 10px 24px -14px rgb(var(--accent-rgb) / .9)' : undefined }}>
      {on && <span className="absolute top-2 right-2 w-4 h-4 rounded-full grid place-items-center text-[9px] font-bold" style={{ background: 'var(--accent)', color: '#fff' }}>✓</span>}
      {top}
      <span className={`${compact ? 'text-[11px]' : 'text-[12px]'} font-semibold tnum leading-tight w-full truncate`} style={{ color: on ? 'var(--ink)' : 'var(--ink-2)' }}>{label}</span>
      {sub && <span className="text-[10px] -mt-0.5" style={{ color: 'var(--ink-3)' }}>{sub}</span>}
    </button>
  );
}

function Detail({ title, body, serif, children }: { title: string; body: string; serif?: boolean; children?: React.ReactNode }) {
  return (
    <section className="glass p-4 mt-3 enter" key={title} data-testid="ob-detail">
      <div className={`${serif ? 'school text-[19px]' : 'text-[16px]'} font-semibold leading-tight`}>{title}</div>
      <p className="text-[12.5px] leading-snug mt-1.5" style={{ color: 'var(--ink-2)' }}>{body}</p>
      {children && <div className="mt-3 space-y-2">{children}</div>}
    </section>
  );
}
function DetailRow({ k, v }: { k: string; v: string }) {
  return <div className="text-[12px] leading-snug"><span className="block text-[10.5px] uppercase tracking-[.1em] font-semibold" style={{ color: 'var(--ink-3)' }}>{k}</span><span style={{ color: 'var(--ink)' }}>{v}</span></div>;
}

/** What a career is, who hires, the job titles, and where to look for openings. */
function CareerDetail({ c, flat }: { c: { id: string; label: string; salary: number; note: string }; flat?: boolean }) {
  const info = CAREER_INFO[c.id];
  if (!info) return null;
  return (
    <section className={flat ? '' : 'glass p-4 mt-3 enter'} key={c.id} data-testid="career-detail">
      <div className="flex items-baseline justify-between gap-2">
        <div className="text-[16px] font-semibold leading-tight">{c.label}</div>
        <div className="display text-[15px] font-semibold tnum" style={{ color: 'var(--accent-soft)' }}>{fmt(c.salary)}</div>
      </div>
      <p className="text-[12.5px] leading-snug mt-1.5" style={{ color: 'var(--ink-2)' }}>{info.what}</p>
      <div className="mt-3 text-[10.5px] uppercase tracking-[.1em] font-semibold" style={{ color: 'var(--ink-3)' }}>Who hires</div>
      <div className="flex flex-wrap gap-1.5 mt-1.5">{info.employers.map((e) => <span key={e} className="text-[11.5px] font-medium px-2.5 py-1 rounded-full" style={{ background: 'rgb(var(--fg-rgb) / .06)' }}>{e}</span>)}</div>
      <div className="mt-3 text-[10.5px] uppercase tracking-[.1em] font-semibold" style={{ color: 'var(--ink-3)' }}>Jobs to look for</div>
      <ul className="mt-1 text-[12.5px] space-y-0.5">{info.roles.map((r) => <li key={r} className="flex gap-2"><span style={{ color: 'var(--accent-soft)' }}>•</span>{r}</li>)}</ul>
      <div className="flex flex-wrap gap-1.5 mt-3">
        {info.links.map((l) => (
          <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer" className="press text-[11.5px] font-semibold px-3 py-1.5 rounded-full flex items-center gap-1" style={{ background: 'var(--primary-bg)', color: 'var(--primary-fg)' }}>
            {l.label}<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M7 17 17 7M9 7h8v8" /></svg>
          </a>
        ))}
      </div>
    </section>
  );
}


/* ═══════════ Plan: greeting, schools, chart, stats, cost, coach ═══════════ */

const greeting = () => { const h = new Date().getHours(); return h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : h < 22 ? 'Good evening' : 'Good night'; };
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const debtFreeRow = (r: Result) => (r.debtAtGrad < 1 ? null : r.rows.find((y) => y.year > r.schoolYears && y.loanBalance < 1) ?? null);
const interestPaid = (r: Result) => { const f = debtFreeRow(r); if (!f) return null; return Math.max(0, r.rows.filter((y) => y.year <= f.year).reduce((t, y) => t + y.loanPayments, 0) - r.debtAtGrad); };

function PlanTab({ r, track, s, setS, name, userName, results, setActive, go, openLawPaths, profileField }: {
  profileField?: string;
  r: Result; track: Track; s: Settings; setS: React.Dispatch<React.SetStateAction<Settings>>; name: string; userName: string;
  results: Record<string, Result>; setActive: (id: string) => void; go: (t: Tab) => void; openLawPaths: () => void;
}) {
  const pal = usePal();
  const theme = useContext(ThemeCtx);
  const [span, setSpan] = useState<'10' | 'm'>('10');
  const best = useMemo(() => {
    let top: { id: AccelId; label: string; delta: number } | null = null;
    for (const a of ACCELERATORS) {
      if (!accelApplies(a.id, r.school) || s.accel.includes(a.id)) continue;
      const w = simulate(r.school, track, { ...s, accel: [...s.accel, a.id] });
      const d = (r.millionYear ?? 99) - (w.millionYear ?? 99);
      if (d > 0 && (!top || d > top.delta)) top = { id: a.id, label: a.label, delta: d };
    }
    return top;
  }, [r, track, s]);
  const all = Object.values(results);
  const ranked = [...all].sort((a, b) => b.netWorth10 - a.netWorth10);
  const workAge = s.age + r.schoolYears;
  const debtFree = debtFreeRow(r);
  const endAge = r.millionAge ?? s.age + r.rows.length - 1;

  // working now instead of grad school: same assumptions, no grad-school loans
  const workNow = useMemo<WorkNowView>(() => {
    const major = BACHELOR_MAJORS.find((m) => m.id === s.baseMajor) ?? matchMajor(profileField);
    const salary = s.baseSalary ?? major.salary;
    const work = simulateWorkNow(s, salary);
    const grad = simulate(r.school, track, s, 45, false);
    const at = (rows: { age: number; netWorth: number }[]) => (age: number) => rows.find((x) => x.age === age)?.netWorth ?? null;
    const gAge = Math.min(GRADE_AGE, grad.rows[grad.rows.length - 1].age);
    const { pct, grade } = roiGrade(at(grad.rows)(gAge) ?? 0, at(work.rows)(gAge) ?? 0);
    return { major, salary, pct, grade, gradeAge: gAge, custom: s.baseSalary != null, crossover: crossoverAge(grad.rows, work.rows, r.schoolYears), gradAt: at(grad.rows), workAt: at(work.rows),
      gradMillion: grad.millionAge, workMillion: work.millionAge, schoolEnd: s.age + r.schoolYears - 1 };
  }, [r, track, s, profileField]);

  // chart
  const rows = span === '10' ? r.years : r.rows;
  const data = rows.map((y) => ({ age: y.age, v: y.netWorth, b: workNow.workAt(y.age) }));
  const minI = data.reduce((m, d, i) => (d.v < data[m].v ? i : m), 0);
  const keyIdx = new Set([0, minI, data.length - 1]);
  const lastSchoolAge = s.age + r.schoolYears - 1;

  // stats vs the average school on this path
  const stats: { k: string; sub: string; v: number | null; show: string; avgV: number | null; lowerBetter: boolean; money: boolean }[] = [
    { k: 'You’d owe', sub: 'At graduation', v: r.debtAtGrad, show: r.debtAtGrad < 1 ? 'Nothing' : fmt(r.debtAtGrad), avgV: avg(all.map((x) => x.debtAtGrad)), lowerBetter: true, money: true },
    { k: 'Loan payment', sub: 'Per month', v: r.annualPayment / 12, show: r.annualPayment < 1 ? '—' : fmt(r.annualPayment / 12), avgV: avg(all.map((x) => x.annualPayment / 12)), lowerBetter: true, money: true },
    { k: 'Interest paid', sub: 'Over the loan', v: interestPaid(r), show: r.debtAtGrad < 1 ? '$0' : interestPaid(r) === null ? '—' : fmt(interestPaid(r)!), avgV: avg(all.map(interestPaid).filter((x): x is number => x !== null)), lowerBetter: true, money: true },
    { k: 'Debt-free', sub: 'Age', v: debtFree ? debtFree.age : r.debtAtGrad < 1 ? workAge : null, show: r.debtAtGrad < 1 ? 'No loans' : debtFree ? `${debtFree.age}` : '—', avgV: avg(all.map((x) => { const f = debtFreeRow(x); return f ? f.age : x.debtAtGrad < 1 ? s.age + x.schoolYears : NaN; }).filter((x) => !Number.isNaN(x))), lowerBetter: true, money: false },
  ];

  // what the school years cost, and how they'd be paid
  const sy = r.rows.filter((y) => y.year <= r.schoolYears);
  const costs = [
    { k: 'Tuition', v: sy.reduce((t, y) => t + y.school, 0), c: pal.series[0] },
    { k: 'Living', v: sy.reduce((t, y) => t + y.living, 0), c: pal.series[2] },
    { k: 'Childcare', v: sy.reduce((t, y) => t + y.childcare, 0), c: pal.series[3] },
    { k: 'Taxes', v: sy.reduce((t, y) => t + y.taxes, 0), c: pal.gold },
  ].filter((x) => x.v > 0);
  const costTotal = costs.reduce((t, x) => t + x.v, 0);
  const pays = [
    { k: 'Loans', v: sy.reduce((t, y) => t + y.borrowed, 0), c: pal.red },
    { k: 'Work & stipend', v: sy.reduce((t, y) => t + y.income + y.spouse, 0), c: pal.green },
    { k: 'Grants', v: sy.reduce((t, y) => t + y.grants, 0), c: pal.gold },
  ].filter((x) => x.v > 0);
  const payTotal = pays.reduce((t, x) => t + x.v, 0) || 1;

  const segs = [
    { label: 'In school', from: s.age, to: workAge, color: 'var(--accent)' },
    ...(debtFree ? [{ label: 'Paying off loans', from: workAge, to: debtFree.age, color: 'rgb(var(--accent-rgb) / .4)' }] : []),
    { label: r.millionAge ? 'Building to $1M' : 'Building wealth', from: debtFree ? debtFree.age : workAge, to: Math.max(endAge, (debtFree ? debtFree.age : workAge) + 1), color: 'var(--gold)' },
  ];

  return (
    <div className="space-y-4 pt-1">
      <section className="greet -mx-2 px-5 pt-5 pb-4 rounded-[30px]" data-testid="greeting">
        <div className="text-[14px]" style={{ color: 'var(--ink-2)' }}>{greeting()}{userName ? ',' : ''}</div>
        <h1 className="display text-[30px] font-semibold tracking-[-.02em] leading-tight">{userName || 'Here’s your plan'}</h1>
        <p className="text-[13px] mt-1 flex items-center gap-2 flex-wrap" style={{ color: 'var(--ink-3)' }}>
          <span>{name} · {r.career.label}</span>
          <button className="press flex items-center gap-1.5" onClick={() => document.querySelector('[data-testid=worknow]')?.scrollIntoView({ behavior: 'smooth', block: 'start' })} data-testid="greet-grade" aria-label={`ROI grade ${workNow.grade}, ${fmtPct(workNow.pct)} versus working now. Show details`}>
            <GradeChip grade={workNow.grade} small /><span className="tnum text-[12px]">{fmtPct(workNow.pct)} vs. working now</span>
          </button>
        </p>
        <div className="flex items-baseline justify-between mt-5">
          <div className="text-[13px] font-semibold">Your schools</div>
          <div className="text-[11px]" style={{ color: 'var(--ink-3)' }}>Best year 10 first · tap to switch</div>
        </div>
        <div className="flex gap-3.5 overflow-x-auto no-bar -mx-5 px-5 pt-3 pb-1" data-testid="school-row">
          {ranked.map((x) => {
            const on = x.school.id === r.school.id;
            return (
              <button key={x.school.id} className="press shrink-0 w-[60px] flex flex-col items-center gap-1.5" onClick={() => setActive(x.school.id)} aria-pressed={on} aria-label={`Switch to ${x.school.name}`}>
                <span className="rounded-full p-[3px]" style={{ boxShadow: on ? '0 0 0 2px var(--accent)' : 'none' }}><LogoSlot school={x.school} size={50} round /></span>
                <span className="text-[10.5px] font-medium truncate w-full text-center" style={{ color: on ? 'var(--ink)' : 'var(--ink-3)' }}>{x.school.short}</span>
              </button>
            );
          })}
        </div>
        <p className="text-[11px] leading-snug mt-2.5 px-1" style={{ color: 'var(--ink-3)' }} data-testid="school-source">
          <span className="font-semibold" style={{ color: /^(Est|Proxy|Floor|2025)/.test(r.school.basis) ? 'var(--gold)' : 'var(--accent-soft)' }}>{r.school.basis.startsWith('Reported') ? 'Verified Dec 2026' : /^(Est|Proxy|Floor|2025)/.test(r.school.basis) ? 'Estimate' : 'Calculated from official 2026-27 rates'}</span>
          {' · '}{r.school.basis.replace(/^(Reported|Est\.|Proxy|Floor):?\s*/, '')} · Source: {r.school.source}
        </p>
      </section>

      <section className="glass p-5 overflow-hidden">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-[13px] font-semibold">Net worth</div>
            <div className="text-[11px]" style={{ color: 'var(--ink-3)' }}>{span === '10' ? 'Year 10' : r.millionAge ? `Reaches $1M at ${r.millionAge}` : `By age ${endAge}`}</div>
          </div>
          <div className="flex p-0.5 rounded-full hairline text-[11.5px] font-semibold" role="radiogroup" aria-label="Chart span">
            {([['10', '10 yrs'], ['m', 'To $1M']] as const).map(([v, l]) => (
              <button key={v} role="radio" aria-checked={span === v} onClick={() => setSpan(v)} className="px-3 py-1 rounded-full" data-testid={`span-${v}`}
                style={span === v ? { background: 'var(--primary-bg)', color: 'var(--primary-fg)' } : { color: 'var(--ink-3)' }}>{l}</button>
            ))}
          </div>
        </div>
        <div className="display text-[44px] font-semibold tracking-[-.03em] leading-none mt-3 tnum" style={{ color: (span === '10' ? r.netWorth10 : data[data.length - 1].v) >= 0 ? 'var(--ink)' : RED }} data-testid="hero-nw">
          <Counter value={span === '10' ? r.netWorth10 : data[data.length - 1].v} />
        </div>
        <div className="-mx-5 mt-3" style={{ height: 160 }}>
          <ResponsiveContainer>
            <AreaChart data={data} margin={{ top: 28, right: 26, left: 26, bottom: 0 }}>
              <defs><linearGradient id="heroFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={pal.accent} stopOpacity={0.32} /><stop offset="1" stopColor={pal.accent} stopOpacity={0} /></linearGradient></defs>
              <ReferenceArea x1={s.age} x2={Math.max(s.age, lastSchoolAge)} fill={pal.accent} fillOpacity={0.07} />
              <ReferenceLine y={0} stroke={pal.line} strokeOpacity={0.3} strokeDasharray="3 4" />
              {span === 'm' && <ReferenceLine y={1e6} stroke={pal.gold} strokeDasharray="4 4" />}
              <XAxis dataKey="age" axisLine={false} tickLine={false} interval={span === '10' ? 1 : 'preserveStartEnd'} minTickGap={18} />
              <YAxis hide domain={[(m: number) => Math.min(0, m), (m: number) => Math.max(0, m)]} />
              <Area type="monotone" dataKey="b" stroke={pal.gold} strokeWidth={1.6} strokeDasharray="5 4" fill="none" dot={false} isAnimationActive={false} />
              <Area type="monotone" dataKey="v" stroke={pal.line} strokeWidth={2.2} fill="url(#heroFill)" dot={false} isAnimationActive={false}
                label={(p: { x: number; y: number; index: number; value: number }) => keyIdx.has(p.index) ? <PointTag key={p.index} x={p.x} y={p.y} value={p.value} theme={theme} /> : <g key={p.index} />} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="flex items-center gap-3 mt-2 text-[10.5px]" style={{ color: 'var(--ink-3)' }}>
          <span className="flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-[3px]" style={{ background: 'rgb(var(--accent-rgb) / .25)' }} />School years</span>
          <span className="flex items-center gap-1.5"><i className="w-3 border-t border-dashed" style={{ borderColor: pal.line }} />$0</span>
          <span className="flex items-center gap-1.5" data-testid="legend-worknow"><i className="w-3 border-t-2 border-dashed" style={{ borderColor: pal.gold }} />Working now</span>
          {span === 'm' && <span className="flex items-center gap-1.5"><i className="w-3 border-t border-dashed" style={{ borderColor: pal.gold }} />$1M</span>}
        </div>
      </section>

      <section>
        <div className="flex items-baseline justify-between mb-2 px-1">
          <div className="text-[15px] font-semibold">Summary</div>
          <div className="text-[11px]" style={{ color: 'var(--ink-3)' }}>vs. the average of {all.length} schools</div>
        </div>
        <div className="grid grid-cols-2 gap-2.5" data-testid="stats">
          {stats.map((x) => <StatCard key={x.k} {...x} />)}
        </div>
      </section>

      <WorkNowCard v={workNow} s={s} setS={setS} pathName={name} colors={{ grad: pal.line, work: pal.gold, up: pal.green, down: pal.red }} />

      <section className="glass p-5">
        <div className="flex items-baseline justify-between">
          <div className="text-[15px] font-semibold">Your path</div>
          <div className="text-[12px] tnum" style={{ color: 'var(--ink-3)' }}>Age {s.age} → {endAge}</div>
        </div>
        <div className="flex gap-[3px] h-3 mt-4 rounded-full overflow-hidden" aria-hidden="true">
          {segs.map((g) => <span key={g.label} style={{ flex: Math.max(1, g.to - g.from), background: g.color }} />)}
        </div>
        <ul className="mt-3.5 space-y-2.5">
          {segs.map((g) => (
            <li key={g.label} className="flex items-center gap-2.5 text-[13px]">
              <i className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: g.color }} />
              <span className="flex-1">{g.label}</span>
              <span className="tnum font-semibold">{g.from}–{g.to}</span>
              <span className="tnum w-12 text-right text-[11.5px]" style={{ color: 'var(--ink-3)' }}>{g.to - g.from} yrs</span>
            </li>
          ))}
        </ul>
      </section>

      {costTotal > 0 && (
        <section className="glass p-5" data-testid="cost-donut">
          <div className="text-[15px] font-semibold">What {r.schoolYears} years of school cost</div>
          <div className="text-[11.5px]" style={{ color: 'var(--ink-3)' }}>Tuition is after the scholarships set in Adjust</div>
          <div className="flex items-center gap-4 mt-4">
            <Donut parts={costs.map((x) => ({ v: x.v, c: x.c }))} size={132} center={<><div className="text-[10.5px]" style={{ color: 'var(--ink-3)' }}>Total</div><div className="school text-[20px] font-semibold tnum leading-tight">{fmt(costTotal)}</div></>} />
            <ul className="flex-1 min-w-0 space-y-2.5">
              {costs.map((x) => (
                <li key={x.k} className="text-[12.5px]">
                  <div className="flex items-center gap-2"><i className="w-1 h-3.5 rounded-full shrink-0" style={{ background: x.c }} /><span className="flex-1">{x.k}</span><span className="tnum font-semibold">{Math.round((x.v / costTotal) * 100)}%</span></div>
                  <div className="text-[11px] tnum pl-3" style={{ color: 'var(--ink-3)' }}>{fmt(x.v)}</div>
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-4 text-[12px] font-semibold">How you’d pay for it</div>
          <div className="flex h-2.5 mt-2 rounded-full overflow-hidden gap-[2px]">
            {pays.map((x) => <span key={x.k} style={{ flex: x.v, background: x.c }} />)}
          </div>
          <div className="flex flex-wrap gap-x-3.5 gap-y-1 mt-2 text-[11px]" style={{ color: 'var(--ink-3)' }}>
            {pays.map((x) => <span key={x.k} className="flex items-center gap-1.5"><i className="w-2 h-2 rounded-full" style={{ background: x.c }} />{x.k} <b className="tnum" style={{ color: 'var(--ink-2)' }}>{Math.round((x.v / payTotal) * 100)}%</b></span>)}
          </div>
        </section>
      )}

      {best && (
        <section className="flex items-end gap-2.5" data-testid="plan-lever">
          <span className="w-11 h-11 rounded-full grid place-items-center shrink-0 coach-avatar"><BearMark width={20} /></span>
          <div className="bubble flex-1 p-4">
            <div className="text-[11px] uppercase tracking-[.12em] gold font-semibold">Biggest lever</div>
            <div className="text-[15px] font-semibold leading-snug mt-1">{best.label}</div>
            <div className="text-[12.5px] mt-0.5" style={{ color: 'var(--ink-2)' }}>{best.delta >= 50 ? 'Puts $1M within reach.' : `Reaches $1M about ${best.delta} year${best.delta > 1 ? 's' : ''} sooner.`}</div>
            <div className="flex gap-2 mt-3">
              <button className="press rounded-full px-4 py-2 text-[12.5px] font-semibold" style={{ background: 'var(--gold)', color: '#1A1408' }} onClick={() => setS((p) => ({ ...p, accel: [...p.accel, best.id] }))} data-testid="lever-on">Turn it on</button>
              <button className="press rounded-full px-4 py-2 text-[12.5px] font-semibold hairline" onClick={() => go('million')}>See all</button>
            </div>
          </div>
        </section>
      )}

      <div className="flex flex-wrap justify-center gap-x-5 gap-y-2 pt-1 text-[13px] font-medium" style={{ color: 'var(--accent-soft)' }}>
        <button onClick={() => go('resources')}>Find money for school ›</button>
        {kindOf(track) === 'law' && <button onClick={openLawPaths}>Which law path is best? ›</button>}
      </div>
    </div>
  );
}

function PointTag({ x, y, value, theme }: { x: number; y: number; value: number; theme: Theme }) {
  const t = fmt(value), w = t.length * 6.6 + 14;
  const dark = theme === 'dark';
  return (
    <g pointerEvents="none">
      <circle cx={x} cy={y} r={3.6} fill={dark ? '#A8D4FF' : '#1E6FD9'} stroke={dark ? '#0B1220' : '#fff'} strokeWidth={2} />
      <rect x={x - w / 2} y={y - 27} width={w} height={18} rx={6} fill={dark ? '#EAF2FF' : '#0B1530'} />
      <text x={x} y={y - 14.5} textAnchor="middle" fontSize={10.5} fontWeight={700} fill={dark ? '#0B1220' : '#fff'}>{t}</text>
    </g>
  );
}

function StatCard({ k, sub, v, show, avgV, lowerBetter, money }: { k: string; sub: string; v: number | null; show: string; avgV: number | null; lowerBetter: boolean; money: boolean }) {
  const d = v === null || avgV === null || !Number.isFinite(avgV) ? null : v - avgV;
  const tiny = d === null || Math.abs(d) < (money ? 500 : 0.5);
  const good = d !== null && (lowerBetter ? d < 0 : d > 0);
  return (
    <div className="glass !rounded-[22px] p-3.5">
      <div className="text-[12.5px] font-semibold leading-tight">{k}</div>
      <div className="text-[10.5px]" style={{ color: 'var(--ink-3)' }}>{sub}</div>
      <div className="flex items-end justify-between gap-1 mt-2.5">
        <div className="display text-[21px] font-semibold tnum leading-none">{show}</div>
        {d !== null && (
          <span className="text-[10.5px] font-bold tnum px-1.5 py-0.5 rounded-md whitespace-nowrap"
            style={tiny ? { background: 'rgb(var(--fg-rgb) / .07)', color: 'var(--ink-3)' } : { background: good ? 'rgb(var(--green-rgb) / .14)' : 'rgb(var(--red-rgb) / .14)', color: good ? GREEN : RED }}>
            {tiny ? 'Avg' : `${d > 0 ? '↑' : '↓'} ${money ? fmt(Math.abs(d)) : `${Math.round(Math.abs(d))} yr`}`}
          </span>
        )}
      </div>
    </div>
  );
}

function Donut({ parts, size, center }: { parts: { v: number; c: string }[]; size: number; center: React.ReactNode }) {
  const total = parts.reduce((t, p) => t + p.v, 0) || 1;
  const r = size / 2 - 11, C = 2 * Math.PI * r;
  let acc = 0;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: 'rotate(-90deg)' }} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgb(var(--fg-rgb) / .06)" strokeWidth={18} />
        {parts.map((p, i) => {
          const len = (p.v / total) * C;
          const el = <circle key={i} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={p.c} strokeWidth={18} strokeDasharray={`${Math.max(0, len - 2.5)} ${C}`} strokeDashoffset={-acc} style={{ transition: 'stroke-dasharray .6s ease, stroke-dashoffset .6s ease' }} />;
          acc += len;
          return el;
        })}
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center"><div>{center}</div></div>
    </div>
  );
}

/* ═══════════ Compare: graph on top, ranked list with bars ═══════════ */

type SortKey = 'loans' | 'tuition' | 'income' | 'networth';
const SORTS: { id: SortKey; label: string; long: string; unit: string }[] = [
  { id: 'loans', label: 'Loans', long: 'Loans when you finish school', unit: 'owed' },
  { id: 'tuition', label: 'Tuition', long: 'Tuition per year', unit: 'per year' },
  { id: 'income', label: 'Income', long: 'Income over your first 10 years', unit: '10-yr income' },
  { id: 'networth', label: 'Net worth', long: 'Net worth in year 10', unit: 'year 10' },
];
const metric = (k: SortKey, sc: School, r: Result) =>
  k === 'loans' ? r.debtAtGrad : k === 'tuition' ? sc.tuition : k === 'income' ? r.years.reduce((t, y) => t + y.income, 0) : r.netWorth10;

function CompareTab({ grades, track, setTrack, schools, results, activeId, setActive, pinned, togglePin, openLawPaths, ouRes, switchOu, series, view, setView, unpin }: {
  grades: Record<string, { pct: number; grade: string }>;
  track: Track; setTrack: (t: Track) => void; schools: School[]; results: Record<string, Result>; activeId: string; setActive: (id: string) => void;
  pinned: string[]; togglePin: (id: string) => void; openLawPaths: () => void; ouRes: boolean; switchOu: (res: boolean) => void;
  series: { key: string; id: string; label: string; result: Result }[]; view: View; setView: (v: View) => void; unpin: (id: string) => void;
}) {
  const pal = usePal();
  const [sort, setSort] = useState<SortKey>('loans');
  const [desc, setDesc] = useState(true);
  const [openId, setOpenId] = useState<string | null>(null);
  const pick = (k: SortKey) => { if (k === sort) setDesc((d) => !d); else { setSort(k); setDesc(true); } };
  const ranked = useMemo(() => [...schools].sort((x, y) => {
    const d = metric(sort, x, results[x.id]) - metric(sort, y, results[y.id]);
    return desc ? -d : d;
  }), [schools, results, sort, desc]);
  const values = ranked.map((sc) => metric(sort, sc, results[sc.id]));
  const maxAbs = Math.max(1, ...values.map((v) => Math.abs(v)));
  const allSame = values.every((v) => Math.abs(v - values[0]) < 1);
  const lead = series.length > 1 ? [...series].sort((a, b) => b.result.netWorth10 - a.result.netWorth10)[0] : null;
  const seriesIdx = (id: string) => series.findIndex((x) => x.id === `${id}|${track}`);
  const fmtMetric = (k: SortKey, sc: School, r: Result) => (k === 'tuition' && !sc.tuition ? 'Waived' : k === 'loans' && r.debtAtGrad < 1 ? 'None' : fmt(metric(k, sc, r)));
  const theme = useContext(ThemeCtx);
  const [mode, setMode] = useState<'map' | 'growth'>('map');
  const [sel, setSel] = useState(activeId);
  const selId = schools.some((x) => x.id === sel) ? sel : activeId;
  const selSchool = schools.find((x) => x.id === selId);
  const lowerBetter = sort === 'loans' || sort === 'tuition';
  const bestSc = [...schools].sort((x, y) => (metric(sort, x, results[x.id]) - metric(sort, y, results[y.id])) * (lowerBetter ? 1 : -1))[0];
  const bestFor = { school: bestSc, label: { loans: 'Lowest loans', tuition: 'Lowest tuition', income: 'Most income', networth: 'Best year 10' }[sort] };
  const openRow = (id: string) => {
    setOpenId(id.startsWith('ou') ? 'OU' : id);
    setTimeout(() => document.querySelector(`[data-testid="row-${id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60);
  };

  return (
    <div className="space-y-4 pt-1">
      <div className="flex gap-2 overflow-x-auto no-bar -mx-5 px-5" role="radiogroup" aria-label="Program track">
        {TRACKS.map((t) => (
          <button key={t.value} role="radio" aria-checked={track === t.value} className="pill press" onClick={() => { setTrack(t.value); setOpenId(null); }} data-testid={`track-${t.value}`}>{t.label}</button>
        ))}
      </div>

      <div>
        <div className="grid grid-cols-4 gap-1 p-1 rounded-2xl hairline" style={{ background: 'rgb(var(--fg-rgb) / .03)' }} role="radiogroup" aria-label="Sort schools">
          {SORTS.map((o) => {
            const on = sort === o.id;
            return (
              <button key={o.id} role="radio" aria-checked={on} onClick={() => pick(o.id)} data-testid={`sort-${o.id}`}
                className="press rounded-xl py-2 text-[12.5px] font-semibold flex items-center justify-center gap-1"
                style={on ? { background: 'var(--primary-bg)', color: 'var(--primary-fg)' } : { color: 'var(--ink-2)' }}>
                {o.label}{on && <span>{desc ? '↓' : '↑'}</span>}
              </button>
            );
          })}
        </div>
        <p className="text-[11.5px] mt-1.5 px-1" style={{ color: 'var(--ink-3)' }}>
          {SORTS.find((o) => o.id === sort)!.long}, {desc ? 'highest first' : 'lowest first'}.{allSame && sort === 'income' ? ' Same at every school here: pay depends on your career.' : ''}
        </p>
      </div>

      <section className="glass p-5" data-testid="compare-card">
        <div className="flex items-center justify-between gap-3">
          <Segmented<'map' | 'growth'> label="Compare view" layoutId="cmp-mode" value={mode} onChange={setMode}
            options={[{ value: 'map', label: 'Map' }, { value: 'growth', label: 'Growth' }]} />
          <span className="text-[11px]" style={{ color: 'var(--ink-3)' }}>{mode === 'map' ? `${schools.length} schools` : '10 years'}</span>
        </div>
        {mode === 'map' ? (
          <>
            <h2 className="text-[17px] font-semibold tracking-tight mt-4 leading-snug" data-testid="map-headline">
              {bestFor.label}: <span className="school">{bestFor.school.name}</span> <span className="tnum" style={{ color: 'var(--accent-soft)' }}>{fmtMetric(sort, bestFor.school, results[bestFor.school.id])}</span>
            </h2>
            <div className="-mx-2 mt-2">
              <SchoolMap items={ranked.map((sc) => ({ id: sc.id, name: sc.short, value: metric(sort, sc, results[sc.id]), display: fmtMetric(sort, sc, results[sc.id]) }))}
                metric={sort} theme={theme} activeId={activeId} selectedId={selId} onSelect={setSel} />
            </div>
            <div className="flex items-center gap-2 mt-1 text-[10.5px] tnum" style={{ color: 'var(--ink-3)' }}>
              <span>{fmt(Math.min(...values))}</span>
              <span className="flex-1 h-1.5 rounded-full" style={{ background: `linear-gradient(90deg, ${legendStops(theme, sort).join(', ')})` }} />
              <span>{fmt(Math.max(...values))}</span>
            </div>
            {selSchool && (
              <button className="press w-full mt-4 rounded-2xl p-3 flex items-center gap-3 text-left hairline" style={{ background: 'rgb(var(--fg-rgb) / .03)' }} onClick={() => openRow(selSchool.id)} data-testid="map-selected">
                <LogoSlot school={selSchool} size={40} />
                <span className="flex-1 min-w-0">
                  <span className="school block text-[16px] font-semibold truncate">{selSchool.name}</span>
                  <span className="block text-[11.5px] leading-snug" style={{ color: 'var(--ink-3)' }}>{cityOf(selSchool.id)} · {milesFromHome(selSchool.id) < 25 ? 'Home' : `${milesFromHome(selSchool.id).toLocaleString('en-US')} mi away`}</span>
                </span>
                <span className="text-right">
                  <span className="display block text-[16px] font-semibold tnum" style={{ color: sort === 'networth' && metric(sort, selSchool, results[selSchool.id]) < 0 ? RED : 'var(--ink)' }}>{fmtMetric(sort, selSchool, results[selSchool.id])}</span>
                  <span className="block text-[10px]" style={{ color: 'var(--accent-soft)' }}>Details ›</span>
                </span>
              </button>
            )}
          </>
        ) : (
          <>
            <h2 className="text-[17px] font-semibold tracking-tight mt-4 leading-snug">
              {lead ? <>{lead.label} ahead by <span className="tnum" style={{ color: 'var(--accent-soft)' }}>{fmt(lead.result.netWorth10 - Math.min(...series.map((x) => x.result.netWorth10)))}</span></>
                : <>Add schools below to compare</>}
            </h2>
            <div className="mt-3"><Segmented<View> label="Chart view" layoutId="view" value={view} onChange={setView}
              options={[{ value: 'netWorth', label: 'Net worth' }, { value: 'loanBalance', label: 'Loans' }, { value: 'income', label: 'Income' }]} /></div>
            <div className="-mx-3 mt-2"><TrajectoryChart series={series} view={view} height={200} compact colors={pal.series} /></div>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {series.map((x, i) => (
                <span key={x.key} className="flex items-center gap-1.5 pl-2 pr-2.5 py-1 rounded-full text-[11.5px] font-medium hairline">
                  <i className="w-2 h-2 rounded-full" style={{ background: pal.series[i] }} />{x.label}
                  {i > 0 && <button aria-label={`Remove ${x.label}`} className="opacity-60 ml-0.5" onClick={() => unpin(x.id)}>✕</button>}
                </span>
              ))}
            </div>
          </>
        )}
      </section>

      <div>
        <div className="flex items-center justify-between mb-1">
          <div className="text-[15px] font-semibold">Ranked</div>
          {kindOf(track) === 'law' && <button className="text-[12.5px] font-medium" style={{ color: 'var(--accent-soft)' }} onClick={openLawPaths}>Which law path? ›</button>}
        </div>
        <ol className="mt-3 space-y-2" data-testid="ranked">
          {ranked.map((sc, i) => {
            const r = results[sc.id];
            const mine = sc.id === activeId;
            const pin = pinned.includes(`${sc.id}|${track}`);
            const si = seriesIdx(sc.id);
            const open = openId === sc.id || (openId === 'OU' && sc.id.startsWith('ou'));
            const v = metric(sort, sc, r);
            const neg = sort === 'networth' && v < 0;
            return (
              <li key={sc.id} className="rounded-[20px] overflow-hidden" style={{ background: mine ? 'rgb(var(--accent-rgb) / .1)' : 'rgb(var(--card-rgb) / .72)', border: `1px solid ${mine ? 'rgb(var(--accent-rgb) / .5)' : 'rgb(var(--frost-rgb) / .12)'}` }}>
                <button className="w-full text-left px-3.5 py-3 flex items-center gap-3 press" onClick={() => setOpenId(open ? null : sc.id.startsWith('ou') ? 'OU' : sc.id)} aria-expanded={open} data-testid={`row-${sc.id}`}>
                  <span className="display w-4 text-[13px] font-semibold tnum shrink-0 text-center" style={{ color: 'var(--ink-3)' }}>{i + 1}</span>
                  <LogoSlot school={sc} size={36} />
                  <span className="flex-1 min-w-0">
                    <span className="flex items-center gap-1.5 min-w-0">
                      <span className="school text-[17px] font-semibold truncate">{sc.name}</span>
                      {grades[sc.id] && <GradeChip grade={grades[sc.id].grade} small />}
                      {mine && <Tag>Yours</Tag>}
                      {!mine && pin && si >= 0 && <i className="w-2 h-2 rounded-full shrink-0" style={{ background: pal.series[si] }} title="On the graph" />}
                    </span>
                    <span className="block h-[5px] rounded-full mt-2 overflow-hidden" style={{ background: 'rgb(var(--fg-rgb) / .07)' }}>
                      <span className="block h-full rounded-full" style={{ width: `${Math.max(3, (Math.abs(v) / maxAbs) * 100)}%`, background: neg ? RED : mine ? 'var(--accent)' : 'rgb(var(--accent-rgb) / .55)', transition: 'width .5s cubic-bezier(.16,1,.3,1)' }} />
                    </span>
                  </span>
                  <span className="text-right shrink-0 w-[76px]">
                    <span className="display block tnum text-[16px] font-semibold" style={{ color: neg ? RED : 'var(--ink)' }}>{fmtMetric(sort, sc, r)}</span>
                    <span className="block text-[10px]" style={{ color: 'var(--ink-3)' }}>{SORTS.find((o) => o.id === sort)!.unit}</span>
                  </span>
                </button>
                <AnimatePresence initial={false}>
                  {open && (
                    <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} transition={{ duration: 0.35, ease: EASE }} className="overflow-hidden">
                      <div className="px-3.5 pb-4">
                        {sc.id.startsWith('ou') && (
                          <div className="mb-3"><Segmented<'res' | 'out'> label="OU tuition rate" layoutId="ou-rate" value={ouRes ? 'res' : 'out'} onChange={(x) => switchOu(x === 'res')}
                            options={[{ value: 'res', label: 'Oklahoma resident' }, { value: 'out', label: 'Out-of-state' }]} /></div>
                        )}
                        <div className="grid grid-cols-3 gap-1.5 text-[11.5px]">
                          <Fact k="Tuition / yr" v={sc.tuition ? fmt(sc.tuition) : 'Waived'} />
                          <Fact k="You’d owe" v={r.debtAtGrad < 1 ? 'None' : fmt(r.debtAtGrad)} />
                          <Fact k="Year 10" v={fmt(r.netWorth10)} />
                          <Fact k="First pay" v={fmt(r.startingPay)} />
                          <Fact k="Loan / month" v={r.annualPayment < 1 ? '—' : fmt(r.annualPayment / 12)} />
                          <Fact k="$1M at" v={r.millionAge ? `${r.millionAge}` : '—'} gold />
                        </div>
                        <p className="text-[12.5px] leading-relaxed mt-3" style={{ color: 'var(--ink-2)' }}>{sc.vibe}</p>
                        <div className="flex gap-2 mt-3">
                          {mine ? <div className="flex-1 text-center text-[13px] py-2.5" style={{ color: 'var(--ink-3)' }}>This is your plan</div> : <>
                            <button className="btn-primary press flex-1 !py-2.5 !text-[14px]" onClick={() => setActive(sc.id)} data-testid="make-mine">Make it my plan</button>
                            <button className="btn-ghost press !rounded-full !px-4 !py-2.5" onClick={() => togglePin(sc.id)} data-testid="pin">{pin ? 'Remove from graph' : 'Add to graph'}</button>
                          </>}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

/* ═══════════ Adjust ═══════════ */

/** Career tabs you can tap or swipe. The card that settles in view becomes your career. */
function CareerSwiper({ careers, value, onPick }: { careers: { id: string; label: string; salary: number; note: string }[]; value: string; onPick: (id: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const idx = Math.max(0, careers.findIndex((c) => c.id === value));
  const center = (i: number, smooth: boolean) => {
    const el = ref.current; const card = el?.children[i] as HTMLElement | undefined;
    if (!el || !card) return;
    el.scrollTo({ left: card.offsetLeft - (el.clientWidth - card.clientWidth) / 2, behavior: smooth ? 'smooth' : 'auto' });
    const tab = tabsRef.current?.children[i] as HTMLElement | undefined;
    tab?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: smooth ? 'smooth' : 'auto' });
  };
  useEffect(() => { center(idx, false); /* first paint */ }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { center(idx, true); }, [idx]); // eslint-disable-line react-hooks/exhaustive-deps
  const onScroll = () => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      const el = ref.current; if (!el) return;
      const mid = el.scrollLeft + el.clientWidth / 2;
      let best = 0, bd = Infinity;
      Array.from(el.children).forEach((c, i) => { const h = c as HTMLElement; const d = Math.abs(h.offsetLeft + h.clientWidth / 2 - mid); if (d < bd) { bd = d; best = i; } });
      if (careers[best] && careers[best].id !== value) onPick(careers[best].id);
    }, 140);
  };
  return (
    <div className="-mx-5">
      <div ref={tabsRef} className="flex gap-1.5 overflow-x-auto no-bar px-5" role="tablist" aria-label="Careers">
        {careers.map((c, i) => (
          <button key={c.id} role="tab" aria-selected={i === idx} onClick={() => onPick(c.id)} data-testid={`career-tab-${c.id}`}
            className="press shrink-0 rounded-full px-3.5 py-2 text-[12.5px] font-semibold whitespace-nowrap"
            style={i === idx ? { background: 'var(--primary-bg)', color: 'var(--primary-fg)' } : { background: 'rgb(var(--fg-rgb) / .05)', color: 'var(--ink-2)' }}>
            {CAREER_INFO[c.id]?.short ?? c.label}
          </button>
        ))}
      </div>
      <div ref={ref} onScroll={onScroll} className="relative flex gap-3 overflow-x-auto no-bar px-5 mt-3 items-start" style={{ scrollSnapType: 'x mandatory' }} data-testid="career-swiper">
        {careers.map((c, i) => (
          <div key={c.id} className="shrink-0 rounded-[22px] p-4 hairline" style={{ width: 'calc(100% - 28px)', scrollSnapAlign: 'center', background: i === idx ? 'linear-gradient(160deg, rgb(var(--accent-rgb) / .16), rgb(var(--fg-rgb) / .03) 60%)' : 'rgb(var(--fg-rgb) / .03)', borderColor: i === idx ? 'rgb(var(--accent-rgb) / .45)' : undefined, transition: 'background .3s, border-color .3s' }}>
            <CareerDetail c={c} flat />
          </div>
        ))}
      </div>
      <div className="flex justify-center gap-1.5 mt-3" aria-hidden="true">
        {careers.map((c, i) => <span key={c.id} className="h-1.5 rounded-full" style={{ width: i === idx ? 18 : 6, background: i === idx ? 'var(--accent)' : 'rgb(var(--fg-rgb) / .2)', transition: 'width .3s' }} />)}
      </div>
    </div>
  );
}

function AdjustTab({ s, set, setS, kind, active, activeId }: {
  s: Settings; set: <K extends keyof Settings>(k: K, v: Settings[K]) => void; setS: React.Dispatch<React.SetStateAction<Settings>>;
  kind: Kind; active: Result; activeId: string;
}) {
  const careers = CAREERS.filter((c) => c.kind === kind);
  const careerId = careerIdFor(kind, s) ?? careers[0]?.id;
  const presetFellow = (f: FellowshipId) => set('fellowship', s.fellowship === f ? 'none' : f);
  return (
    <div className="space-y-3 pt-1">
      <Intro title="Adjust" body="Change anything below. The numbers at the top update as you go." />
      <Card n="1" title="Your career" sub="Swipe to compare careers. The one showing is your plan.">
        <CareerSwiper careers={careers} value={careerId} onPick={(id) => setS((p) => ({ ...p, ...careerPatch(kind, id, p), salaryOverride: null }))} />
        <ScrubSlider label="Starting salary" value={s.salaryOverride ?? active.career.salary} min={40000} max={320000} step={5000}
          onChange={(v) => set('salaryOverride', v)} format={usd} hint={s.salaryOverride === null ? active.career.note : 'Custom salary. Tap a career to reset.'} />
      </Card>
      <Card n="2" title={kind === 'phd' ? 'Fellowships' : 'Scholarships'} sub="Money you don’t have to pay back">
        <ScrubSlider label="Share of tuition covered" value={s.scholarshipPct} min={0} max={100} step={5} onChange={(v) => set('scholarshipPct', v)} format={(v) => `${v}%`}
          disabled={kind === 'phd'} hint={kind === 'phd' ? 'Ph.D. tuition is already waived. Fellowships add to your stipend.' : undefined} />
        <div className="flex flex-wrap gap-1.5">
          <button className="chip press !py-2 !px-3" aria-pressed={kind !== 'phd' && s.scholarshipPct === 50} disabled={kind === 'phd'} onClick={() => set('scholarshipPct', 50)}>Half ride</button>
          <button className="chip press !py-2 !px-3" aria-pressed={kind !== 'phd' && s.scholarshipPct === 100} disabled={kind === 'phd'} onClick={() => set('scholarshipPct', 100)}>Full ride</button>
          <button className="chip press !py-2 !px-3" aria-pressed={s.fellowship === 'nsf'} disabled={kind !== 'phd'} onClick={() => presetFellow('nsf')}>NSF GRFP</button>
          <button className="chip press !py-2 !px-3" aria-pressed={s.fellowship === 'khs'} disabled={!activeId.startsWith('stanford')} onClick={() => presetFellow('khs')}>Knight-Hennessy</button>
          <button className="chip press !py-2 !px-3" aria-pressed={s.fellowship === 'soros'} onClick={() => presetFellow('soros')}>Soros</button>
          <button className="chip press !py-2 !px-3" aria-pressed={s.fellowship === 'tillman'} onClick={() => presetFellow('tillman')}>Tillman</button>
        </div>
      </Card>
      <Card n="3" title="Family" sub="A spouse adds income; children add costs">
        <Segmented<'single' | 'married'> label="Household status" layoutId="hh" value={s.married ? 'married' : 'single'} onChange={(v) => set('married', v === 'married')}
          options={[{ value: 'single', label: 'Single' }, { value: 'married', label: 'Married' }]} />
        <ScrubSlider label="Spouse income / yr" value={s.spouseIncome} min={0} max={180000} step={5000} onChange={(v) => set('spouseIncome', v)} format={usd}
          disabled={!s.married} hint={s.married ? '30% of it goes to shared school and family costs.' : 'Choose Married to use this.'} />
        <div className="flex items-center justify-between">
          <span className="label">Children</span>
          <div className="seg !p-0.5 items-center" aria-label="Number of children">
            <button aria-label="Fewer children" onClick={() => set('children', Math.max(0, s.children - 1))}>−</button>
            <span className="tnum text-[13px] font-semibold w-6 text-center">{s.children}</span>
            <button aria-label="More children" onClick={() => set('children', Math.min(4, s.children + 1))}>＋</button>
          </div>
        </div>
          <ScrubSlider label="Childcare / child / yr" value={s.childCost} min={0} max={30000} step={500} onChange={(v) => set('childCost', v)} format={usd} />
          <ScrubSlider label="Child tax credit / child / yr" value={s.childCredit} min={0} max={3000} step={100} onChange={(v) => set('childCredit', v)} format={usd} />
      </Card>
      <Card n="4" title="Work during school" sub="Every dollar earned is a dollar you don’t borrow">
        <ScrubSlider label="Side or freelance income / yr" value={s.side} min={0} max={30000} step={500} onChange={(v) => set('side', v)} format={usd}
          hint="Tutoring, design, video, research help or part-time work all count." />
        <ScrubSlider label="Federal Work-Study / yr" value={s.fws} min={0} max={5000} step={250} onChange={(v) => set('fws', v)} format={usd} />
      </Card>
    </div>
  );
}

/* ═══════════ $1M ═══════════ */

const EXP = [
  { key: 'taxes', label: 'Taxes', color: '#6B7A99' }, { key: 'school', label: 'Tuition', color: '#C9B8F5' },
  { key: 'living', label: 'Living', color: '#345AA6' }, { key: 'childcare', label: 'Childcare', color: '#FF9FB0' },
  { key: 'loanPayments', label: 'Loans', color: RED },
] as const;

function MillionTab({ r, track, series, s, setS }: { r: Result; track: Track; series: { key: string; label: string; result: Result }[]; s: Settings; setS: React.Dispatch<React.SetStateAction<Settings>> }) {
  const pal = usePal();
  const [open, setOpen] = useState<number | null>(null);
  const [all, setAll] = useState(false);
  const effects = useMemo(() => ACCELERATORS.map((a) => {
    const applies = accelApplies(a.id, r.school);
    const enabled = s.accel.includes(a.id);
    if (!applies) return { a, applies, enabled, delta: 0 };
    const on = simulate(r.school, track, { ...s, accel: enabled ? s.accel : [...s.accel, a.id] });
    const off = simulate(r.school, track, { ...s, accel: s.accel.filter((x) => x !== a.id) });
    return { a, applies, enabled, delta: (off.millionYear ?? 99) - (on.millionYear ?? 99) };
  }).filter((e) => e.applies), [r.school, track, s]);
  const toggle = (id: AccelId) => setS((p) => ({ ...p, accel: p.accel.includes(id) ? p.accel.filter((x) => x !== id) : [...p.accel, id] }));
  const rows = all ? r.rows : r.rows.slice(0, 10);
  const kind = r.school.kind;
  const [sec, setSec] = useState<'goal' | 'faster' | 'steps' | 'years'>('goal');
  return (
    <div className="space-y-3 pt-1">
      <section className="glass p-5 relative overflow-hidden" style={{ background: 'linear-gradient(160deg, rgb(var(--gold-rgb) / .12), rgb(var(--card-rgb) / .7) 45%)' }}>
        <div className="text-[11px] uppercase tracking-[.16em] gold">Your first $1 million</div>
        <h2 className="text-[38px] font-semibold tracking-[-.02em] leading-tight mt-2">
          {r.millionYear ? <>Age <span className="gold">{r.millionAge}</span></> : <>Not by {s.age + r.rows.length}</>}
        </h2>
        <p className="text-[13.5px] mt-1 leading-snug" style={{ color: 'var(--ink-2)' }}>
          {r.millionYear ? <>On {r.school.short}{TRACK_SUFFIX[kind === 'law' ? track : kind]}: {r.schoolYears} years in school, then {r.millionYear - r.schoolYears} years of working and investing what you save.</> : <>Turn on a speed-up below or raise your salary in Adjust.</>}
        </p>
        <div className="-mx-3 mt-3" style={{ height: 170 }}>
          <ResponsiveContainer>
            <AreaChart data={r.rows.map((x) => ({ age: `${x.age}`, v: x.netWorth }))} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <defs><linearGradient id="goldfill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={pal.gold} stopOpacity={0.35} /><stop offset="1" stopColor={pal.gold} stopOpacity={0} /></linearGradient></defs>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="age" axisLine={false} tickLine={false} interval="preserveStartEnd" />
              <YAxis axisLine={false} tickLine={false} width={48} tickFormatter={(v) => fmt(v as number)} />
              <ReferenceLine y={1e6} stroke={pal.gold} strokeDasharray="4 4" />
              <Area type="monotone" dataKey="v" stroke={pal.gold} strokeWidth={2.5} fill="url(#goldfill)" dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="text-[11px] mt-1" style={{ color: 'var(--ink-3)' }}>Net worth by age. The dashed line is $1M.</div>
        {series.length > 1 && (
          <div className="flex flex-wrap gap-1.5 mt-3">
            {series.map((x, i) => (
              <span key={x.key} className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-medium hairline">
                <i className="w-2 h-2 rounded-full" style={{ background: pal.series[i] }} />{x.label} <b className="tnum">{x.result.millionAge ? `age ${x.result.millionAge}` : '—'}</b>
              </span>
            ))}
          </div>
        )}
      </section>

      <div>
        <Segmented<'goal' | 'faster' | 'steps' | 'years'> label="$1M section" layoutId="million-sec" value={sec} onChange={setSec}
          options={[{ value: 'goal', label: 'Goal' }, { value: 'faster', label: 'Faster' }, { value: 'steps', label: 'Steps' }, { value: 'years', label: 'By year' }]} />
      </div>

      {sec === 'goal' && <Card title="Set your goal" sub="Pick the age you want to hit $1M">
        <WealthGauge r={r} s={s} />
        <div className="goal-mobile"><Goal r={r} s={s} setS={setS} /></div>
        <ScrubSlider label="Age when grad school starts" value={s.age} min={18} max={40} step={1} onChange={(v) => setS((p) => ({ ...p, age: v }))} format={(v) => `${v}`} />
            <ScrubSlider label="Investment return / yr" value={Math.round(s.ret * 1000) / 10} min={0} max={10} step={0.5} onChange={(v) => setS((p) => ({ ...p, ret: v / 100 }))} format={(v) => `${v}%`}
              hint="About 7% a year is the long-run stock market average, but it swings year to year." />
      </Card>}

      {sec === 'faster' && <Card title="Get there faster" sub="Tap to turn on. The badge shows years saved." right={<button className="chip press" onClick={() => setS((p) => ({ ...p, accel: [] }))}>Clear</button>}>
        <div className="space-y-2 -mt-1">
          {effects.map(({ a, enabled, delta }) => (
            <button key={a.id} onClick={() => toggle(a.id)} aria-pressed={enabled}
              className="press w-full text-left rounded-2xl px-3.5 py-3 flex items-center gap-3 hairline"
              style={{ background: enabled ? 'rgb(var(--green-rgb) / .1)' : 'rgb(var(--fg-rgb) / .03)', borderColor: enabled ? 'rgb(var(--green-rgb) / .4)' : undefined }}>
              <span className="w-10 h-6 rounded-full relative shrink-0" style={{ background: enabled ? GREEN : 'rgb(var(--fg-rgb) / .14)' }}>
                <motion.span className="absolute top-[2px] w-5 h-5 rounded-full bg-white shadow" animate={{ left: enabled ? 18 : 2 }} transition={{ type: 'spring', stiffness: 600, damping: 35 }} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13.5px] font-semibold leading-snug">{a.label}</span>
                <span className="block text-[11.5px] mt-0.5" style={{ color: 'var(--ink-3)' }}>{a.when}</span>
              </span>
              <span className="tnum text-[11px] font-bold px-2 py-0.5 rounded-full shrink-0" style={{ background: delta > 0 ? 'rgb(var(--green-rgb) / .16)' : 'rgb(var(--fg-rgb) / .06)', color: delta > 0 ? GREEN : 'var(--ink-3)' }}>
                {delta >= 50 ? 'Unlocks $1M' : delta > 0 ? `−${delta} yr${delta > 1 ? 's' : ''}` : '<1 yr'}</span>
            </button>
          ))}
        </div>
      </Card>}

      {sec === 'steps' && <Card title="Your steps" sub="Jobs and internships to aim for, in order">
        <ol className="space-y-2 -mt-1">
          {ROADMAP[kind].map((st, i) => (
            <li key={i} className="rounded-2xl p-3.5 hairline" style={{ background: 'rgb(var(--fg-rgb) / .03)' }}>
              <div className="flex items-baseline justify-between gap-2"><span className="eyebrow">{st.when}</span><span className="text-[12px] font-semibold tnum text-right" style={{ color: GREEN }}>{st.pay}</span></div>
              <div className="text-[14px] font-semibold leading-snug mt-1">{st.job}</div>
              <div className="text-[12px] mt-0.5 leading-snug" style={{ color: 'var(--ink-3)' }}>{st.why}</div>
            </li>
          ))}
        </ol>
      </Card>}

      {sec === 'years' && <Card title="Year by year" sub="Tap a year to see where the money went">
        <div className="-mt-1 mb-2" data-testid="year-chart">
          <div className="label">Money in and out each year, by age</div>
          <div className="-mx-3 mt-3" style={{ height: 200 }}>
            <ResponsiveContainer>
              <ComposedChart data={r.rows.map((x) => ({ ...x, label: `${x.age}` }))} margin={{ top: 8, right: 4, left: 0, bottom: 0 }} barGap={1}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="label" axisLine={false} tickLine={false} interval="preserveStartEnd" />
                <YAxis axisLine={false} tickLine={false} width={46} tickFormatter={(v) => fmt(v as number)} />
                <Bar dataKey="income" fill={pal.green} maxBarSize={10} radius={[3, 3, 0, 0]} />
                {EXP.map((e) => <Bar key={e.key} dataKey={e.key} stackId="x" fill={e.key === 'loanPayments' ? pal.red : e.color} maxBarSize={10} />)}
                <Line type="monotone" dataKey="income" stroke="transparent" dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] mt-2" style={{ color: 'var(--ink-2)' }}>
            <span className="flex items-center gap-1"><i className="w-2 h-2 rounded-sm" style={{ background: GREEN }} />Income</span>
            {EXP.map((e) => <span key={e.key} className="flex items-center gap-1"><i className="w-2 h-2 rounded-sm" style={{ background: e.color }} />{e.label}</span>)}
          </div>
        </div>
        <div className="-mt-2">
          {rows.map((row) => <LedgerRow key={row.year} row={row} hit={row.year === r.millionYear} open={open === row.year} toggle={() => setOpen(open === row.year ? null : row.year)} />)}
        </div>
        {r.rows.length > 10 && <button className="btn-ghost press w-full !py-3 !rounded-full" onClick={() => setAll((x) => !x)}>{all ? 'Show the first 10 years' : `Show all ${r.rows.length} years`}</button>}
      </Card>}
    </div>
  );
}

function LedgerRow({ row, hit, open, toggle }: { row: YearRow; hit: boolean; open: boolean; toggle: () => void }) {
  const line = (k: string, v: number, c?: string) => Math.abs(v) < 0.5 ? null : (
    <div className="flex justify-between py-0.5"><span style={{ color: 'var(--ink-3)' }}>{k}</span><span className="tnum" style={{ color: c ?? 'var(--ink-2)' }}>{fmtFull(v)}</span></div>
  );
  return (
    <div style={{ borderBottom: '1px solid var(--grid)', background: hit ? 'rgb(var(--gold-rgb) / .1)' : undefined }} className="-mx-2 px-2 rounded-xl">
      <button className="w-full flex items-center gap-3 py-3 text-left" onClick={toggle} aria-expanded={open}>
        <span className="tnum text-[12px] w-12 shrink-0" style={{ color: 'var(--ink-3)' }}><b className="display" style={{ color: hit ? 'var(--gold)' : 'var(--ink)' }}>Yr {row.year}</b><br />age {row.age}</span>
        <span className="flex-1 min-w-0"><span className="text-[13.5px] font-medium block truncate">{hit ? '★ $1M reached' : row.phase}</span><span className="text-[11px] block truncate" style={{ color: 'var(--ink-3)' }}>{row.incomeNote}</span></span>
        <span className="display tnum text-[14px] font-semibold" style={{ color: row.netWorth < 0 ? RED : hit ? 'var(--gold)' : 'var(--ink)' }}>{fmt(row.netWorth)}</span>
        <motion.span className="text-[14px]" style={{ color: 'var(--ink-3)' }} animate={{ rotate: open ? 90 : 0 }}>›</motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div className="text-[12.5px] pl-[60px] overflow-hidden" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: EASE }}>
            <div className="pb-3">
              {line('Money in', row.income + row.spouse, GREEN)}
              {line('Taxes', -row.taxes)}{line('Tuition', -row.school)}{line('Living', -row.living)}{line('Childcare', -row.childcare)}{line('Loan payments', -row.loanPayments)}
              {row.borrowed > 0 ? line('Borrowed', -row.borrowed, RED) : line('Saved & invested', row.saved, GREEN)}
              {line('Investment growth', row.growth, GREEN)}
              {line('Still owed', row.loanBalance)}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ═══════════ Resources: scholarships, grants and loans ═══════════ */

type ResCat = 'federal' | 'scholarship' | 'grant' | 'loan' | 'native' | 'law' | 'fellowship';
type Fit = 'law' | 'phd' | 'ms';
interface Res { name: string; org: string; cats: ResCat[]; fits: Fit[]; amount: string; when: string; who: string; url: string; note?: string; cta?: string }

/** Links go to each program's official page. Amounts and dates are as published; confirm on the site before applying. */
const RESOURCES: Res[] = [
  { name: 'FAFSA 2027–28', org: 'U.S. Department of Education', cats: ['federal', 'grant', 'loan'], fits: ['law', 'phd', 'ms'], amount: 'Unlocks federal aid', when: 'Open now · for school starting July 2027',
    who: 'Everyone. Needed for federal loans and work-study, and required by many scholarships, including Native Forward.', url: 'https://studentaid.gov/h/apply-for-aid/fafsa' },
  { cta: 'Learn more', name: 'Federal Pell Grant', org: 'U.S. Department of Education', cats: ['federal', 'grant'], fits: [], amount: 'Up to $7,395 / yr', when: 'Through the FAFSA',
    who: 'Undergraduates with financial need who have not finished a bachelor’s degree.', note: 'Undergraduate only: law school and Ph.D. programs are not eligible, so use it for any remaining OU terms.', url: 'https://studentaid.gov/understand-aid/types/grants/pell' },
  { cta: 'Learn more', name: 'Direct Unsubsidized Loan', org: 'U.S. Department of Education', cats: ['federal', 'loan'], fits: ['law', 'phd', 'ms'], amount: '$20,500 / yr for new grad borrowers', when: 'Through the FAFSA',
    who: 'Graduate and professional students. Grad PLUS loans ended for new borrowers on July 1, 2026, so this is the main federal loan.', url: 'https://studentaid.gov/understand-aid/types/loans/subsidized-unsubsidized' },
  { cta: 'Learn more', name: 'Public Service Loan Forgiveness', org: 'U.S. Department of Education', cats: ['federal', 'loan'], fits: ['law', 'phd', 'ms'], amount: 'Forgives remaining federal loans', when: 'After 120 qualifying payments',
    who: 'Borrowers working full time for government or a qualifying nonprofit.', url: 'https://studentaid.gov/manage-loans/forgiveness-cancellation/public-service' },
  { cta: 'Search', name: 'CareerOneStop Scholarship Finder', org: 'U.S. Department of Labor', cats: ['federal', 'scholarship', 'grant'], fits: ['law', 'phd', 'ms'], amount: '9,500+ awards', when: 'Sorted by closest deadline',
    who: 'Anyone. A free government search with no ads, filterable by level, field and state.', url: 'https://www.careeronestop.org/toolkit/training/find-scholarships.aspx' },

  { name: 'OU Law Scholarships', org: 'University of Oklahoma College of Law', cats: ['scholarship', 'law'], fits: ['law'], amount: 'Merit awards incl. Comfort Scholarship', when: 'Apply to OU Law by March 15',
    who: 'Incoming OU Law students. Complete applications by March 15 are considered automatically, with no separate form.', url: 'https://www.law.ou.edu/jd/admissions/financial-aid-scholarships' },
  { cta: 'Start test', name: 'LSAT Diagnostic Mini-Test', org: 'Bear College practice', cats: ['law'], fits: ['law'], amount: 'Free · 3 mock sets · 30 questions', when: '22 min timed or untimed',
    who: 'Anyone preparing for the LSAT. Each mock has six Logical Reasoning and four Reading Comprehension questions, with highlighting, answer elimination, flagging, an estimated score and a full explanation of every answer choice. Your attempts are saved so you can review your mistakes.', url: '/lsat', note: 'A strong LSAT score is the biggest lever on scholarships. Ten questions give a rough read, not a real score.' },
  { cta: 'Search', name: 'AccessLex Scholarship Databank', org: 'AccessLex Institute', cats: ['scholarship', 'law'], fits: ['law'], amount: '800+ law scholarships', when: 'Deadlines vary',
    who: 'Incoming and current law students. Vetted scholarships and writing competitions in one place.', url: 'https://www.accesslex.org/databank' },
  { name: 'CLEO Pre-Law Summer Institute', org: 'Council on Legal Education Opportunity', cats: ['scholarship', 'law'], fits: ['law'], amount: 'Six-week 1L prep program', when: 'Summer before law school',
    who: 'Students from underrepresented, low-income or disadvantaged backgrounds heading to law school.', url: 'https://cleoinc.org' },
  { name: 'MCCA Lloyd M. Johnson Jr. Scholarship', org: 'Minority Corporate Counsel Association', cats: ['scholarship', 'law'], fits: ['law'], amount: '$10,000, renewable', when: 'For entering 1Ls',
    who: 'Entering law students from disadvantaged backgrounds.', url: 'https://www.mcca.com/pipeline/scholarship-program/' },

  { name: 'Native Forward Scholars Fund', org: 'Formerly American Indian Graduate Center', cats: ['native', 'scholarship', 'fellowship'], fits: ['law', 'phd', 'ms'], amount: '30+ scholarships · $100–$30,000', when: 'One application · usually due June 1',
    who: 'Native American and Alaska Native students, including law, Ph.D., MBA and master’s. FAFSA required.', url: 'https://www.nativeforward.org' },
  { name: 'Cobell Graduate & Professional Scholarship', org: 'Indigenous Education, Inc.', cats: ['native', 'scholarship'], fits: ['law', 'phd', 'ms'], amount: 'Up to about $12,000', when: 'Dec 15 – Mar 31 each year',
    who: 'Enrolled members of U.S. federally recognized tribes pursuing master’s, doctoral or professional degrees, including law.', url: 'https://www.cobellscholar.org/scholarships/graduate' },
  { name: 'Pre-Law Summer Institute for American Indians & Alaska Natives', org: 'American Indian Law Center', cats: ['native', 'law'], fits: ['law'], amount: 'Intensive 1L prep', when: 'Applications due in March',
    who: 'American Indian and Alaska Native students starting law school that fall.', url: 'https://www.ailc-inc.org/plsi/' },
  { cta: 'Learn more', name: 'Native Bar Prep Initiative', org: 'American Indian Law Center', cats: ['native', 'law', 'grant'], fits: ['law'], amount: '85% of bar review, up to $3,000', when: 'Before your bar exam',
    who: 'American Indian and Alaska Native law students and graduates preparing for the bar.', url: 'https://www.ailc-inc.org/native-bar-prep-initiative/' },
  { name: 'Cherokee Nation Graduate Scholarship', org: 'Cherokee Nation College Resource Center', cats: ['native', 'scholarship'], fits: ['law', 'phd', 'ms'], amount: 'Varies', when: 'See site for dates',
    who: 'Registered Cherokee citizens seeking a first master’s or doctorate who live in the reservation or contiguous area.', url: 'https://www.cherokee.org/all-services/education-services/college-resources/higher-education' },
  { name: 'Chickasaw Nation Higher Education', org: 'The Chickasaw Nation', cats: ['native', 'grant', 'scholarship'], fits: ['law', 'phd', 'ms'], amount: 'Grants, scholarships & incentives', when: 'Each semester',
    who: 'Chickasaw citizens in undergraduate, master’s or doctoral programs.', url: 'https://www.chickasaw.net/Services/Higher-Education-Grants-Scholarships-Incentives' },
  { name: 'Choctaw Nation Higher Education', org: 'Choctaw Nation of Oklahoma', cats: ['native', 'scholarship'], fits: ['law', 'phd', 'ms'], amount: 'Varies', when: 'See site for dates',
    who: 'Choctaw Nation tribal members pursuing a degree at an accredited school.', url: 'https://www.choctawnation.com/services/higher-education/' },
  { cta: 'Browse', name: 'Oklahoma Tribal Scholarship Directory', org: 'OSU Center for Sovereign Nations', cats: ['native', 'scholarship'], fits: ['law', 'phd', 'ms'], amount: 'Links for 30+ tribes', when: 'Tribes set their own dates',
    who: 'Citizens of any Oklahoma tribe: higher-education programs from Absentee-Shawnee to Wyandotte.', url: 'https://sovnationcenter.okstate.edu/csn-2020/tribal-scholarships.html' },

  { name: 'NSF Graduate Research Fellowship', org: 'National Science Foundation', cats: ['fellowship', 'scholarship'], fits: ['phd'], amount: '$37,000 / yr × 3 yrs', when: 'Every October',
    who: 'U.S. citizens and permanent residents in research degrees.', url: 'https://www.nsfgrfp.org' },
  { name: 'Knight-Hennessy Scholars', org: 'Stanford University', cats: ['fellowship', 'scholarship'], fits: ['law', 'phd', 'ms'], amount: 'Full tuition + living stipend', when: 'Every October',
    who: 'Applicants to any Stanford graduate program, including the J.D. and Ph.D.', url: 'https://knight-hennessy.stanford.edu' },
  { name: 'Paul & Daisy Soros Fellowships', org: 'Paul & Daisy Soros Fellowships for New Americans', cats: ['fellowship', 'scholarship'], fits: ['law', 'phd', 'ms'], amount: 'Up to $90,000 over 2 yrs', when: 'Late October',
    who: 'Immigrants and children of immigrants in any graduate field.', url: 'https://www.pdsoros.org' },
  { name: 'Tillman Scholars', org: 'Pat Tillman Foundation', cats: ['scholarship'], fits: ['law', 'phd', 'ms'], amount: 'About $10,000 / yr', when: 'Opens Dec 1 · due Feb 1',
    who: 'Service members, veterans and military spouses.', url: 'https://pattillmanfoundation.org' },
];

const RES_FILTERS: { id: 'all' | 'mine' | ResCat; label: string }[] = [
  { id: 'mine', label: 'For my path' }, { id: 'all', label: 'All' }, { id: 'federal', label: 'Federal' }, { id: 'scholarship', label: 'Scholarships' },
  { id: 'grant', label: 'Grants' }, { id: 'loan', label: 'Loans' }, { id: 'native', label: 'Native American' }, { id: 'law', label: 'Law' }, { id: 'fellowship', label: 'Fellowships' },
];

function ResourcesTab({ track, done, setDone }: { track: Track; done: number[]; setDone: React.Dispatch<React.SetStateAction<number[]>> }) {
  const [f, setF] = useState<'all' | 'mine' | ResCat>('mine');
  const [q, setQ] = useState('');
  const kind = kindOf(track);
  const list = RESOURCES.filter((r) => (f === 'all' ? true : f === 'mine' ? r.fits.includes(kind === 'law' || kind === 'phd' ? kind : 'ms') || r.cats.includes('federal') : r.cats.includes(f)))
    .filter((r) => !q.trim() || `${r.name} ${r.org} ${r.who}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div className="space-y-4 pt-1">
      <Intro title="Resources" body="Money for school you can apply for today. Tap a card to open the official site." />

      <section className="glass p-4" data-testid="start-here">
        <div className="flex items-baseline justify-between">
          <div className="text-[15px] font-semibold"><span className="tnum">{done.length}/3</span> Start here</div>
          <div className="text-[11px]" style={{ color: 'var(--ink-3)' }}>{done.length === 3 ? 'All set' : 'Mark each step done'}</div>
        </div>
        <div className="flex gap-1.5 mt-2.5">{[0, 1, 2].map((i) => <span key={i} className="h-1.5 flex-1 rounded-full" style={{ background: done.includes(i) ? '#FF8A3D' : 'rgb(var(--fg-rgb) / .08)', transition: 'background .3s' }} />)}</div>
        <ul className="mt-3 space-y-2">
          {[['File the FAFSA', 'Unlocks federal loans and many scholarships'], ['Apply early', 'OU Law: merit aid for everyone in by March 15'], ['Stack outside awards', 'Every dollar won is a dollar you don’t borrow']].map(([t, b], i) => {
            const on = done.includes(i);
            return (
              <li key={t} className="flex items-center gap-3 rounded-2xl px-3 py-2.5" style={{ background: 'rgb(var(--fg-rgb) / .03)' }}>
                <span className="display w-6 h-6 rounded-full grid place-items-center text-[11px] font-bold shrink-0" style={on ? { background: '#FF8A3D', color: '#1A0E05' } : { background: 'var(--accent-dim)', color: 'var(--accent-soft)' }}>{on ? '✓' : i + 1}</span>
                <span className="flex-1 min-w-0"><span className="block text-[13.5px] font-semibold" style={{ textDecoration: on ? 'line-through' : 'none', opacity: on ? 0.6 : 1 }}>{t}</span><span className="block text-[11.5px] leading-snug" style={{ color: 'var(--ink-3)' }}>{b}</span></span>
                <button className="press shrink-0 rounded-full px-3 py-1.5 text-[11.5px] font-semibold" data-testid={`step-${i}`}
                  style={on ? { color: 'var(--ink-3)' } : { background: '#FF8A3D', color: '#1A0E05' }}
                  onClick={() => setDone((d) => (d.includes(i) ? d.filter((x) => x !== i) : [...d, i]))}>{on ? 'Undo' : 'Mark done'}</button>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="relative">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search scholarships, grants, loans" aria-label="Search resources" data-testid="res-search"
          className="w-full rounded-2xl pl-10 pr-4 py-3 text-[14.5px] outline-none hairline" style={{ background: 'rgb(var(--fg-rgb) / .04)', color: 'var(--ink)' }} />
        <svg className="absolute left-3.5 top-1/2 -translate-y-1/2" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" style={{ color: 'var(--ink-3)' }}><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4-4" /></svg>
      </div>

      <div className="flex gap-2 overflow-x-auto no-bar -mx-5 px-5" role="radiogroup" aria-label="Filter resources">
        {RES_FILTERS.map((o) => (
          <button key={o.id} role="radio" aria-checked={f === o.id} className="pill press" onClick={() => setF(o.id)} data-testid={`res-${o.id}`}>{o.label}</button>
        ))}
      </div>
      <div className="text-[12px]" style={{ color: 'var(--ink-3)' }}>{list.length} {list.length === 1 ? 'resource' : 'resources'}{f === 'mine' ? ` for ${TRACKS.find((t) => t.value === track)?.long}` : ''}</div>

      <div className="space-y-2.5" data-testid="res-list">
        {list.map((r) => (
          <a key={r.name} href={r.url} target="_blank" rel="noopener noreferrer" className="glass press block !rounded-[22px] p-4" data-testid="res-card">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[15.5px] font-semibold leading-snug">{r.name}</div>
                <div className="text-[12px] mt-0.5" style={{ color: 'var(--ink-3)' }}>{r.org}</div>
              </div>
              <span className="shrink-0 text-[12px] font-semibold px-3 py-1.5 rounded-full flex items-center gap-1" style={{ background: 'var(--primary-bg)', color: 'var(--primary-fg)' }}>
                {r.cta ?? 'Apply'}
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M7 17 17 7M9 7h8v8" /></svg>
              </span>
            </div>
            <p className="mt-2.5 text-[12.5px] leading-snug tnum">
              <span className="font-semibold" style={{ color: 'var(--accent-soft)' }}>{r.amount}</span>
              <span style={{ color: 'var(--ink-3)' }}> · </span>
              <span style={{ color: 'var(--ink-2)' }}>{r.when}</span>
            </p>
            <p className="text-[12.5px] leading-snug mt-1.5 clamp-2" style={{ color: 'var(--ink-3)' }}>{r.who}</p>
            {r.note && <p className="text-[12px] leading-snug mt-2 rounded-xl px-3 py-2" style={{ background: 'var(--gold-dim)', color: 'var(--ink)' }}><b className="gold">Heads up: </b>{r.note}</p>}
          </a>
        ))}
        {list.length === 0 && <p className="text-[13px] text-center py-8" style={{ color: 'var(--ink-3)' }}>Nothing matches that search. Try another word or the All filter.</p>}
      </div>
      <p className="text-[11.5px] leading-relaxed" style={{ color: 'var(--ink-3)' }}>Links open each program’s official site. Amounts and dates change every year, so confirm them there before you apply. Bear College isn’t affiliated with these programs.</p>
    </div>
  );
}

/** Half-circle gauge of net worth at your goal age, on the way to $1M. */
const STAGES = [{ at: 0, label: 'In debt' }, { at: 0, label: 'Building' }, { at: 100e3, label: 'Six figures' }, { at: 500e3, label: 'Halfway' }, { at: 1e6, label: 'Millionaire' }];
function WealthGauge({ r, s }: { r: Result; s: Settings }) {
  const pal = usePal();
  const idx = s.targetAge - s.age;
  const sim = idx < r.rows.length ? r : simulate(r.school, r.track, s, idx + 1);
  const nw = idx >= 0 && sim.rows[idx] ? sim.rows[idx].netWorth : 0;
  const pct = Math.max(0, Math.min(1, nw / 1e6));
  const stage = nw < 0 ? 0 : nw >= 1e6 ? 4 : nw >= 500e3 ? 3 : nw >= 100e3 ? 2 : 1;
  const W = 220, R = 88, cx = W / 2, cy = 100;
  const pt = (t: number, rr = R) => [cx - rr * Math.cos(Math.PI * t), cy - rr * Math.sin(Math.PI * t)];
  const [ex, ey] = pt(pct);
  const arcD = (t: number) => `M${cx - R},${cy} A${R},${R} 0 0 1 ${pt(t)[0].toFixed(1)},${pt(t)[1].toFixed(1)}`;
  return (
    <div className="flex items-center gap-3 mb-5" data-testid="gauge">
      <div className="relative shrink-0" style={{ width: 170 }}>
        <svg viewBox={`0 0 ${W} 116`} width="170" aria-hidden="true">
          <defs><linearGradient id="gaugeG" x1="0" x2="1"><stop offset="0" stopColor={pal.accent} /><stop offset=".6" stopColor="#7FE0C8" /><stop offset="1" stopColor={pal.gold} /></linearGradient></defs>
          <path d={arcD(1)} fill="none" stroke="rgb(var(--fg-rgb) / .08)" strokeWidth="16" strokeLinecap="round" />
          {pct > 0.005 && <path d={arcD(pct)} fill="none" stroke="url(#gaugeG)" strokeWidth="16" strokeLinecap="round" />}
          {[0.1, 0.5].map((t) => { const [a, b] = pt(t, R - 14); const [c, d] = pt(t, R + 14); return <line key={t} x1={a} y1={b} x2={c} y2={d} stroke="rgb(var(--fg-rgb) / .25)" strokeWidth="1.5" />; })}
          <circle cx={ex} cy={ey} r="9" fill="var(--bg)" stroke={pct > 0.005 ? pal.gold : 'rgb(var(--fg-rgb) / .3)'} strokeWidth="4" />
        </svg>
        <div className="absolute inset-x-0 bottom-0 text-center">
          <div className="display text-[22px] font-semibold tnum leading-none">{Math.round(pct * 100)}%</div>
          <div className="text-[10px] mt-0.5" style={{ color: 'var(--ink-3)' }}>of $1M by {s.targetAge}</div>
        </div>
      </div>
      <ul className="flex-1 space-y-1 text-[11.5px]">
        {STAGES.slice().reverse().map((st, i) => {
          const on = 4 - i === stage;
          return <li key={st.label} className="flex items-center gap-1.5" style={{ color: on ? 'var(--ink)' : 'var(--ink-3)', fontWeight: on ? 700 : 500 }}>
            <i className="w-1.5 h-1.5 rounded-full" style={{ background: on ? pal.gold : 'rgb(var(--fg-rgb) / .2)' }} />{st.label}</li>;
        })}
      </ul>
    </div>
  );
}

/* ═══════════ Shell ═══════════ */

function SummaryBar({ r, name, onTap }: { r: Result; name: string; onTap: () => void }) {
  const pal = usePal();
  const prev = useRef(r.netWorth10);
  const [delta, setDelta] = useState(0);
  useEffect(() => {
    const d = r.netWorth10 - prev.current;
    prev.current = r.netWorth10;
    if (Math.abs(d) < 500) return;
    setDelta(d);
    const t = setTimeout(() => setDelta(0), 2400);
    return () => clearTimeout(t);
  }, [r.netWorth10]);
  return (
    <button className="glass enter w-full mt-3 !rounded-[20px] px-3 py-2.5 flex items-center gap-3 text-left press" onClick={onTap} data-testid="summary">
      <LogoSlot school={r.school} size={32} />
      <div className="min-w-0 flex-1">
        <div className="school text-[15px] font-semibold truncate">{name}</div>
        <div className="text-[11px] tnum truncate" style={{ color: 'var(--ink-3)' }}>Owe {fmt(r.debtAtGrad)} · <span className="gold">$1M {r.millionAge ? `at ${r.millionAge}` : '—'}</span></div>
      </div>
      <Spark values={r.years.map((y) => y.netWorth)} color={r.netWorth10 < 0 ? pal.red : pal.line} />
      <div className="text-right w-[70px]">
        {delta !== 0
          ? <div className="text-[10px] font-bold tnum enter" style={{ color: delta > 0 ? GREEN : RED }}>{delta > 0 ? '▲' : '▼'} {fmt(Math.abs(delta))}</div>
          : <div className="text-[9.5px] uppercase tracking-[.14em]" style={{ color: 'var(--ink-3)' }}>Year 10</div>}
        <div className="display text-[16px] font-semibold tnum" style={{ color: r.netWorth10 < 0 ? RED : 'var(--ink)' }}><Counter value={r.netWorth10} /></div>
      </div>
    </button>
  );
}

/** A tiny line of net worth over ten years; the dashed line is zero. */
function Spark({ values, color, w = 58, h = 26 }: { values: number[]; color: string; w?: number; h?: number }) {
  const lo = Math.min(0, ...values), hi = Math.max(0, ...values), span = hi - lo || 1;
  const y = (v: number) => h - 3 - ((v - lo) / span) * (h - 6);
  const pts = values.map((v, i) => `${((i / (values.length - 1)) * (w - 4) + 2).toFixed(1)},${y(v).toFixed(1)}`);
  const last = pts[pts.length - 1].split(',');
  return (
    <svg width={w} height={h} className="shrink-0" aria-hidden="true">
      <line x1="0" x2={w} y1={y(0)} y2={y(0)} stroke="currentColor" strokeOpacity=".18" strokeDasharray="2 3" />
      <polyline points={pts.join(' ')} fill="none" stroke={color} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={last[0]} cy={last[1]} r="2.4" fill={color} />
    </svg>
  );
}

const TAB_ICONS: Record<Tab, JSX.Element> = {
  plan: <path d="M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1Z" />,
  compare: <path d="M4 19h16M5 15l4-4 3 3 6-7" />,
  adjust: <path d="M5 7h14M5 12h14M5 17h14M9 5v4M15 10v4M11 15v4" />,
  million: <path d="M12 3v18M16.5 7.5c0-1.7-2-3-4.5-3s-4.5 1.3-4.5 3S9.5 10.5 12 11s4.5 1.3 4.5 3-2 3-4.5 3-4.5-1.3-4.5-3" />,
  resources: <path d="M6 4h9l3 3v13H6Zm3 7h6M9 15h6M9 7h3" />,
};
const TABS: { id: Tab; label: string }[] = [{ id: 'plan', label: 'Plan' }, { id: 'compare', label: 'Compare' }, { id: 'adjust', label: 'Adjust' }, { id: 'million', label: '$1M' }, { id: 'resources', label: 'Resources' }];

function TabBar({ tab, go, badge }: { tab: Tab; go: (t: Tab) => void; badge: Tab | null }) {
  return (
    <nav className="fixed inset-x-0 z-40 px-4 tabbar-pos" aria-label="Sections">
      <div className="mx-auto flex rounded-[26px] p-1.5 gap-1" style={{ maxWidth: 460, background: 'var(--bar-bg)', backdropFilter: 'blur(24px) saturate(160%)', WebkitBackdropFilter: 'blur(24px) saturate(160%)', border: '1px solid var(--bar-line)', boxShadow: 'var(--bar-shadow)' }}>
        {TABS.map((t) => {
          const on = tab === t.id;
          return (
            <button key={t.id} className="flex-1 relative flex flex-col items-center gap-0.5 py-2 rounded-[18px]" onClick={() => go(t.id)} aria-current={on ? 'page' : undefined} data-testid={`tab-${t.id}`}
              style={{ color: on ? 'var(--ink)' : 'rgb(var(--fg-rgb) / .45)' }}>
              {on && <motion.span layoutId="tabpill" className="absolute inset-0 rounded-[18px]" style={{ background: 'rgb(var(--fg-rgb) / .07)', boxShadow: 'inset 0 0 0 1px rgb(var(--fg-rgb) / .14)' }} transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
              <span className="relative">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={on ? 2 : 1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{TAB_ICONS[t.id]}</svg>
                {badge === t.id && <i className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full" style={{ background: '#FF8A3D', boxShadow: '0 0 0 2px var(--bar-solid)' }} aria-hidden="true" />}
              </span>
              <span className="relative text-[10px] font-semibold tracking-wide">{t.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

const MENU_ICONS = {
  law: <path d="M12 3v18M5 21h14M4 8h16M7 8l-3 6a3 3 0 0 0 6 0Zm10 0-3 6a3 3 0 0 0 6 0Z" />,
  sun: <><circle cx="12" cy="12" r="4.2" /><path d="M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M5.5 18.5l1.4-1.4M17.1 6.9l1.4-1.4" /></>,
  moon: <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z" />,
  book: <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5Zm0 0v16" />,
};

/** The menu: slides in from the right over a blurred page, with your plan at a glance and quick actions. */
function MenuDrawer({ open, close, r, name, userName, setUserName, appearance, setAppearance, theme, go, openSheet, isLaw, replay, reset, email, isPro, openPro, exportPdf }: {
  email: string | null; isPro: boolean; openPro: () => void; exportPdf: () => void;
  open: boolean; close: () => void; r: Result; name: string; userName: string; setUserName: (v: string) => void;
  appearance: 'system' | Theme; setAppearance: (a: 'system' | Theme) => void; theme: Theme; go: (t: Tab) => void;
  openSheet: (s: Exclude<Sheet, null | 'menu'>) => void; isLaw: boolean; replay: () => void; reset: () => void;
}) {
  const pal = usePal();
  useEffect(() => {
    if (!open) return undefined;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [open, close]);
  const ic = (d: React.ReactNode) => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>;
  const actions: { label: string; sub: string; icon: React.ReactNode; run: () => void; tint: string }[] = [
    { label: 'Compare', sub: 'Map & rank', icon: ic(TAB_ICONS.compare), run: () => go('compare'), tint: 'var(--accent)' },
    { label: 'Adjust', sub: 'Career & family', icon: ic(TAB_ICONS.adjust), run: () => go('adjust'), tint: '#7FE0C8' },
    { label: '$1M plan', sub: r.millionAge ? `Age ${r.millionAge}` : 'Set a goal', icon: ic(TAB_ICONS.million), run: () => go('million'), tint: 'var(--gold)' },
    { label: 'Find money', sub: 'Aid & loans', icon: ic(TAB_ICONS.resources), run: () => go('resources'), tint: '#FF8A3D' },
    isLaw
      ? { label: 'Law paths', sub: 'Which is best', icon: ic(MENU_ICONS.law), run: () => openSheet('lawpaths'), tint: '#C9B8F5' }
      : { label: 'How it works', sub: 'The math', icon: ic(MENU_ICONS.book), run: () => openSheet('method'), tint: '#C9B8F5' },
    { label: theme === 'dark' ? 'Light mode' : 'Dark mode', sub: 'Appearance', icon: ic(theme === 'dark' ? MENU_ICONS.sun : MENU_ICONS.moon), run: () => setAppearance(theme === 'dark' ? 'light' : 'dark'), tint: 'var(--ink-2)' },
  ];
  const guides: { id: Exclude<Sheet, null | 'menu'>; title: string; sub: string }[] = [
    { id: 'lawpaths', title: 'Which law path is best?', sub: 'Every law path compared' },
    { id: 'loans', title: 'Loans & work-study', sub: '2026-27 federal limits and rates' },
    { id: 'scholarships', title: 'Scholarships & fellowships', sub: 'Amounts, who qualifies, deadlines' },
    { id: 'method', title: 'How the numbers work', sub: 'Every assumption, in plain words' },
  ];
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="fixed inset-0 z-50 fill-bottom" style={{ background: 'var(--scrim)', backdropFilter: 'blur(14px) saturate(120%)', WebkitBackdropFilter: 'blur(14px) saturate(120%)' }}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close} data-testid="drawer-scrim" />
          <motion.aside role="dialog" aria-modal="true" aria-label="Menu" data-testid="drawer"
            className="fixed z-50 right-0 top-0 bottom-0 fill-bottom flex flex-col rounded-l-[30px] overflow-hidden"
            style={{ width: 'min(86vw, 370px)', background: 'var(--sheet-bg)', borderLeft: '1px solid rgb(var(--frost-rgb) / .14)', boxShadow: '-30px 0 60px -20px rgba(0,0,0,.7)' }}
            initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', stiffness: 380, damping: 40 }}
            drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={{ left: 0, right: 0.5 }} onDragEnd={(_, i) => { if (i.offset.x > 90) close(); }}>
            <div className="flex items-center justify-between px-5 pb-3 top-clear">
              <div className="flex items-center gap-2.5"><BearMark width={20} /><span className="display text-[16px] font-semibold tracking-[.28em] whitespace-nowrap">BEAR COLLEGE</span></div>
              <button className="icon-btn press" onClick={close} aria-label="Close menu" data-testid="drawer-close">✕</button>
            </div>
            <div className="flex-1 overflow-y-auto no-bar px-5 pb-8 space-y-4" onPointerDownCapture={(e) => e.stopPropagation()}>
              <section className="greet rounded-[24px] p-4" data-testid="drawer-profile">
                <div className="flex items-center gap-3">
                  <span className="w-12 h-12 rounded-full grid place-items-center shrink-0 coach-avatar display text-[19px] font-semibold">{userName ? userName.trim().charAt(0).toUpperCase() : <BearMark width={18} />}</span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[17px] font-semibold truncate">{userName || 'Your plan'}</div>
                    <div className="text-[12px] truncate" style={{ color: 'var(--ink-3)' }}>{name} · {CAREER_INFO[r.career.id]?.short ?? r.career.label}</div>
                  </div>
                  <Spark values={r.years.map((y) => y.netWorth)} color={r.netWorth10 < 0 ? pal.red : pal.line} />
                </div>
                <div className="grid grid-cols-3 gap-2 mt-4">
                  {[['You’d owe', r.debtAtGrad < 1 ? '$0' : fmt(r.debtAtGrad), ''], ['Year 10', fmt(r.netWorth10), r.netWorth10 < 0 ? RED : ''], ['$1M at', r.millionAge ? `${r.millionAge}` : '—', 'var(--gold)']].map(([k, v, c]) => (
                    <div key={k} className="rounded-2xl px-2.5 py-2" style={{ background: 'rgb(var(--fg-rgb) / .06)' }}>
                      <div className="text-[10px]" style={{ color: 'var(--ink-3)' }}>{k}</div>
                      <div className="display text-[15px] font-semibold tnum" style={{ color: c || 'var(--ink)' }}>{v}</div>
                    </div>
                  ))}
                </div>
              </section>

              <button className="press w-full rounded-[20px] hairline px-4 py-3.5 flex items-center gap-3 text-left" style={{ background: email ? 'rgb(var(--fg-rgb) / .035)' : 'rgb(var(--accent-rgb) / .14)' }}
                onClick={() => openSheet('account')} data-testid="open-account">
                <span className="w-9 h-9 rounded-xl grid place-items-center shrink-0" style={{ background: 'rgb(var(--fg-rgb) / .06)', color: 'var(--accent)' }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-semibold">{email ? 'Your profile' : 'Sign up or log in'}</span>
                  <span className="block text-[12px] truncate" style={{ color: 'var(--ink-3)' }}>{email ?? 'Save your plan and background to any device'}</span>
                </span>
                <span style={{ color: 'var(--ink-3)' }}>›</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button className="press rounded-[20px] px-3.5 py-3 text-left hairline" style={{ background: isPro ? 'rgb(var(--fg-rgb) / .035)' : 'var(--gold-dim)' }} onClick={openPro} data-testid="open-pro">
                  <span className="block text-[14px] font-semibold" style={{ color: 'var(--gold)' }}>{isPro ? '★ Pro' : '★ Get Pro'}</span>
                  <span className="block text-[11px] mt-0.5" style={{ color: 'var(--ink-3)' }}>{isPro ? 'Manage plan' : 'From $4.17/mo'}</span>
                </button>
                <button className="press rounded-[20px] px-3.5 py-3 text-left hairline" style={{ background: 'rgb(var(--fg-rgb) / .035)' }} onClick={exportPdf} data-testid="export-pdf">
                  <span className="block text-[14px] font-semibold">Export PDF{isPro ? '' : ' 🔒'}</span>
                  <span className="block text-[11px] mt-0.5" style={{ color: 'var(--ink-3)' }}>Your plan, year by year</span>
                </button>
              </div>

              <section>
                <div className="text-[12px] font-semibold uppercase tracking-[.12em] mb-2" style={{ color: 'var(--ink-3)' }}>Quick actions</div>
                <div className="grid grid-cols-3 gap-2" data-testid="quick-actions">
                  {actions.map((a) => (
                    <button key={a.label} className="press rounded-[18px] hairline p-3 text-left flex flex-col gap-2" style={{ background: 'rgb(var(--fg-rgb) / .035)' }} onClick={a.run}>
                      <span className="w-9 h-9 rounded-xl grid place-items-center" style={{ background: 'rgb(var(--fg-rgb) / .06)', color: a.tint }}>{a.icon}</span>
                      <span><span className="block text-[12.5px] font-semibold leading-tight">{a.label}</span><span className="block text-[10px] mt-0.5 truncate" style={{ color: 'var(--ink-3)' }}>{a.sub}</span></span>
                    </button>
                  ))}
                </div>
              </section>

              <section>
                <div className="text-[12px] font-semibold uppercase tracking-[.12em] mb-2" style={{ color: 'var(--ink-3)' }}>Guides</div>
                <div className="rounded-[20px] overflow-hidden hairline">
                  {guides.map((g, i) => (
                    <button key={g.id} className="press w-full flex items-center gap-3 px-4 py-3 text-left" style={{ borderTop: i ? '1px solid var(--grid)' : undefined, background: 'rgb(var(--fg-rgb) / .02)' }} onClick={() => openSheet(g.id)} data-testid={`more-${g.id}`}>
                      <span className="flex-1 min-w-0"><span className="block text-[14px] font-medium">{g.title}</span><span className="block text-[11.5px] mt-0.5" style={{ color: 'var(--ink-3)' }}>{g.sub}</span></span>
                      <span style={{ color: 'var(--ink-3)' }}>›</span>
                    </button>
                  ))}
                </div>
              </section>

              <section className="space-y-3">
                <NameField value={userName} onChange={setUserName} className="w-full" />
                <div className="rounded-[20px] px-4 py-3 hairline flex items-center justify-between gap-3" style={{ background: 'rgb(var(--fg-rgb) / .02)' }}>
                  <span className="text-[14px] font-medium">Appearance</span>
                  <Segmented<'system' | Theme> label="Appearance" layoutId="appearance-d" value={appearance} onChange={setAppearance}
                    options={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }, { value: 'system', label: 'Auto' }]} />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button className="btn-ghost press !py-3 !rounded-full" onClick={replay}>Start over</button>
                  <button className="btn-ghost press !py-3 !rounded-full" onClick={reset}>Reset numbers</button>
                </div>
              </section>
              <p className="text-[11px] leading-relaxed" style={{ color: 'var(--ink-3)' }}>
                Bear College saves your answers on this device. It’s a planning model, not financial advice. 2026-27 figures come from school sites, NALP, Levels.fyi, DFAS, the IRS and federal aid notices, checked December 2026; each school shows its source, and anything marked Estimate isn’t posted yet. Public-service loans follow the Repayment Assistance Plan (1–10% of income) and PSLF after 10 years. Bear College is open source under the AGPL-3.0 license: github.com/IDO3D/bear-college. Add Bear College to your home screen from your browser’s share menu to use it like an app.
              </p>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

function NameField({ value, onChange, className = '' }: { value: string; onChange: (v: string) => void; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="block text-[12px] font-semibold mb-1.5" style={{ color: 'var(--ink-3)' }}>What should we call you? <span className="font-normal">(optional)</span></span>
      <input value={value} onChange={(e) => onChange(e.target.value.slice(0, 24))} placeholder="Your first name" autoComplete="given-name" data-testid="name-input"
        className="w-full rounded-2xl px-4 py-3 text-[15px] outline-none hairline" style={{ background: 'rgb(var(--fg-rgb) / .04)', color: 'var(--ink)' }} />
    </label>
  );
}

function SheetView({ open, setOpen, replay, reset, appearance, setAppearance, userName, setUserName, lawStats, lawSchool, colors, session, profile, setProfile, syncState, pro, proReason }: {
  pro: ProState; proReason: string | null;
  session: Session | null; profile: Profile; setProfile: React.Dispatch<React.SetStateAction<Profile>>; syncState: 'idle' | 'saving' | 'saved' | 'error'; lawStats: PathStat[]; lawSchool: string; colors: string[]; open: Sheet; setOpen: (s: Sheet) => void; replay: () => void; reset: () => void; appearance: 'system' | Theme; setAppearance: (a: 'system' | Theme) => void; userName: string; setUserName: (v: string) => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(null); };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [setOpen]);
  const titles: Record<Exclude<Sheet, null>, string> = { menu: 'Bear College', account: session ? 'Your profile' : 'Account', pro: 'Bear College Pro', lawpaths: 'Which law path?', loans: 'Loans & work-study', scholarships: 'Scholarships', method: 'How it works' };
  const items: { id: Exclude<Sheet, null | 'menu'>; title: string; sub: string }[] = [
    { id: 'lawpaths', title: 'Which law path is best?', sub: 'Every law path compared, and which degree fits each practice' },
    { id: 'loans', title: 'Loans & work-study', sub: '2026-27 federal limits and rates' },
    { id: 'scholarships', title: 'Scholarships & fellowships', sub: 'Amounts, who qualifies and deadlines' },
    { id: 'method', title: 'How the numbers work', sub: 'Every assumption, in plain words' },
  ];
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="fixed inset-0 z-50 fill-bottom" style={{ background: 'var(--scrim)', backdropFilter: 'blur(4px)' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(null)} />
          <motion.div role="dialog" aria-modal="true" aria-label={titles[open]}
            className="fixed z-50 inset-x-0 bottom-0 fill-bottom mx-auto rounded-t-[30px] flex flex-col"
            style={{ maxWidth: 560, maxHeight: '90vh', paddingBottom: 'env(safe-area-inset-bottom)', background: 'var(--sheet-bg)', border: '1px solid rgb(var(--frost-rgb) / .14)', boxShadow: '0 -30px 60px -20px rgba(0,0,0,.8)' }}
            initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', stiffness: 360, damping: 38 }}
            drag="y" dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.6 }} onDragEnd={(_, i) => { if (i.offset.y > 120) setOpen(null); }}>
            <div className="pt-3 pb-1 grid place-items-center"><span className="w-10 h-1 rounded-full" style={{ background: 'rgb(var(--fg-rgb) / .2)' }} /></div>
            <div className="flex items-center justify-between px-6 pt-2 pb-4">
              <div className="flex items-center gap-2.5">
                {open !== 'menu' && <button className="icon-btn press" onClick={() => setOpen('menu')} aria-label="Back">‹</button>}
                {open === 'menu' && <BearMark width={20} />}
                <h2 className={open === 'menu' ? 'display text-[17px] font-semibold tracking-[.3em]' : 'text-[20px] font-semibold tracking-tight'}>{titles[open]}</h2>
              </div>
              <button className="icon-btn press" onClick={() => setOpen(null)} aria-label="Close">✕</button>
            </div>
            <div className="overflow-y-auto px-6 pb-8" onPointerDownCapture={(e) => e.stopPropagation()}>
              {open === 'menu' && (
                <div className="space-y-3">
                  <NameField value={userName} onChange={setUserName} className="w-full" />
                  <div className="rounded-[22px] px-4 py-3.5 hairline flex items-center justify-between gap-3" style={{ background: 'rgb(var(--fg-rgb) / .02)' }}>
                    <span className="text-[15px] font-medium">Appearance</span>
                    <Segmented<'system' | Theme> label="Appearance" layoutId="appearance" value={appearance} onChange={setAppearance}
                      options={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }, { value: 'system', label: 'Auto' }]} />
                  </div>
                  <div className="rounded-[22px] overflow-hidden hairline">
                    {items.map((it, i) => (
                      <button key={it.id} className="press w-full flex items-center gap-3 px-4 py-4 text-left" style={{ borderTop: i ? '1px solid var(--grid)' : undefined, background: 'rgb(var(--fg-rgb) / .02)' }} onClick={() => setOpen(it.id)} data-testid={`more-${it.id}`}>
                        <span className="flex-1 min-w-0"><span className="block text-[15px] font-medium">{it.title}</span><span className="block text-[12px] mt-0.5" style={{ color: 'var(--ink-3)' }}>{it.sub}</span></span>
                        <span style={{ color: 'var(--ink-3)' }}>›</span>
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button className="btn-ghost press !py-3 !rounded-full" onClick={replay}>Start over</button>
                    <button className="btn-ghost press !py-3 !rounded-full" onClick={reset}>Reset numbers</button>
                  </div>
                  <p className="text-[11.5px] leading-relaxed pt-2" style={{ color: 'var(--ink-3)' }}>
                    Bear College saves your answers on this device. It’s a planning model, not financial advice. 2026-27 figures come from school sites, NALP, Levels.fyi, DFAS, the IRS and federal aid notices, checked December 2026; each school shows its source, and anything marked Estimate isn’t posted yet. Public-service loans follow the Repayment Assistance Plan (1–10% of income) and PSLF after 10 years. Bear College is open source under the AGPL-3.0 license: github.com/IDO3D/bear-college. To use Bear College like an app, add it to your home screen from your browser’s share menu.
                  </p>
                </div>
              )}
              {open === 'pro' && <ProPanel pro={pro} signedIn={!!session} openAccount={() => setOpen('account')} reason={proReason} />}
              {open === 'account' && <Account session={session} profile={profile} setProfile={setProfile} userName={userName} setUserName={setUserName} syncState={syncState} />}
              {open === 'lawpaths' && <LawPaths stats={lawStats} school={lawSchool} colors={colors} />}
              {open === 'loans' && <Loans />}
              {open === 'scholarships' && <Scholarships />}
              {open === 'method' && <Method />}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

/* ═══════════ Small parts ═══════════ */

function Counter({ value }: { value: number }) {
  const mv = useMotionValue(value);
  const text = useTransform(mv, (v) => fmt(v));
  useEffect(() => { const c = animate(mv, value, { duration: 0.9, ease: EASE }); return () => c.stop(); }, [value, mv]);
  return <motion.span>{text}</motion.span>;
}
function Intro({ title, body }: { title: string; body: string }) {
  return (
    <div>
      <h1 className="text-[28px] font-semibold tracking-[-.02em] leading-tight">{title}</h1>
      <p className="text-[13.5px] mt-1 leading-snug" style={{ color: 'var(--ink-3)' }}>{body}</p>
    </div>
  );
}
function Card({ n, title, sub, right, children }: { n?: string; title: string; sub?: string; right?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="glass p-5">
      <div className="flex items-start justify-between gap-2 mb-4">
        <div className="flex items-start gap-3">
          {n && <span className="display w-6 h-6 rounded-full grid place-items-center text-[11px] font-bold shrink-0 mt-0.5" style={{ background: 'var(--accent-dim)', color: 'var(--accent-soft)' }}>{n}</span>}
          <div><h3 className="text-[16px] font-semibold tracking-tight">{title}</h3>{sub && <p className="text-[12px] mt-0.5" style={{ color: 'var(--ink-3)' }}>{sub}</p>}</div>
        </div>
        {right}
      </div>
      <div className="space-y-5">{children}</div>
    </section>
  );
}
/** The school's logo on a white tile when a file was supplied; otherwise a blank, labeled slot. */
function LogoSlot({ school, size = 36, round }: { school: School; size?: number; round?: boolean }) {
  const src = LOGOS[school.id];
  const radius = round ? size / 2 : size * 0.26;
  if (src) {
    return (
      <span className="shrink-0 overflow-hidden grid place-items-center" style={{ width: size, height: size, borderRadius: radius, background: '#fff', boxShadow: '0 0 0 1px rgb(var(--fg-rgb) / .14), 0 8px 18px -10px rgba(0,0,0,.45)' }}>
        <img src={src} alt={`${school.name} logo`} width={size} height={size} style={{ width: round ? '80%' : '100%', height: round ? '80%' : '100%', display: 'block' }} draggable={false} />
      </span>
    );
  }
  return (
    <span className="grid place-items-center shrink-0" aria-hidden="true" title="Logo placeholder"
      style={{ width: size, height: size, borderRadius: radius, border: '1px dashed rgb(var(--frost-rgb) / .35)', background: 'rgb(var(--fg-rgb) / .03)', color: 'rgb(var(--frost-rgb) / .55)' }}>
      <svg width={size * 0.46} height={size * 0.46} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3.5" y="4.5" width="17" height="15" rx="3" /><circle cx="9" cy="10" r="1.6" /><path d="m20.5 16-4.5-4.5L7 19.5" />
      </svg>
    </span>
  );
}
/** The BEAR mark, painted through the logo's alpha so it can be white on dark and navy on light. */
function BearMark({ width, label }: { width: number; label?: string }) {
  return (
    <span className="bear-mark" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}
      style={{ width, aspectRatio: '420 / 563', WebkitMaskImage: `url(${bearLogo})`, maskImage: `url(${bearLogo})` }} />
  );
}
function Tag({ children, dim }: { children: React.ReactNode; dim?: boolean }) {
  return <span className="text-[9.5px] font-bold uppercase tracking-[.08em] px-1.5 py-0.5 rounded-md shrink-0" style={dim ? { background: 'rgb(var(--fg-rgb) / .08)', color: 'var(--ink-2)' } : { background: 'var(--primary-bg)', color: 'var(--primary-fg)' }}>{children}</span>;
}
function Fact({ k, v, gold }: { k: string; v: string; gold?: boolean }) {
  return <div className="rounded-xl px-3 py-2" style={{ background: gold ? 'var(--gold-dim)' : 'rgb(var(--fg-rgb) / .04)' }}><div style={{ color: 'var(--ink-3)' }}>{k}</div><div className={`display text-[15px] font-semibold tnum ${gold ? 'gold' : ''}`}>{v}</div></div>;
}
