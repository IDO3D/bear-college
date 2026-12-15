import { ACCELERATORS, ASSUME, CAREERS, DUALS, LOAN_RULES, PHD_LIVING, TRACK_SUFFIX, isMaster, kindOf, type Kind, type AccelId, type Career, type FellowshipId, type School, type Track } from './data';

export interface Settings {
  married: boolean;
  spouseIncome: number;
  children: number;
  childCost: number;
  childCredit: number;
  scholarshipPct: number; // tuition share (law, master's)
  fellowship: FellowshipId;
  fws: number;
  side: number;
  careerPhd: string;
  careerLaw: string;
  careerMs: string;
  careerBy?: Partial<Record<string, string>>; // chosen career for each MBA, nursing, education… degree kind
  salaryOverride: number | null;
  age: number; // age when grad school starts
  targetAge: number; // goal age for $1M
  ret: number; // yearly investment return on savings
  accel: AccelId[];
  baseMajor?: string; // 'Work now' comparison: undergraduate major id ('' = match the profile)
  baseSalary?: number | null; // your own starting salary without grad school
}

/** One year of the simulation. Money flows are for that year; balances are end of year. */
export interface YearRow {
  year: number;
  age: number;
  phase: string;
  income: number; // all earned income: stipend / salary / internship / summer / side / work-study / bonus
  incomeNote: string;
  spouse: number;
  grants: number; // tax-free scholarship & credits counted as resources (excl. tuition remission)
  taxes: number;
  school: number; // tuition owed after scholarships
  living: number;
  childcare: number;
  loanPayments: number;
  borrowed: number;
  saved: number; // cash added to (or taken from) investments this year
  growth: number; // investment return earned this year
  investments: number;
  loanBalance: number;
  netWorth: number;
}

export interface Result {
  school: School;
  track: Track;
  years: YearRow[]; // first 10 years
  rows: YearRow[]; // until $1M or the horizon
  schoolYears: number;
  debtAtGrad: number;
  fedAtGrad: number;
  privAtGrad: number;
  startingPay: number;
  netWorth10: number;
  grantPerYear: number;
  annualPayment: number;
  career: Career;
  millionYear: number | null; // 1-based year when net worth first reaches $1M
  millionAge: number | null;
}

// Rough combined effective tax rate (federal + FICA + state), interpolated.
const TAX_PTS: [number, number][] = [[0, 0.08], [50000, 0.15], [100000, 0.22], [200000, 0.29], [300000, 0.33], [600000, 0.38]];
export function taxRate(income: number) {
  if (income <= 0) return 0;
  for (let i = 1; i < TAX_PTS.length; i++) {
    const [x1, y1] = TAX_PTS[i - 1], [x2, y2] = TAX_PTS[i];
    if (income <= x2) return y1 + ((income - x1) / (x2 - x1)) * (y2 - y1);
  }
  return TAX_PTS[TAX_PTS.length - 1][1];
}
const amort = (P: number, r: number, n: number) => (P <= 0 ? 0 : (P * r) / (1 - Math.pow(1 + r, -n)));

export function careerFor(track: Track, s: Settings): Career {
  const k = kindOf(track);
  const id = careerIdFor(k, s);
  return CAREERS.find((c) => c.id === id && c.kind === k) || CAREERS.find((c) => c.kind === k)!;
}
/** The career chosen for a degree kind. */
export function careerIdFor(k: Kind, s: Settings): string | undefined {
  return k === 'phd' ? s.careerPhd : k === 'ms' ? s.careerMs : k === 'law' ? s.careerLaw : s.careerBy?.[k];
}
/** The settings change that picks a career for a degree kind. */
export function careerPatch(k: Kind, id: string, s: Settings): Partial<Settings> {
  return k === 'phd' ? { careerPhd: id } : k === 'ms' ? { careerMs: id } : k === 'law' ? { careerLaw: id } : { careerBy: { ...s.careerBy, [k]: id } };
}

export function accelApplies(id: AccelId, school: School): boolean {
  const a = ACCELERATORS.find((x) => x.id === id);
  if (!a) return false;
  if (!a.kinds.includes(school.kind)) return false;
  if (id === 'msIntern' && (school.years ?? 2) < 2) return false;
  return true;
}

const HORIZON = 45;

/** Living costs after school: what the plan assumes, but never more than 90% of take-home pay after loans and childcare,
 *  and never below a bare-bones budget. People spend less when they earn less. */
function spendable(wanted: number, takeHome: number, grow: number): number {
  return Math.min(wanted, Math.max(ASSUME.spendShare * takeHome, ASSUME.minLiving * grow));
}

/** Yearly RAP payment (P.L. 119-21): AGI ≤ $10K pays $120/yr; above that 1%–10% of AGI by $10K bracket, minus $600/yr per dependent, never below $120. */
export function rapAnnual(agi: number, dependents: number): number {
  if (agi <= 10000) return 120;
  const pct = Math.min(10, Math.floor((agi - 1) / 10000)) / 100;
  return Math.max(120, pct * agi - 600 * dependents);
}

export function simulate(school: School, track: Track, s: Settings, horizon = HORIZON, stopAtMillion = true): Result {
  const isPhd = school.kind === 'phd';
  const isMs = isMaster(school.kind);
  if (school.kind !== kindOf(track)) track = school.kind === 'law' ? 'jd' : school.kind;
  const on = (id: AccelId) => s.accel.includes(id) && accelApplies(id, school);
  const schoolYears = isPhd ? 5 : isMs ? school.years ?? 2 : track === 'jdm' || track === 'llm' || !!DUALS[track] ? 4 : track === 'jdphd' || track === 'sjd' ? 7 : 3;
  const doctoralYear = (y: number) => (track === 'jdphd' || track === 'sjd' || track === 'llm') && y >= 3;
  const career = careerFor(track, s);
  const startPay = s.salaryOverride ?? career.salary;
  const capYr = isPhd || isMs ? LOAN_RULES.phdAnnual : LOAN_RULES.lawAnnual;
  const capAgg = isPhd || isMs ? LOAN_RULES.phdAggregate : LOAN_RULES.lawAggregate;
  const fedR = LOAN_RULES.fedRate, privR = ASSUME.privRate;
  const spouse = s.married ? s.spouseIncome * ASSUME.spouseShare : 0;
  const credit = s.children * s.childCredit;
  const A = (id: AccelId) => ACCELERATORS.find((x) => x.id === id)!.value;

  let fed = 0, priv = 0, fedBorrowed = 0, inv = 0;
  const rows: YearRow[] = [];
  let grantPerYear = 0, annualPayment = 0, payF = 0, payP = 0, fedAtGrad = 0, privAtGrad = 0;
  let millionYear: number | null = null;

  for (let y = 0; y < horizon; y++) {
    const g = Math.pow(1 + ASSUME.growth, y);
    const childcare = s.children * s.childCost * g;
    const growth = inv > 0 ? inv * s.ret : 0;
    inv += growth;
    let row: YearRow;

    if (y < schoolYears) {
      let tuitionDue = 0, living = 0, stipend = 0, grantIncome = 0, summer = 0, intern = 0;
      const notes: string[] = [];
      if (isPhd) {
        living = PHD_LIVING * g;
        stipend = school.stipend * g;
        if (s.fellowship === 'nsf' && y < 3) stipend = Math.max(stipend, 37000);
        if (s.fellowship === 'soros' && y < 2) grantIncome += 25000;
        if (s.fellowship === 'tillman') grantIncome += 10000;
        if (s.fellowship === 'khs' && school.id === 'stanford-phd') stipend = Math.max(stipend, 58500 * g);
        if (y === 0) grantPerYear = stipend;
        notes.push('Stipend');
        if (on('phdIntern') && y >= 1 && y <= 3) {
          intern = A('phdIntern');
          if (school.stipendMonths >= 12) stipend -= (stipend * 3) / 12; // summer stipend replaced by internship pay
          notes.push('Big Tech research internship');
        }
      } else if (isMs) {
        const tuition = school.tuition * g;
        living = PHD_LIVING * g;
        let sch = (s.scholarshipPct / 100) * tuition;
        if (s.fellowship === 'soros' && y < 2) { sch = Math.max(sch, Math.min(0.5 * tuition, 20000)); grantIncome += 25000; }
        if (s.fellowship === 'tillman') grantIncome += 10000;
        sch = Math.min(sch, tuition);
        tuitionDue = tuition - sch;
        if (y === 0) grantPerYear = sch + grantIncome;
        if (on('msIntern') && y === 0) { intern = A('msIntern'); notes.push('Summer UX internship'); }
      } else if (doctoralYear(y)) {
        living = PHD_LIVING * g;
        if (track === 'jdphd') { stipend = ASSUME.jdphdStipend * g; notes.push('Ph.D. stipend'); }
        else { tuitionDue = (y === 3 ? ASSUME.llmTuition : ASSUME.sjdTuition) * g; notes.push(y === 3 ? 'LL.M. year' : 'S.J.D. research'); }
      } else {
        const tuition = school.tuition * g;
        const coa = (s.married ? school.coaMarried : school.coaSingle) * g;
        living = coa - tuition;
        let sch = (s.scholarshipPct / 100) * tuition;
        if (s.fellowship === 'khs' && school.id === 'stanford-law' && y < 3) { sch = tuition; grantIncome += living; }
        if (s.fellowship === 'soros' && y < 2) { sch = Math.max(sch, Math.min(0.5 * tuition, 20000)); grantIncome += 25000; }
        if (s.fellowship === 'tillman') grantIncome += 10000;
        sch = Math.min(sch, tuition);
        tuitionDue = tuition - sch;
        if (y === 0) grantPerYear = sch + grantIncome;
        if (y === 0) { summer = on('law1L') ? A('law1L') : ASSUME.summer1L; notes.push(on('law1L') ? '1L BigLaw summer' : '1L public-interest summer'); }
        if (y === 1) { summer = career.pslf ? ASSUME.summer2LPI : ASSUME.summer2LFirm; notes.push(career.pslf ? '2L public-interest summer' : '2L summer associate'); }
      }
      const freelance = on('freelance') ? A('freelance') : 0;
      if (s.side + freelance > 0) notes.push('Side / freelance');
      if (s.fws > 0) notes.push('Work-study');
      const earned = stipend + intern + summer + s.fws + s.side + freelance + grantIncome;
      const taxes = earned * taxRate(earned);
      fed *= 1 + fedR; priv *= 1 + privR;
      const gap = tuitionDue + living + childcare + taxes - (earned + spouse + credit);
      let borrowed = 0, saved = 0;
      if (gap > 0) {
        const f = Math.max(0, Math.min(gap, capYr, capAgg - fedBorrowed));
        fedBorrowed += f;
        fed += f * (1 + LOAN_RULES.fee) * (1 + fedR / 2);
        priv += (gap - f) * (1 + privR / 2);
        borrowed = gap;
      } else { saved = -gap; inv += saved; }
      const phase = isPhd ? `Ph.D. yr ${y + 1}` : isMs ? `${school.kind === 'ms' ? 'Master’s' : TRACK_SUFFIX[school.kind as Track].trim()} yr ${y + 1}` : track === 'jdm' && y === 3 ? 'Master’s yr' : DUALS[track] && y === 3 ? `${DUALS[track]!.deg} yr`
        : track === 'jdphd' && y >= 3 ? `Ph.D. yr ${y - 2}` : (track === 'sjd' || track === 'llm') && y === 3 ? 'LL.M.' : track === 'sjd' && y > 3 ? `S.J.D. yr ${y - 3}` : `${y + 1}L`;
      row = { year: y + 1, age: s.age + y, phase, income: earned, incomeNote: notes.join(' + ') || '—', spouse, grants: credit,
        taxes, school: tuitionDue, living, childcare, loanPayments: 0, borrowed, saved, growth, investments: inv, loanBalance: fed + priv, netWorth: inv - fed - priv };
      if (y === schoolYears - 1) {
        fedAtGrad = fed; privAtGrad = priv;
        payF = amort(fed, fedR, ASSUME.term); payP = amort(priv, privR, ASSUME.term);
      }
    } else {
      const k = y - schoolYears;
      let salary = startPay * Math.pow(1 + ASSUME.raise, Math.min(k, 10)) * Math.pow(1 + ASSUME.lateRaise, Math.max(0, k - 10));
      const notes = [career.label];
      let bonus = 0;
      if (k === 0 && on('signon')) { bonus = A('signon'); notes.push('sign-on bonus'); }
      const earned = salary + bonus;
      let taxes = earned * taxRate(earned);
      let match = 0;
      if (on('k401')) {
        match = ASSUME.matchRate * salary;
        const contrib = Math.min(ASSUME.k401Limit * g, salary * 0.5);
        taxes -= contrib * Math.min(0.45, taxRate(salary) + 0.06); // pre-tax contribution lowers taxes
        notes.push('401(k) match');
      }
      const baseLiving = on('frugal') && k < 3 ? ASSUME.frugalLiving : ASSUME.postGradLiving;
      // Costs grow 4%/yr until graduation, then with inflation (~3%/yr), the same pace as raises after year 10.
      const livingGrow = Math.pow(1 + ASSUME.growth, schoolYears) * Math.pow(1 + ASSUME.livingGrowth, k);
      const livingWanted = (baseLiving + (s.married ? ASSUME.marriedLivingExtra : 0)) * livingGrow;
      const iF = fed * fedR, iP = priv * privR;
      let pF: number;
      if (career.pslf) {
        // Repayment Assistance Plan (RAP), the income-driven plan for loans made on or after July 1, 2026:
        // 1% of AGI per $10K bracket up to 10% over $100K, minus $50/month per child, $10/month minimum.
        // Unpaid interest is waived, and the government matches principal so the balance drops at least $50/month.
        pF = Math.min(fed + iF, rapAnnual(salary, s.children));
        const toPrincipal = Math.max(0, pF - iF);
        const match = Math.max(0, Math.min(600, pF) - toPrincipal);
        fed = Math.max(0, fed - toPrincipal - match);
      } else {
        pF = Math.min(payF, fed + iF);
        fed = Math.max(0, fed + iF - pF);
      }
      const pP = Math.min(payP, priv + iP);
      priv = Math.max(0, priv + iP - pP);
      const living = spendable(livingWanted, earned + match + spouse + credit - taxes - childcare - pF - pP, livingGrow);
      if (career.pslf && k === 9) { fed = 0; notes.push('PSLF forgiveness'); }
      if (k === 0) annualPayment = pF + pP;
      const saved = earned + match + spouse + credit - taxes - living - childcare - pF - pP;
      inv += saved;
      salary = earned;
      row = { year: y + 1, age: s.age + y, phase: k === 0 ? 'First job' : 'Working', income: earned + match, incomeNote: notes.join(' + '), spouse, grants: credit,
        taxes, school: 0, living, childcare, loanPayments: pF + pP, borrowed: 0, saved, growth, investments: inv, loanBalance: fed + priv, netWorth: inv - fed - priv };
    }
    rows.push(row);
    if (millionYear === null && row.netWorth >= 1e6) millionYear = y + 1;
    if (stopAtMillion && millionYear !== null && y >= Math.max(9, millionYear)) break;
  }

  return {
    school, track, years: rows.slice(0, 10), rows, schoolYears,
    debtAtGrad: fedAtGrad + privAtGrad, fedAtGrad, privAtGrad,
    startingPay: startPay, netWorth10: rows[9].netWorth, grantPerYear, annualPayment, career,
    millionYear, millionAge: millionYear === null ? null : s.age + millionYear - 1,
  };
}

export const fmt = (v: number) => {
  const a = Math.abs(v), sgn = v < 0 ? '−' : '';
  if (a >= 1e6) return `${sgn}$${(a / 1e6).toFixed(2)}M`;
  if (a >= 1e4) return `${sgn}$${Math.round(a / 1e3)}K`;
  if (a >= 1e3) return `${sgn}$${(a / 1e3).toFixed(1)}K`;
  return `${sgn}$${Math.round(a).toLocaleString('en-US')}`;
};
export const fmtFull = (v: number) => `${v < 0 ? '−' : ''}$${Math.round(Math.abs(v)).toLocaleString('en-US')}`;

/** One year of the 'work now' path. */
export interface WorkRow { year: number; age: number; income: number; netWorth: number }

/**
 * Skip grad school: start working at `startSalary` the year grad school would have started.
 * Same rules as the grad-school path after graduation: raises, taxes, living costs (no school-year growth),
 * spouse, children, returns, and your 401(k) and frugal-living choices. No grad-school loans.
 */
export function simulateWorkNow(s: Settings, startSalary: number, horizon = HORIZON): { rows: WorkRow[]; millionAge: number | null } {
  const spouse = s.married ? s.spouseIncome * ASSUME.spouseShare : 0;
  const credit = s.children * s.childCredit;
  let inv = 0; let millionAge: number | null = null;
  const rows: WorkRow[] = [];
  for (let y = 0; y < horizon; y++) {
    inv += inv > 0 ? inv * s.ret : 0;
    const salary = startSalary * Math.pow(1 + ASSUME.raise, Math.min(y, 10)) * Math.pow(1 + ASSUME.lateRaise, Math.max(0, y - 10));
    let taxes = salary * taxRate(salary);
    let match = 0;
    if (s.accel.includes('k401')) {
      match = ASSUME.matchRate * salary;
      const contrib = Math.min(ASSUME.k401Limit * Math.pow(1 + ASSUME.growth, y), salary * 0.5);
      taxes -= contrib * Math.min(0.45, taxRate(salary) + 0.06);
    }
    const baseLiving = s.accel.includes('frugal') && y < 3 ? ASSUME.frugalLiving : ASSUME.postGradLiving;
    const livingGrow = Math.pow(1 + ASSUME.livingGrowth, y);
    const childcare = s.children * s.childCost * Math.pow(1 + ASSUME.growth, y);
    const living = spendable((baseLiving + (s.married ? ASSUME.marriedLivingExtra : 0)) * livingGrow, salary + match + spouse + credit - taxes - childcare, livingGrow);
    inv += salary + match + spouse + credit - taxes - living - childcare;
    rows.push({ year: y + 1, age: s.age + y, income: salary + match, netWorth: inv });
    if (millionAge === null && inv >= 1e6) millionAge = s.age + y;
  }
  return { rows, millionAge };
}

/** First age (after school ends) from which grad school stays ahead of working now, or null if it never does. */
export function crossoverAge(grad: { age: number; netWorth: number }[], work: { age: number; netWorth: number }[], schoolYears: number): number | null {
  const n = Math.min(grad.length, work.length);
  for (let i = schoolYears; i < n; i++) {
    let stays = true;
    for (let j = i; j < n; j++) if (grad[j].netWorth < work[j].netWorth) { stays = false; break; }
    if (stays) return grad[i].age;
  }
  return null;
}

/** ROI grade: how much more net worth the grad-school plan has than working now, at age 60. */
export const GRADE_BANDS: [number, string][] = [[150, 'A+'], [100, 'A'], [60, 'A−'], [40, 'B+'], [25, 'B'], [15, 'B−'], [10, 'C+'], [5, 'C'], [0, 'C−'], [-10, 'D']];
export const GRADE_AGE = 60;
export function roiGrade(gradNW: number, workNW: number): { pct: number; grade: string } {
  const pct = workNW > 0 ? ((gradNW - workNW) / workNW) * 100 : gradNW >= workNW ? Infinity : -Infinity;
  const band = GRADE_BANDS.find(([min]) => pct >= min);
  return { pct, grade: band ? band[1] : 'F' };
}
/** "+8%", "−12%", or for big leads a multiple: "16× working now". */
export function fmtPct(p: number): string {
  if (!Number.isFinite(p)) return p > 0 ? 'Far ahead' : 'Far behind';
  if (p >= 200) { const x = 1 + p / 100; return `${x >= 10 ? Math.round(x) : x.toFixed(1)}×`; }
  return `${p >= 0 ? '+' : '−'}${Math.round(Math.abs(p))}%`;
}
