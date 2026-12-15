// Baseline figures, 2026-27 unless noted. "basis" says how each figure was obtained.

/** Professional master's (and nursing practice) degrees outside law and HCI. Each one is its own kind, priced like a master's. */
export const MASTER_KINDS = ['mba', 'msn', 'med', 'mfa', 'msw', 'mph', 'mscs', 'meng'] as const;
export type MasterKind = (typeof MASTER_KINDS)[number];
export type Track = 'phd' | 'ms' | 'jd' | 'jdm' | 'jdmba' | 'jdmsw' | 'jdmpa' | 'jdmph' | 'llm' | 'jdphd' | 'sjd' | MasterKind;
/** Law dual degrees: 4 years, law plus a professional master's. */
export const DUALS: Partial<Record<Track, { deg: string; career: string }>> = { jdmba: { deg: 'MBA', career: 'inhouse' }, jdmsw: { deg: 'MSW', career: 'family' }, jdmpa: { deg: 'MPA', career: 'government' }, jdmph: { deg: 'MPH', career: 'government' } };
export type Kind = 'phd' | 'ms' | 'law' | MasterKind;
const isMasterKind = (t: string): t is MasterKind => (MASTER_KINDS as readonly string[]).includes(t);
export const kindOf = (t: Track): Kind => (t === 'phd' || t === 'ms' || isMasterKind(t) ? t : 'law');
/** Tuition-paying master's-style programs: the HCI master's and every MASTER_KINDS degree. */
export const isMaster = (k: Kind) => k !== 'phd' && k !== 'law';
/** The field each kind belongs to, shown on path cards. */
export const FIELD_OF: Record<Kind, string> = { phd: 'HCI', ms: 'HCI', law: 'Law', mba: 'Business', msn: 'Nursing', med: 'Education', mfa: 'Arts', msw: 'Social work', mph: 'Public health', mscs: 'Computing', meng: 'Engineering' };
// Short label added after a school's name, and how many school years each track takes.
export const TRACK_SUFFIX: Record<Track, string> = { phd: ' Ph.D.', ms: '', jd: ' JD', jdm: ' JD-M', jdmba: ' JD/MBA', jdmsw: ' JD/MSW', jdmpa: ' JD/MPA', jdmph: ' JD/MPH', llm: ' JD+LLM', jdphd: ' JD/PhD', sjd: ' SJD', mba: ' MBA', msn: ' NP', med: ' M.Ed.', mfa: ' MFA', msw: ' MSW', mph: ' MPH', mscs: ' MS CS', meng: ' MS Eng.' };
export const TRACK_PROGRAM: Partial<Record<Track, string>> = {
  jdm: 'J.D. + Master’s in HCI (4 yr)',
  jdmba: 'J.D./M.B.A. (4 yr)',
  jdmsw: 'J.D./M.S.W. (4 yr)',
  jdmpa: 'J.D./M.P.A. (4 yr)',
  jdmph: 'J.D./M.P.H. (4 yr)',
  llm: 'J.D. + LL.M. (4 yr)',
  jdphd: 'J.D. + Ph.D. in HCI (7 yr)',
  sjd: 'J.D. → LL.M. → S.J.D. (7 yr)',
};

export interface School {
  id: string;
  kind: Kind;
  name: string;
  short: string;
  program: string;
  vibe: string;
  monogram: string;
  accent: [string, string];
  tuition: number; // law: annual tuition & fees; phd: sticker tuition (waived)
  coaSingle: number; // law only: annual cost of attendance (single budget)
  coaMarried: number; // law only
  stipend: number; // phd only: annual stipend
  stipendMonths: number;
  years?: number; // program length (master's)
  residentOf?: string; // priced at this state's resident rate (two-letter code)
  basis: string;
  source: string;
}

export const PHD_LIVING = 33000; // living allowance per PhD year (median of law-school living budgets)

export const SCHOOLS: School[] = [
  { id: 'cmu', kind: 'phd', name: 'Carnegie Mellon', short: 'CMU', program: 'HCII · Ph.D. in HCI', monogram: 'CMU', accent: ['#C41230', '#6D0019'],
    vibe: 'The original HCI institute. Design, computer science and behavioral science share one roof, and its graduates run research teams across Big Tech.',
    tuition: 0, coaSingle: 0, coaMarried: 0, stipend: 43800, stipendMonths: 12, basis: 'Reported: 2026-27 School of Computer Science Ph.D. base stipend $3,650/month (fixed across SCS, which includes HCII)', source: 'ml.cmu.edu incoming Ph.D. info; LTI 2026-27 handbook' },
  { id: 'stanford-phd', kind: 'phd', name: 'Stanford', short: 'Stanford', program: 'CS · HCI Group', monogram: 'S', accent: ['#8C1515', '#4D0A0A'],
    vibe: 'Silicon Valley next door. A technical, startup-minded HCI group with the highest guaranteed stipend on this list.',
    tuition: 0, coaSingle: 0, coaMarried: 0, stipend: 58460, stipendMonths: 12, basis: 'Reported: 2026-27 university minimum assistantship', source: 'vpge.stanford.edu' },
  { id: 'mit', kind: 'phd', name: 'MIT Media Lab', short: 'MIT', program: 'Media Arts & Sciences · Ph.D.', monogram: 'MIT', accent: ['#A31F34', '#3A3B3C'],
    vibe: 'Where art, design and engineering collide. Ideal for a creative-media background, with fully funded, research-group apprenticeships.',
    tuition: 0, coaSingle: 0, coaMarried: 0, stipend: 51226, stipendMonths: 12, basis: 'Reported: current MIT doctoral RA base rate (about $4,269/month); 2026-27 RA pay is still in union bargaining, and fellowship rates rose 3% to $52,764', source: 'gue.mit.edu AY2027 stipend levels; hst.mit.edu' },
  { id: 'uw', kind: 'phd', name: 'Univ. of Washington', short: 'UW', program: 'HCDE · Ph.D.', monogram: 'W', accent: ['#4B2E83', '#B7A57A'],
    vibe: 'Human-centered design and engineering in Seattle, close to Microsoft and Amazon. Admissions reopen for Fall 2027.',
    tuition: 0, coaSingle: 0, coaMarried: 0, stipend: 34146, stipendMonths: 9, basis: 'Reported: 2026-27 HCDE Ph.D. pre-master’s RA/TA rate $3,794/month × 9 academic months', source: 'hcde.washington.edu GRA cost table' },
  { id: 'gt', kind: 'phd', name: 'Georgia Tech', short: 'Georgia Tech', program: 'Human-Centered Computing · Ph.D.', monogram: 'GT', accent: ['#B3A369', '#003057'],
    vibe: 'The first HCC Ph.D. in the country: HCI, social computing and creativity research, in an affordable, fast-growing tech city.',
    tuition: 0, coaSingle: 0, coaMarried: 0, stipend: 42000, stipendMonths: 12, basis: 'Reported: 2026-27 Interactive Computing Ph.D. GRA/GTA rate $3,500/month (50%); 12 months assumes summer RA funding', source: 'grad.gatech.edu 2026-27 stipend rates' },
  { id: 'umsi', kind: 'phd', name: 'Univ. of Michigan', short: 'Michigan', program: 'School of Information · Ph.D.', monogram: 'M', accent: ['#00274C', '#FFCB05'],
    vibe: 'A broad information school spanning HCI, social computing and policy, with guaranteed funding and a strong academic job track record.',
    tuition: 0, coaSingle: 0, coaMarried: 0, stipend: 29192, stipendMonths: 8, basis: 'Reported: current contract rate (two terms at 50% of $29,192/term); U-M says the contract has no 2026-27 raise while a new one is negotiated', source: 'provost.umich.edu GEO update; UMSI GSI info' },

  { id: 'cornell', kind: 'phd', name: 'Cornell', short: 'Cornell', program: 'Information Science · Ph.D.', monogram: 'C', accent: ['#B31B1B', '#222222'],
    vibe: 'HCI, social computing and critical data studies across Ithaca and Cornell Tech in NYC. Strong on design-meets-society research.',
    tuition: 0, coaSingle: 0, coaMarried: 0, stipend: 48912, stipendMonths: 12, basis: 'Reported: 2026-27 12-month TA/RA minimum, Ithaca ($36,684 for 9 months + $12,228 summer)', source: 'gradschool.cornell.edu' },
  { id: 'northwestern', kind: 'phd', name: 'Northwestern', short: 'Northwestern', program: 'Technology & Social Behavior · Ph.D.', monogram: 'N', accent: ['#4E2A84', '#1D0F33'],
    vibe: 'A joint Ph.D. in computer science and communication. You build technology and study how people use it, a natural bridge from media production.',
    tuition: 0, coaSingle: 0, coaMarried: 0, stipend: 47748, stipendMonths: 12, basis: 'Reported: 2026-27 minimum annual Ph.D. stipend', source: 'tgs.northwestern.edu/funding' },
  { id: 'ucsd', kind: 'phd', name: 'UC San Diego', short: 'UCSD', program: 'Cognitive Science · Design Lab', monogram: 'UC', accent: ['#182B49', '#C69214'],
    vibe: 'The birthplace of user-centered design (Don Norman), now home to the Design Lab. Cognitive science meets HCI by the beach.',
    tuition: 0, coaSingle: 0, coaMarried: 0, stipend: 36900, stipendMonths: 9, basis: 'Reported: UC 50% TA Step 1 rate $4,100/month × 9 months', source: 'UCSD department funding pages' },

  { id: 'oklahoma-hf', kind: 'phd', name: 'Univ. of Oklahoma', short: 'OU', program: 'ISE · Ph.D. in Human Factors (HCI)', monogram: 'OU', accent: ['#841617', '#4A0C0D'],
    vibe: 'Your home campus. The closest OU doctorate to HCI: human factors and engineering psychology in Industrial & Systems Engineering. Math and engineering prerequisites may apply, so ask the department.',
    tuition: 0, coaSingle: 0, coaMarried: 0, stipend: 23934, stipendMonths: 12, basis: 'Reported: OU provost minimum for a half-time assistantship from July 1, 2026 ($920.54 bi-weekly). Real ISE offers can be higher', source: 'ou.edu/gradcollege graduate assistantship' },

  { id: 'cmu-mhci', kind: 'ms', name: 'Carnegie Mellon', short: 'CMU MHCI', program: 'Master of HCI · 12 months', monogram: 'CMU', accent: ['#C41230', '#3B0A12'], years: 1,
    vibe: 'The original professional HCI master’s: three semesters ending in a 7-month industry capstone. The fastest route into UX jobs.',
    tuition: 93300, coaSingle: 0, coaMarried: 0, stipend: 0, stipendMonths: 0, basis: 'Reported: CMU School of Computer Science 2026-27 master’s rate $31,100/semester × 3 semesters (MHCI’s own rate may differ slightly)', source: 'cmu.edu/sfs/tuition/graduate/scs.html' },
  { id: 'gt-mshci', kind: 'ms', name: 'Georgia Tech', short: 'GT MS-HCI', program: 'M.S. in HCI · 2 years (non-resident)', monogram: 'GT', accent: ['#003057', '#B3A369'], years: 2,
    vibe: 'An interdisciplinary M.S. you can focus on digital media, design, psychology or computing, at a public price.',
    tuition: 33662, coaSingle: 0, coaMarried: 0, stipend: 0, stipendMonths: 0, basis: 'Reported: 2026-27 non-resident graduate rate $16,073 + $758 fees per semester', source: 'bursar.gatech.edu' },
  { id: 'umich-msi', kind: 'ms', name: 'Univ. of Michigan', short: 'UMich MSI', program: 'Master of Science in Information · 2 years', monogram: 'M', accent: ['#00274C', '#FFCB05'], years: 2,
    vibe: 'A flexible two-year master’s with a UX research and design pathway and a required internship, from the #1 public university.',
    tuition: 63604, coaSingle: 0, coaMarried: 0, stipend: 0, stipendMonths: 0, basis: 'Reported: Fall 2026 non-resident Information master’s rate $31,802/term × 2 terms', source: 'U-M FY2027 tuition table (provost.umich.edu)' },

  { id: 'oklahoma-ms', kind: 'ms', name: 'Univ. of Oklahoma', short: 'OU MS', program: 'ISE · M.S. in Human Factors · 2 years (Oklahoma resident)', monogram: 'OU', accent: ['#841617', '#4A0C0D'], years: 2,
    vibe: 'The lowest-cost master’s here, on your home campus. Human factors and ergonomics, a research route into a Ph.D. Assistantships can cut tuition further.',
    tuition: 8283, coaSingle: 0, coaMarried: 0, stipend: 0, stipendMonths: 0, basis: 'Est.: 30 credit hours × ($413.20 resident + $139 engineering fee) ÷ 2 years', source: 'ou.edu/bursar/tuition_fees' },

  /* ── Business (MBA) ── */
  { id: 'wharton', kind: 'mba', name: 'Wharton', short: 'Wharton', program: 'MBA · 2 years · Philadelphia', monogram: 'W', accent: ['#011F5B', '#990000'], years: 2,
    vibe: 'The largest elite MBA, strongest in finance and consulting. The Class of 2025 reported a $185,000 median base salary.',
    tuition: 93008, coaSingle: 0, coaMarried: 0, stipend: 0, stipendMonths: 0, basis: 'Reported: 2026-27 tuition $87,970 + university fees $5,038 (cost of attendance $135,444 with living costs)', source: 'mba.wharton.upenn.edu/financing-mba/tuition; srfs.upenn.edu' },
  { id: 'ou-mba', kind: 'mba', name: 'OU Price', short: 'OU MBA', program: 'Full-time MBA · 16 months · Oklahoma City (Oklahoma resident)', monogram: 'OU', accent: ['#841617', '#4A0C0D'], years: 2, residentOf: 'OK',
    vibe: 'Your home university’s full-time MBA: 48 credit hours in 16 months on the OU-OKC campus, with a study-abroad trip included in tuition.',
    tuition: 16653, coaSingle: 0, coaMarried: 0, stipend: 0, stipendMonths: 0, basis: 'Reported total $33,306 for Oklahoma residents ($52,898 non-residents), spread over the 2 academic years the 16 months touch', source: 'ou.edu/price/mba/costs-and-funding' },

  /* ── Nursing (nurse practitioner) ── */
  { id: 'duke-msn', kind: 'msn', name: 'Duke Nursing', short: 'Duke MSN', program: 'MSN · Family Nurse Practitioner · 8 semesters', monogram: 'D', accent: ['#012169', '#00539B'], years: 3,
    vibe: 'A top-ranked family nurse practitioner MSN, mostly online with campus intensives. You need a BSN and RN license first.',
    tuition: 38302, coaSingle: 0, coaMarried: 0, stipend: 0, stipendMonths: 0, basis: 'Est.: 49 credit hours × $2,345 (2026-27 MSN rate) = $114,905, over about 3 years (8 semesters)', source: 'nursing.duke.edu MSN tuition; FNP curriculum' },
  { id: 'ou-dnp', kind: 'msn', name: 'OU Nursing', short: 'OU DNP', program: 'BSN-to-DNP · Family Nurse Practitioner · 3 years (Oklahoma resident)', monogram: 'OU', accent: ['#841617', '#4A0C0D'], years: 3, residentOf: 'OK',
    vibe: 'OU now trains nurse practitioners through a doctorate: 73 credit hours, full time in 3 years, hybrid. You need a BSN and RN license first.',
    tuition: 18819, coaSingle: 0, coaMarried: 0, stipend: 0, stipendMonths: 0, basis: 'Est.: average of OU Health’s 2026-27 DNP estimates ($22,187 for 26 hours, $15,452 for 18 hours), for 3 years', source: 'financialservices.ouhsc.edu TF_AY2027 NURS-DNP; nursing.ouhsc.edu BSN-to-DNP FNP' },

  /* ── Education (M.Ed.) ── */
  { id: 'harvard-edm', kind: 'med', name: 'Harvard Ed', short: 'Harvard Ed.M.', program: 'Ed.M. · 1 year · Cambridge', monogram: 'H', accent: ['#A51C30', '#1E1E1E'], years: 1,
    vibe: 'A one-year master’s in education leadership, policy and learning design. Short, intense and expensive.',
    tuition: 64428, coaSingle: 0, coaMarried: 0, stipend: 0, stipendMonths: 0, basis: 'Reported: 2026-27 full-time Ed.M. tuition (standard budget $106,196)', source: 'gse.harvard.edu 2026-27 Ed.M. Financing Guide' },
  { id: 'ou-med', kind: 'med', name: 'OU Education', short: 'OU M.Ed.', program: 'M.Ed. · 36 credit hours · Norman (Oklahoma resident)', monogram: 'OU', accent: ['#841617', '#4A0C0D'], years: 2, residentOf: 'OK',
    vibe: 'Master of Education programs at the Jeannine Rainbolt College of Education, often taken while teaching.',
    tuition: 9640, coaSingle: 0, coaMarried: 0, stipend: 0, stipendMonths: 0, basis: 'Est.: 36 credit hours × ($413.20 resident + $122.35 education fee), 2026-27 rates, over 2 years', source: 'ou.edu/bursar/tuition_fees; OU M.Ed. checksheets' },

  /* ── Arts (MFA) ── */
  { id: 'yale-mfa', kind: 'mfa', name: 'Yale School of Art', short: 'Yale MFA', program: 'MFA · 2 years · New Haven', monogram: 'Y', accent: ['#00356B', '#286DC0'], years: 2,
    vibe: 'One of the most selective MFA programs in painting, sculpture, photography and graphic design. Aid is need-based.',
    tuition: 50198, coaSingle: 0, coaMarried: 0, stipend: 0, stipendMonths: 0, basis: 'Reported: 2026-27 tuition (cost of attendance about $79,900)', source: 'art.yale.edu cost of attendance; catalog.yale.edu' },
  { id: 'ou-mfa', kind: 'mfa', name: 'OU Fine Arts', short: 'OU MFA', program: 'MFA in Art · 60 credit hours · Norman (Oklahoma resident)', monogram: 'OU', accent: ['#841617', '#4A0C0D'], years: 3, residentOf: 'OK',
    vibe: 'A three-year studio MFA at the Weitzenhoffer College of Fine Arts. Teaching assistantships can cover much of the tuition, so ask the school.',
    tuition: 10864, coaSingle: 0, coaMarried: 0, stipend: 0, stipendMonths: 0, basis: 'Est.: 60 credit hours × ($413.20 resident + $130 fine arts fee), 2026-27 rates, over 3 years, before any assistantship', source: 'ou.edu/bursar/tuition_fees; OU MFA in Art checksheet' },

  /* ── Social work (MSW) ── */
  { id: 'michigan-msw', kind: 'msw', name: 'Michigan Social Work', short: 'Michigan MSW', program: 'MSW · 2 years · Ann Arbor (non-resident)', monogram: 'M', accent: ['#00274C', '#FFCB05'], years: 2,
    vibe: 'A top-ranked social work school with a large field-placement network. Most full-time students get some scholarship.',
    tuition: 60568, coaSingle: 0, coaMarried: 0, stipend: 0, stipendMonths: 0, basis: 'Reported: Fall 2026 and Winter 2027 non-resident tuition $30,043 per term + $241 fees per term', source: 'ssw.umich.edu 2026 Fall on-campus full-time cost of attendance' },
  { id: 'columbia-msw', kind: 'msw', name: 'Columbia Social Work', short: 'Columbia MSW', program: 'MSW · 2 years · New York', monogram: 'C', accent: ['#1D4F91', '#9BCBEB'], years: 2,
    vibe: 'The oldest social work school in the country, in Manhattan, with placements across New York City agencies.',
    tuition: 63240, coaSingle: 0, coaMarried: 0, stipend: 0, stipendMonths: 0, basis: 'Est.: 30 credits a year × $2,108 per credit (2026-27) for the 60-credit MSW', source: 'socialwork.columbia.edu 2026-27 financial aid checklist' },
  { id: 'ou-msw', kind: 'msw', name: 'OU Social Work', short: 'OU MSW', program: 'MSW · 60 credit hours · Norman (Oklahoma resident)', monogram: 'OU', accent: ['#841617', '#4A0C0D'], years: 2, residentOf: 'OK',
    vibe: 'The Anne and Henry Zarrow School of Social Work: full time in 2 years, with a certificate in social work with American Indians.',
    tuition: 15732, coaSingle: 0, coaMarried: 0, stipend: 0, stipendMonths: 0, basis: 'Est.: 60 credit hours × ($413.20 resident + $111.20 Arts & Sciences fee), 2026-27 rates, over 2 years', source: 'ou.edu/bursar/tuition_fees; OU MSW degree sheet' },

  /* ── Public health (MPH) ── */
  { id: 'jhu-mph', kind: 'mph', name: 'Johns Hopkins', short: 'Hopkins MPH', program: 'MPH · 11 months · Baltimore', monogram: 'JH', accent: ['#002D72', '#68ACE5'], years: 1,
    vibe: 'The best-known public health school. The full-time MPH packs 80 credits into 11 months and asks for prior health work experience.',
    tuition: 87480, coaSingle: 0, coaMarried: 0, stipend: 0, stipendMonths: 0, basis: 'Reported: 2026-27 full-time MPH tuition, five terms at $17,496', source: 'publichealth.jhu.edu cost of attendance' },
  { id: 'ou-mph', kind: 'mph', name: 'OU Public Health', short: 'OU MPH', program: 'MPH · 2 years · Oklahoma City (Oklahoma resident)', monogram: 'OU', accent: ['#841617', '#4A0C0D'], years: 2, residentOf: 'OK',
    vibe: 'The Hudson College of Public Health on the OU Health campus, with a dual MSW/MPH option.',
    tuition: 13058, coaSingle: 0, coaMarried: 0, stipend: 0, stipendMonths: 0, basis: 'Reported: OU Health 2026-27 MPH estimate, 23 credit hours a year at $432.50 resident plus fees ($30,005 non-resident)', source: 'financialservices.ouhsc.edu TF_AY2027 PHP' },

  /* ── Computing (MS in CS) ── */
  { id: 'stanford-mscs', kind: 'mscs', name: 'Stanford CS', short: 'Stanford MS CS', program: 'MS in Computer Science · 45 units', monogram: 'S', accent: ['#8C1515', '#4D0A0A'], years: 2,
    vibe: 'A professional MS in the middle of Silicon Valley. The degree does not include funding.',
    tuition: 58098, coaSingle: 0, coaMarried: 0, stipend: 0, stipendMonths: 0, basis: 'Est.: 5 quarters × $23,239 (2026-27 engineering rate, 11–18 units) over 2 years; the 45 units take 3 to 6 quarters', source: 'studentservices.stanford.edu 2026-27 graduate tuition' },
  { id: 'gt-mscs', kind: 'mscs', name: 'Georgia Tech CS', short: 'GT MS CS', program: 'MS in Computer Science · on campus (non-resident)', monogram: 'GT', accent: ['#003057', '#B3A369'], years: 2,
    vibe: 'A top-10 computing school at a public price. Its online OMSCS version costs $227 a credit hour and lets you keep working.',
    tuition: 33662, coaSingle: 0, coaMarried: 0, stipend: 0, stipendMonths: 0, basis: 'Reported: 2026-27 non-resident graduate rate $16,073 + $758 fees per semester', source: 'bursar.gatech.edu Fall 2026 rates' },
  { id: 'ou-mscs', kind: 'mscs', name: 'OU Computer Science', short: 'OU MS CS', program: 'MS in Computer Science · Norman (Oklahoma resident)', monogram: 'OU', accent: ['#841617', '#4A0C0D'], years: 2, residentOf: 'OK',
    vibe: 'The Gallogly College of Engineering’s MS. Research and teaching assistantships can waive tuition.',
    tuition: 8283, coaSingle: 0, coaMarried: 0, stipend: 0, stipendMonths: 0, basis: 'Est.: 30 credit hours × ($413.20 resident + $139 engineering fee), 2026-27 rates, over 2 years', source: 'ou.edu/bursar/tuition_fees' },

  /* ── Engineering (MS) ── */
  { id: 'stanford-mseng', kind: 'meng', name: 'Stanford Engineering', short: 'Stanford MS Eng.', program: 'MS in Mechanical or Electrical Eng. · 45 units', monogram: 'S', accent: ['#8C1515', '#4D0A0A'], years: 2,
    vibe: 'A professional engineering MS. Most students pay their own way; some find research assistantships.',
    tuition: 58098, coaSingle: 0, coaMarried: 0, stipend: 0, stipendMonths: 0, basis: 'Est.: 5 quarters × $23,239 (2026-27 engineering rate, 11–18 units) over 2 years', source: 'studentservices.stanford.edu 2026-27 graduate tuition' },
  { id: 'gt-mseng', kind: 'meng', name: 'Georgia Tech Engineering', short: 'GT MS Eng.', program: 'MS in Mechanical or Electrical Eng. (non-resident)', monogram: 'GT', accent: ['#003057', '#B3A369'], years: 2,
    vibe: 'Top-5 engineering programs at a public price, close to Atlanta’s aerospace, energy and manufacturing employers.',
    tuition: 33662, coaSingle: 0, coaMarried: 0, stipend: 0, stipendMonths: 0, basis: 'Reported: 2026-27 non-resident graduate rate $16,073 + $758 fees per semester', source: 'bursar.gatech.edu Fall 2026 rates' },
  { id: 'ou-mseng', kind: 'meng', name: 'OU Engineering', short: 'OU MS Eng.', program: 'MS in Mechanical or Electrical Eng. · Norman (Oklahoma resident)', monogram: 'OU', accent: ['#841617', '#4A0C0D'], years: 2, residentOf: 'OK',
    vibe: 'Gallogly College of Engineering master’s degrees, close to Oklahoma’s energy and aerospace employers. Assistantships can waive tuition.',
    tuition: 8283, coaSingle: 0, coaMarried: 0, stipend: 0, stipendMonths: 0, basis: 'Est.: 30 credit hours × ($413.20 resident + $139 engineering fee), 2026-27 rates, over 2 years', source: 'ou.edu/bursar/tuition_fees' },

  { id: 'yale', kind: 'law', name: 'Yale Law', short: 'Yale', program: 'J.D. · New Haven', monogram: 'Y', accent: ['#00356B', '#286DC0'],
    vibe: 'The smallest, most academic elite law school. No grades in 1L, and aid is entirely need-based.',
    tuition: 79318, coaSingle: 112962, coaMarried: 123198, stipend: 0, stipendMonths: 0, basis: 'Reported 2026-27: $40,909/term tuition & fees; married = + spouse on Yale Health ($14,000 vs $3,764)', source: 'law.yale.edu' },
  { id: 'harvard', kind: 'law', name: 'Harvard Law', short: 'Harvard', program: 'J.D. · Cambridge', monogram: 'H', accent: ['#A51C30', '#1E1E1E'],
    vibe: 'The largest top law school: huge clinic and alumni network, and one standard budget for married and single students.',
    tuition: 86344, coaSingle: 126650, coaMarried: 126650, stipend: 0, stipendMonths: 0, basis: 'Reported: 2026-27 standard budget ($84,400 tuition + fees); one budget for all students', source: 'hls.harvard.edu' },
  { id: 'stanford-law', kind: 'law', name: 'Stanford Law', short: 'SLS', program: 'J.D. · Palo Alto', monogram: 'SLS', accent: ['#8C1515', '#175E54'],
    vibe: 'Tech law, venture and IP at the center of Silicon Valley, in tiny classes on the quarter system.',
    tuition: 79779, coaSingle: 133932, coaMarried: 133932, stipend: 0, stipendMonths: 0, basis: 'Reported: 2026-27 standard single-student budget', source: 'law.stanford.edu' },
  { id: 'uchicago', kind: 'law', name: 'UChicago Law', short: 'Chicago', program: 'J.D. · Chicago', monogram: 'UC', accent: ['#800000', '#D6D6CE'],
    vibe: 'An intense, economics-minded culture that feeds federal clerkships and BigLaw. It offers merit scholarships.',
    tuition: 86856, coaSingle: 122034, coaMarried: 122034, stipend: 0, stipendMonths: 0, basis: 'Reported: 2026-27 entering 1L cost of attendance', source: 'law.uchicago.edu' },
  { id: 'columbia', kind: 'law', name: 'Columbia Law', short: 'Columbia', program: 'J.D. · New York', monogram: 'CL', accent: ['#1D4F91', '#9BCBEB'],
    vibe: "A corporate-law powerhouse in Manhattan with one of the highest BigLaw placement rates in the country.",
    tuition: 92194, coaSingle: 130724, coaMarried: 130724, stipend: 0, stipendMonths: 0, basis: 'Reported: 2026-27 tuition $88,996 + $3,198 mandatory fees; 9-month standard budget $130,724', source: 'law.columbia.edu J.D. tuition and fees' },
  { id: 'nyu', kind: 'law', name: 'NYU Law', short: 'NYU', program: 'J.D. · New York', monogram: 'NYU', accent: ['#57068C', '#8900E1'],
    vibe: 'Public interest and international law in Greenwich Village, with guaranteed summer public-interest funding.',
    tuition: 90638, coaSingle: 123308, coaMarried: 123308, stipend: 0, stipendMonths: 0, basis: 'Reported 2026-27 student expense budget', source: 'bulletins.nyu.edu' },
  { id: 'uva', kind: 'law', name: 'UVA Law', short: 'Virginia', program: 'J.D. · Charlottesville (non-resident)', monogram: 'UVA', accent: ['#232D4B', '#E57200'],
    vibe: 'A famously collegial top-10 school that sends graduates to BigLaw and clerkships nationwide.',
    tuition: 84900, coaSingle: 114420, coaMarried: 114420, stipend: 0, stipendMonths: 0, basis: 'Reported: 2026-27 non-resident tuition $80,244 + $4,656 fees; cost of attendance $114,420', source: 'law.virginia.edu; uvafinance.virginia.edu 2026-27 rates' },
  { id: 'duke', kind: 'law', name: 'Duke Law', short: 'Duke', program: 'J.D. · Durham', monogram: 'D', accent: ['#012169', '#00539B'],
    vibe: 'Top-tier outcomes with a lower cost of living. Strong in tech, IP and business law.',
    tuition: 85189, coaSingle: 117371, coaMarried: 117371, stipend: 0, stipendMonths: 0, basis: '2026-27 tuition $83,400 + fees (Duke Law budget page); living costs carried from Duke’s 2025-26 JD budget until the 2026-27 JD budget posts', source: 'law.duke.edu/internat/budget; law.duke.edu/apply/tuition' },
  { id: 'michigan-law', kind: 'law', name: 'Michigan Law', short: 'Michigan', program: 'J.D. · Ann Arbor (non-resident)', monogram: 'M', accent: ['#00274C', '#FFCB05'],
    vibe: 'A national law school in a college town. Its scholarships carry no grade conditions.',
    tuition: 83381, coaSingle: 111156, coaMarried: 111156, stipend: 0, stipendMonths: 0, basis: 'Reported: 2026-27 8-month non-resident cost of attendance ($41,419/semester tuition)', source: 'michigan.law.umich.edu' },
  { id: 'georgetown', kind: 'law', name: 'Georgetown Law', short: 'Georgetown', program: 'J.D. · Washington, D.C.', monogram: 'G', accent: ['#041E42', '#63666A'],
    vibe: 'The largest top law school, steps from Capitol Hill. Ideal for tech policy, privacy and government careers.',
    tuition: 87588, coaSingle: 118980, coaMarried: 118980, stipend: 0, stipendMonths: 0, basis: 'Reported: 2026-27 full-time JD cost of attendance', source: 'law.georgetown.edu' },
  { id: 'texas', kind: 'law', name: 'Texas Law', short: 'Texas', program: 'J.D. · Austin (non-resident)', monogram: 'TX', accent: ['#BF5700', '#333F48'],
    vibe: 'A top-20 school at a public price. Some scholarships let non-residents pay the resident rate.',
    tuition: 56822, coaSingle: 82485, coaMarried: 82485, stipend: 0, stipendMonths: 0, basis: 'Reported 2026-27 first-year non-resident COA', source: 'LSAC / law.utexas.edu' },
  { id: 'ou', kind: 'law', name: 'OU Law', short: 'OU', program: 'J.D. · Norman (out-of-state)', monogram: 'OU', accent: ['#841617', '#C9A66B'],
    vibe: 'Your home campus: the lowest sticker price here, a strong regional network and merit aid.',
    tuition: 42313, coaSingle: 67997, coaMarried: 67997, stipend: 0, stipendMonths: 0, basis: '2026-27: official +5% law increase on 2025-26 plus the new $350/semester resources fee; living budget carried over', source: 'ou.edu/sfc 2026-27 tuition increase' },
  { id: 'ou-res', kind: 'law', name: 'OU Law', short: 'OU', program: 'J.D. · Norman (Oklahoma resident)', monogram: 'OU', accent: ['#841617', '#4A0C0D'],
    vibe: 'Strong value for Oklahoma residents: in-state tuition, an IP Society and the ONE J tech-law journal, and well-known energy and Native American law programs.',
    tuition: 26964, coaSingle: 52648, coaMarried: 52648, stipend: 0, stipendMonths: 0, basis: '2026-27 resident: official +5% law increase plus the new $350/semester fee; living budget same as non-resident', source: 'ou.edu/sfc 2026-27 tuition increase' },
];

export interface Career { id: string; kind: Kind; label: string; salary: number; note: string; pslf?: boolean }
export const CAREERS: Career[] = [
  { id: 'bigtech-ms', kind: 'ms', label: 'Big Tech UX Research', salary: 200000, note: 'Levels.fyi median total comp, UX Researcher (competitive with a master’s)' },
  { id: 'industry-ms', kind: 'ms', label: 'Industry UX', salary: 147028, note: 'Indeed average base salary, UX researcher' },
  { id: 'entry-ms', kind: 'ms', label: 'Entry-level UX', salary: 94447, note: 'Payscale average UX researcher base salary, 2026' },
  { id: 'bigtech', kind: 'phd', label: 'Big Tech UX Research', salary: 200000, note: 'Levels.fyi median total comp, UX Researcher' },
  { id: 'industry', kind: 'phd', label: 'Industry UX', salary: 147028, note: 'Indeed average base salary, UX researcher' },
  { id: 'mba-us', kind: 'mba', label: 'Corporate role · U.S. MBA hire', salary: 120000, note: 'GMAC 2026 Corporate Recruiters Survey: projected median U.S. starting salary for MBA graduates' },
  { id: 'mba-top', kind: 'mba', label: 'Consulting · Finance (top-school MBA)', salary: 185000, note: 'Wharton Class of 2025 median base salary; most MBA programs report far less' },
  { id: 'np', kind: 'msn', label: 'Nurse practitioner', salary: 117990, note: 'BLS May 2025, nurse practitioners: 25th percentile used as starting pay (median $132,300)' },
  { id: 'health-manager', kind: 'msn', label: 'Nurse leader · Health services manager', salary: 88560, note: 'BLS May 2024, medical and health services managers: 25th percentile (median $117,960); usually needs management experience' },
  { id: 'teacher', kind: 'med', label: 'High school teacher · PSLF', salary: 59980, note: 'BLS May 2025, secondary school teachers: 25th percentile (median $72,040). Many districts pay more with a master’s', pslf: true },
  { id: 'instr-coord', kind: 'med', label: 'Instructional coordinator · Curriculum', salary: 60780, note: 'BLS May 2025, instructional coordinators: 25th percentile (median $77,440); usually needs teaching experience' },
  { id: 'artist', kind: 'mfa', label: 'Working artist · Illustrator', salary: 37565, note: 'BLS May 2025, fine artists: 25th percentile ($18.06/hour; median $55,490). Many artists are self-employed and not counted' },
  { id: 'art-director', kind: 'mfa', label: 'Art director', salary: 82480, note: 'BLS May 2025, art directors: 25th percentile (median $114,850); usually needs years of design work first' },
  { id: 'sw-health', kind: 'msw', label: 'Healthcare social worker', salary: 56710, note: 'BLS May 2025, healthcare social workers: 25th percentile (median $67,880)' },
  { id: 'sw-child', kind: 'msw', label: 'Child & family social worker · PSLF', salary: 48270, note: 'BLS May 2025, child, family and school social workers: 25th percentile (median $59,550); most work for government', pslf: true },
  { id: 'epi', kind: 'mph', label: 'Epidemiologist · PSLF', salary: 71090, note: 'BLS May 2025, epidemiologists: 25th percentile (median $87,220); most work for state and local health departments', pslf: true },
  { id: 'health-ed', kind: 'mph', label: 'Health education specialist', salary: 49880, note: 'BLS May 2024, health education specialists: 25th percentile (median $63,000)' },
  { id: 'swe', kind: 'mscs', label: 'Software developer', salary: 105210, note: 'BLS May 2025, software developers: 25th percentile (median $135,980)' },
  { id: 'mech-eng', kind: 'meng', label: 'Mechanical engineer', salary: 84130, note: 'BLS May 2025, mechanical engineers: 25th percentile (median $104,110)' },
  { id: 'elec-eng', kind: 'meng', label: 'Electrical engineer', salary: 92830, note: 'BLS May 2025, electrical engineers: 25th percentile (median $120,630)' },
  { id: 'civil-eng', kind: 'meng', label: 'Civil engineer', salary: 79930, note: 'BLS May 2025, civil engineers: 25th percentile ($38.43/hour; median $100,840)' },

  { id: 'biglaw', kind: 'law', label: 'BigLaw · Corporate · Cravath 2027', salary: 235000, note: 'Top first-year scale set in 2026' },
  { id: 'midlaw', kind: 'law', label: 'Mid-Law', salary: 155000, note: 'NALP median private-practice salary, Class of 2025' },
  { id: 'inhouse', kind: 'law', label: 'Corporate in-house · Business', salary: 100000, note: 'NALP Class of 2025 median for business jobs ($85K–127K middle half)' },
  { id: 'iptech', kind: 'law', label: 'IP · Entertainment · Tech', salary: 100000, note: 'NALP national median salary for employed Class of 2025 law graduates; regional media, IP and tech roles' },
  { id: 'smallfirm', kind: 'law', label: 'Small firm · Solo', salary: 84000, note: 'NALP Class of 2025 median at firms of 1–10 lawyers; varies widely' },
  { id: 'government', kind: 'law', label: 'Government attorney · PSLF', salary: 81000, note: 'NALP Class of 2025 median for government jobs ($72K–90K middle half)', pslf: true },
  { id: 'prosecutor', kind: 'law', label: 'Criminal · Prosecutor · PSLF', salary: 81000, note: 'NALP Class of 2025 government median, which includes prosecutors. NALP has no separate national prosecutor figure (too few responses in its 2023 survey)', pslf: true },
  { id: 'defender', kind: 'law', label: 'Criminal · Public defender · PSLF', salary: 69600, note: 'NALP Public Service Attorney Salary Survey (latest, 2023), entry-level public defenders', pslf: true },
  { id: 'clerk', kind: 'law', label: 'Judicial clerkship · PSLF', salary: 72533, note: 'NALP Class of 2025 median for judicial clerks; usually 1–2 years, then most move to a firm or government', pslf: true },
  { id: 'jag', kind: 'law', label: 'Military JAG · PSLF', salary: 80000, note: 'Estimate: 2026 O-2 basic pay is $4,782/month ($57,384/yr, DFAS); tax-free housing and food allowances bring the total near $80K', pslf: true },
  { id: 'pslf', kind: 'law', label: 'Public Interest · PSLF', salary: 75000, note: 'NALP Class of 2025 median for public interest jobs', pslf: true },
  { id: 'family', kind: 'law', label: 'Family · Child welfare · Social work · PSLF', salary: 64200, note: 'NALP Public Service Attorney Salary Survey (latest, 2023): entry-level civil legal services lawyers, the lowest-paid public service path', pslf: true },
  { id: 'professor', kind: 'law', label: 'Law professor', salary: 114312, note: 'Salary.com national median for assistant law professors (Dec 2026); top schools pay more. Few JD/PhDs land one; otherwise pick a practice salary.' },
];

export type FellowshipId = 'none' | 'nsf' | 'khs' | 'soros' | 'tillman';
export interface Fellowship { id: FellowshipId; label: string; amount: string; eligibility: string; deadline: string; detail: string }
export const FELLOWSHIPS: Fellowship[] = [
  { id: 'nsf', label: 'NSF GRFP', amount: '$37,000/yr × 3 yrs', eligibility: 'U.S. citizens/permanent residents in research degrees (Ph.D.)', deadline: 'Oct 20, 2026 (CISE, Social Sciences); every October', detail: '5-year fellowship with 3 funded years plus a cost-of-education allowance paid to your school.' },
  { id: 'khs', label: 'Knight-Hennessy', amount: 'Full tuition + living stipend', eligibility: 'Stanford graduate programs only (incl. J.D. and Ph.D.); bachelor’s earned 2020 or later', deadline: 'Oct 6, 2026, 1 pm PT (2027 cohort)', detail: 'Fully endowed leadership program at Stanford. A separate Stanford program application is due by Dec 1.' },
  { id: 'soros', label: 'Paul & Daisy Soros', amount: 'Up to $90,000 over 2 yrs', eligibility: 'Immigrants and children of immigrants, any graduate field', deadline: 'Oct 29, 2026, 2 pm ET (2027 cohort)', detail: '30 fellows per year. Modeled as a $25K/yr stipend plus half of tuition (max $20K/yr) for 2 years.' },
  { id: 'tillman', label: 'Tillman Scholars', amount: '~$10,000/yr average', eligibility: 'Service members, veterans and military spouses', deadline: 'Feb 1, 2027 (opens Dec 1, 2026)', detail: 'About 60 scholars per year. Covers tuition, books and living costs.' },
];

export const LOAN_RULES = {
  lawAnnual: 50000, lawAggregate: 200000,
  phdAnnual: 20500, phdAggregate: 100000,
  lifetime: 257500, fedRate: 0.0807, fee: 0.01057,
};

export const ASSUME = {
  growth: 0.04, // yearly cost & stipend growth
  privRate: 0.095, // private loan rate (estimate)
  raise: 0.05, // yearly raise after graduation
  term: 10, // standard repayment years
  postGradLiving: 55000, // household living cost after graduation (single)
  marriedLivingExtra: 15000, // added household living cost when married
  spouseShare: 0.3, // share of spouse income that goes to shared costs
  summer1L: 7560, // Stanford public-interest summer grant (1L)
  summer2LFirm: 45192, // 10 weeks at the $235K first-year scale
  summer2LPI: 8560,
  livingGrowth: 0.03, // yearly living-cost growth after graduation (long-run inflation estimate)
  lateRaise: 0.03, // yearly raise after 10 working years
  matchRate: 0.04, // typical employer 401(k) match (estimate)
  k401Limit: 25500, // 2027 employee 401(k) limit (IRS)
  frugalLiving: 40000, // 'live like a student' living cost
  spendShare: 0.9, // after school, spending is capped at 90% of take-home pay after loans (estimate)
  minLiving: 30000, // bare-bones single living budget floor (estimate)
  defaultReturn: 0.07,
  jdphdStipend: 32000, // funded media & communication Ph.D. stipend after the J.D. years (estimate)
  llmTuition: 35000, // one-year LL.M. tuition (estimate)
  sjdTuition: 20000, // S.J.D. tuition per year, partly funded (estimate)
};

export type AccelId = 'phdIntern' | 'msIntern' | 'law1L' | 'freelance' | 'signon' | 'k401' | 'frugal';
export interface Accelerator { id: AccelId; label: string; kinds: Kind[]; value: number; when: string; detail: string; source: string }
export const ACCELERATORS: Accelerator[] = [
  { id: 'phdIntern', label: 'Big Tech Ph.D. research internships', kinds: ['phd'], value: 33000, when: 'Summers after Ph.D. years 1, 2 and 3',
    detail: '3 months at about $11,000/month. Google paid Ph.D. interns $12,501/month in summer 2026; Meta posts $7,650–12,134/month. Replaces 3 months of a 12-month stipend.', source: 'Levels.fyi; Meta job postings' },
  { id: 'msIntern', label: 'Summer UX / product design internship', kinds: ['ms'], value: 18834, when: 'Summer between master’s years 1 and 2',
    detail: '3 months at the $6,278/month U.S. average for UX design interns. Big Tech pays more: Google lists $84K–112K a year for UX engineering interns.', source: 'Salary.com (May 2026); Google posting' },
  { id: 'law1L', label: '1L summer at a big firm', kinds: ['law'], value: 45192, when: 'Summer after 1L',
    detail: 'Some BigLaw firms hire 1Ls through diversity and early-talent programs, paying the $235K scale (about $4,519/week). Replaces the $7,560 public-interest summer.', source: 'Milbank $235K scale, June 2026' },
  { id: 'freelance', label: 'Freelance or part-time work', kinds: ['phd', 'ms', 'law', ...MASTER_KINDS], value: 15000, when: 'Every school year',
    detail: 'Video editing, motion design, brand content and social campaigns: about $15K a year on top of the side-income slider. Check your program’s rules on outside work first.', source: 'Estimate' },
  { id: 'signon', label: 'Negotiate a sign-on bonus', kinds: ['phd'], value: 30000, when: 'First job',
    detail: 'Levels.fyi reports a $30,000 median sign-on bonus for Meta research scientists. Ph.D. hires have the most leverage.', source: 'Levels.fyi (Meta research scientist)' },
  { id: 'k401', label: 'Max your 401(k) + employer match', kinds: ['phd', 'ms', 'law', ...MASTER_KINDS], value: 25500, when: 'Every working year',
    detail: 'Contribute the 2027 limit of $25,500 before tax. The model adds a 4% employer match and the tax you save.', source: 'IRS IR-2026-136; match is an estimate' },
  { id: 'frugal', label: 'Live like a student for 3 more years', kinds: ['phd', 'ms', 'law', ...MASTER_KINDS], value: 40000, when: 'First 3 working years',
    detail: 'Keep spending at $40K instead of $55K (roommates, an older car) for three years and invest the difference.', source: 'Model assumption' },
];

export interface RoadStep { when: string; job: string; pay: string; why: string }
export const ROADMAP: Record<Kind, RoadStep[]> = {
  mba: [
    { when: 'Before applying', job: 'Two to five years of full-time work', pay: 'Your salary', why: 'Top MBA programs expect real work experience; it shapes your essays and your network.' },
    { when: 'MBA year 1', job: 'Recruit for a summer internship in consulting, finance or tech', pay: 'Internship pay', why: 'Most post-MBA offers come from the summer internship.' },
    { when: 'Summer', job: 'MBA summer associate or intern', pay: 'Paid', why: 'A return offer can settle your job before year 2 starts.' },
    { when: 'Graduation', job: 'Consultant, finance associate or product manager', pay: '$120K U.S. median · $185K Wharton median', why: 'Pay depends heavily on the school and the field you pick.' },
  ],
  msn: [
    { when: 'Before applying', job: 'Work as a registered nurse', pay: 'RN pay', why: 'NP programs require a BSN and RN license, and many want clinical experience.' },
    { when: 'School years', job: 'Keep working part-time as an RN if your program allows', pay: 'Hourly', why: 'Cuts how much you borrow.' },
    { when: 'Clinical rotations', job: 'Supervised NP clinical hours (Duke: 784, OU: 1,216)', pay: 'Unpaid', why: 'Rotations become job leads.' },
    { when: 'Graduation', job: 'Pass the national NP certification exam, then start as a nurse practitioner', pay: '$118K starting estimate · $132K median', why: 'Clinics and hospitals across the country are hiring NPs.' },
  ],
  med: [
    { when: 'Before or during', job: 'Teach on a certificate or alternative license', pay: 'Teacher pay', why: 'Many M.Ed. students teach while they study, and some districts help pay.' },
    { when: 'School years', job: 'Coursework, often evenings or summers', pay: 'Keep your salary', why: 'Studying part-time while teaching avoids losing a year of pay.' },
    { when: 'After the degree', job: 'Move up your district’s master’s pay lane', pay: 'Varies by district', why: 'Check your district’s salary schedule before you enroll.' },
    { when: 'Later', job: 'Instructional coach, curriculum lead or principal', pay: '$61K starting estimate for coordinators', why: 'Leadership roles usually need teaching years first.' },
  ],
  mfa: [
    { when: 'Before applying', job: 'Build a strong portfolio', pay: 'Freelance', why: 'MFA admission and funding depend on your work, not your grades.' },
    { when: 'MFA years', job: 'Teaching assistantship if offered', pay: 'Stipend or tuition waiver', why: 'Funded MFAs remove most of the debt risk.' },
    { when: 'Thesis year', job: 'Graduate exhibition and gallery or studio contacts', pay: '—', why: 'Your thesis show is your launch.' },
    { when: 'After', job: 'Adjunct teaching, design or studio work, or your own practice', pay: '$38K starting estimate for artists', why: 'Art careers vary widely; plan for side income.' },
  ],
  msw: [
    { when: 'Before applying', job: 'Volunteer or work in a social service agency', pay: 'Varies', why: 'Experience strengthens your application and tells you which field fits.' },
    { when: 'MSW years', job: 'Field placements (900 hours at OU)', pay: 'Usually unpaid', why: 'Placements often turn into job offers.' },
    { when: 'Graduation', job: 'Social worker in a hospital, school, agency or government', pay: '$48K–57K starting estimates', why: 'Government and nonprofit jobs qualify for PSLF.' },
    { when: 'About 2 years later', job: 'Clinical license (LCSW) after supervised practice', pay: 'Higher', why: 'A clinical license opens therapy and private practice work.' },
  ],
  mph: [
    { when: 'Before applying', job: 'Health-related work (Hopkins asks for 2 years of health experience)', pay: 'Varies', why: 'Many MPH programs want some experience first.' },
    { when: 'MPH years', job: 'Practicum at a health department or nonprofit', pay: 'Sometimes paid', why: 'Public health hiring leans on practicum contacts.' },
    { when: 'Graduation', job: 'Epidemiologist, health educator or program analyst', pay: '$50K–71K starting estimates', why: 'State and local health departments are the largest employers.' },
    { when: 'Later', job: 'Program director or health services manager', pay: 'Higher', why: 'Management usually needs a few years of experience.' },
  ],
  mscs: [
    { when: 'Now', job: 'Internships and projects while you finish your bachelor’s', pay: 'Paid internships', why: 'Many CS jobs hire on skills, with or without a master’s.' },
    { when: 'MS years', job: 'Research or teaching assistantship if offered', pay: 'Stipend or tuition waiver', why: 'Assistantships can cut the cost to near zero.' },
    { when: 'Summer', job: 'Software engineering internship', pay: 'Paid', why: 'The main route to a full-time offer.' },
    { when: 'Graduation', job: 'Software developer or machine learning engineer', pay: '$105K starting estimate · $136K median', why: 'Compare against what you would earn starting now with a bachelor’s.' },
  ],
  meng: [
    { when: 'Now', job: 'Co-op or internship while you finish your bachelor’s', pay: 'Paid', why: 'Engineering employers hire bachelor’s graduates directly.' },
    { when: 'MS years', job: 'Research assistantship if offered', pay: 'Stipend or tuition waiver', why: 'Funded master’s degrees pay off fastest.' },
    { when: 'Graduation', job: 'Mechanical, electrical or civil engineer', pay: '$80K–93K starting estimates', why: 'A master’s helps most in specialized or research roles.' },
    { when: 'About 4 years in', job: 'Professional Engineer (PE) license', pay: 'Higher', why: 'A PE matters most in civil and power engineering.' },
  ],
  phd: [
    { when: 'Now → Fall 2027', job: 'Undergrad research assistant or UX research project at your school', pay: 'Often paid hourly', why: 'Research experience is the #1 factor in Ph.D. admissions.' },
    { when: 'Ph.D. year 1', job: 'Research assistant in your advisor’s lab', pay: 'Your stipend', why: 'Publish early. Papers get you internships.' },
    { when: 'Summers 1–3', job: 'Ph.D. research intern at Google, Meta, Microsoft, Adobe or Apple', pay: '$7.6K–12.5K/month', why: 'Interns often get return offers, which can skip the job hunt.' },
    { when: 'Final year', job: 'Go on the market: UX Researcher / Research Scientist', pay: '$178K (Google L3 research scientist) – $200K+ total comp', why: 'Negotiate. Sign-on bonuses of around $30K are common.' },
  ],
  ms: [
    { when: 'Now → Fall 2027', job: 'Build a UX case-study portfolio from class and side projects', pay: 'Freelance', why: 'Master’s programs and internships hire on portfolios.' },
    { when: 'Master’s year 1', job: 'Freelance design, video or research gigs', pay: '$15K+ a year possible', why: 'Cuts how much you borrow.' },
    { when: 'Summer', job: 'UX design or research intern (Google, Amazon, TikTok, Adobe)', pay: '$30–76/hour', why: 'The single biggest predictor of a full-time offer.' },
    { when: 'Graduation', job: 'UX Researcher / Product Designer', pay: '$96K entry · $147K average · $200K Big Tech', why: 'Big Tech pay doubles your saving rate.' },
  ],
  law: [
    { when: 'Now → LSAT', job: 'Paralegal, legal tech or a marketing role at a firm', pay: 'Varies', why: 'A strong LSAT is what wins scholarships, the biggest lever on debt.' },
    { when: '1L summer', job: 'BigLaw 1L program, or funded public interest', pay: '$45K (firm) or $7.6K (public interest)', why: 'Early firm ties make 2L hiring easier.' },
    { when: '2L summer', job: 'Summer associate at a big firm', pay: '≈ $4,519/week', why: 'Most BigLaw jobs come from 2L summer offers.' },
    { when: 'Graduation', job: 'First-year associate', pay: '$235K scale + special bonuses ($6K in 2026)', why: 'Live on less than half your pay and debt is gone in about 3 years.' },
  ],
};

/* ── Career and path details for onboarding and Adjust ── */
export interface JobLink { label: string; url: string }
export interface CareerInfo { short: string; what: string; employers: string[]; roles: string[]; links: JobLink[] }
const li = (q: string): JobLink => ({ label: 'LinkedIn jobs', url: `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(q)}` });
const indeed = (q: string): JobLink => ({ label: 'Indeed', url: `https://www.indeed.com/jobs?q=${encodeURIComponent(q)}` });
const NALP: JobLink = { label: 'NALP firm directory', url: 'https://www.nalpdirectory.com' };
export const CAREER_INFO: Record<string, CareerInfo> = {
  'mba-top': { short: 'Consulting · Finance', what: 'Strategy consulting, investment banking and private equity jobs that recruit mostly from top MBA programs.', employers: ['McKinsey', 'BCG', 'Bain', 'Goldman Sachs', 'J.P. Morgan'], roles: ['Associate consultant', 'Investment banking associate', 'Private equity associate'], links: [li('MBA associate consultant'), indeed('MBA associate')] },
  'mba-us': { short: 'Corporate MBA role', what: 'Management, marketing, operations and product roles at companies of every size.', employers: ['Fortune 500 companies', 'Regional banks', 'Energy companies', 'Health systems'], roles: ['Product manager', 'Brand manager', 'Operations manager', 'Financial analyst'], links: [li('MBA product manager'), indeed('MBA manager')] },
  np: { short: 'Nurse practitioner', what: 'Diagnose and treat patients, order tests and prescribe medicine, alone or with physicians. The scope depends on the state.', employers: ['Primary care clinics', 'Hospitals', 'Urgent care', 'Community health centers'], roles: ['Family nurse practitioner', 'Psychiatric NP', 'Acute care NP'], links: [li('family nurse practitioner'), indeed('nurse practitioner')] },
  'health-manager': { short: 'Health services manager', what: 'Run clinical departments, practices or care programs.', employers: ['Hospitals', 'Physician groups', 'Nursing facilities', 'Health departments'], roles: ['Nurse manager', 'Clinical director', 'Practice administrator'], links: [li('nurse manager'), indeed('health services manager')] },
  teacher: { short: 'Teacher', what: 'Teach a subject in a middle or high school. Public school jobs count toward PSLF.', employers: ['Public school districts', 'Charter schools', 'Private schools'], roles: ['High school teacher', 'Middle school teacher', 'Special education teacher'], links: [li('high school teacher'), indeed('teacher')] },
  'instr-coord': { short: 'Curriculum & instruction', what: 'Design curriculum, coach teachers and measure what students learn.', employers: ['School districts', 'State education departments', 'Ed-tech companies'], roles: ['Instructional coach', 'Curriculum specialist', 'Learning designer'], links: [li('instructional coordinator'), indeed('curriculum specialist')] },
  'art-director': { short: 'Art director', what: 'Lead the visual style of campaigns, publications, films or products.', employers: ['Ad agencies', 'Publishers', 'Studios', 'In-house brand teams'], roles: ['Art director', 'Creative director', 'Design lead'], links: [li('art director'), indeed('art director')] },
  artist: { short: 'Working artist', what: 'Make and sell your own work, illustrate, take commissions and often teach.', employers: ['Self-employed', 'Galleries', 'Publishers', 'Colleges (adjunct)'], roles: ['Illustrator', 'Studio artist', 'Adjunct art instructor'], links: [li('illustrator'), indeed('adjunct art instructor')] },
  'sw-health': { short: 'Healthcare social work', what: 'Help patients and families cope with illness, plan discharges and find services.', employers: ['Hospitals', 'Hospice', 'Clinics', 'Nursing facilities'], roles: ['Medical social worker', 'Hospice social worker', 'Case manager'], links: [li('medical social worker'), indeed('healthcare social worker')] },
  'sw-child': { short: 'Child & family social work', what: 'Protect children, support families and work with schools. Government jobs qualify for PSLF.', employers: ['State child welfare agencies', 'School districts', 'Nonprofits'], roles: ['Child welfare specialist', 'School social worker', 'Family caseworker'], links: [li('school social worker'), indeed('child welfare social worker')] },
  epi: { short: 'Epidemiologist', what: 'Track diseases, run studies and turn health data into policy.', employers: ['State and local health departments', 'CDC', 'Hospitals', 'Research universities'], roles: ['Epidemiologist', 'Disease surveillance analyst', 'Research associate'], links: [li('epidemiologist'), indeed('epidemiologist')] },
  'health-ed': { short: 'Health educator', what: 'Plan and run programs that help communities live healthier lives.', employers: ['Health departments', 'Hospitals', 'Nonprofits', 'Tribal health programs'], roles: ['Health educator', 'Community health program coordinator'], links: [li('health educator'), indeed('health education specialist')] },
  swe: { short: 'Software developer', what: 'Design and build software, from apps to infrastructure and machine learning systems.', employers: ['Tech companies', 'Banks', 'Health systems', 'Government'], roles: ['Software engineer', 'Machine learning engineer', 'Backend developer'], links: [li('software engineer'), indeed('software developer')] },
  'mech-eng': { short: 'Mechanical engineer', what: 'Design machines, engines, HVAC systems and products.', employers: ['Aerospace', 'Energy', 'Manufacturing', 'Automotive'], roles: ['Design engineer', 'Mechanical engineer', 'Test engineer'], links: [li('mechanical engineer'), indeed('mechanical engineer')] },
  'elec-eng': { short: 'Electrical engineer', what: 'Design power systems, electronics and controls.', employers: ['Utilities', 'Aerospace and defense', 'Semiconductors', 'Consulting firms'], roles: ['Electrical engineer', 'Power systems engineer', 'Controls engineer'], links: [li('electrical engineer'), indeed('electrical engineer')] },
  'civil-eng': { short: 'Civil engineer', what: 'Plan and build roads, bridges, water systems and buildings.', employers: ['Engineering firms', 'State transportation departments', 'Cities', 'Contractors'], roles: ['Civil engineer', 'Structural engineer', 'Transportation engineer'], links: [li('civil engineer'), indeed('civil engineer')] },
  biglaw: {
    short: 'BigLaw',
    what: 'The largest U.S. law firms, often 500+ lawyers. They pay the “Cravath scale,” the top first-year salary, in return for long hours, often about 2,000 billed hours a year.',
    employers: ['Cravath', 'Skadden', 'Latham & Watkins', 'Kirkland & Ellis', 'Paul, Weiss', 'Davis Polk'],
    roles: ['2L summer associate', 'First-year associate', 'IP & tech transactions associate'],
    links: [NALP, li('law firm associate'), indeed('first year associate attorney')],
  },
  midlaw: {
    short: 'Mid-Law',
    what: 'Regional and mid-size firms, roughly 50–500 lawyers. Lower pay than BigLaw, usually saner hours, and hands-on work sooner.',
    employers: ['Regional full-service firms', 'Mid-size litigation firms', 'Boutique IP and tax firms'],
    roles: ['Associate attorney', 'Litigation associate', 'Business & IP associate'],
    links: [NALP, li('associate attorney'), indeed('associate attorney')],
  },
  pslf: {
    short: 'Public interest',
    what: 'Legal aid, public defenders, government and nonprofits. Pay is lower, but Public Service Loan Forgiveness cancels what’s left of federal loans after 120 qualifying payments (10 years).',
    employers: ['Legal aid societies', 'State public defender systems', 'U.S. Department of Justice', 'Native American Rights Fund', 'ACLU', 'Tribal nations’ legal departments'],
    roles: ['Staff attorney', 'Assistant public defender', 'Assistant district attorney', 'DOJ Honors Program attorney'],
    links: [{ label: 'PSJD public service jobs', url: 'https://www.psjd.org' }, { label: 'USAJOBS attorney', url: 'https://www.usajobs.gov/search/results/?k=attorney' }, { label: 'Equal Justice Works', url: 'https://www.equaljusticeworks.org' }],
  },
  inhouse: {
    short: 'In-house',
    what: 'Lawyer inside a company instead of a firm: contracts, deals, compliance, employment and privacy. Most companies hire after 2–4 years at a firm, but some hire new grads.',
    employers: ['Walmart', 'Amazon', 'JPMorgan Chase', 'Pfizer', 'Netflix', 'Energy and tech companies'],
    roles: ['Associate general counsel', 'Contracts counsel', 'Compliance counsel', 'Privacy counsel'],
    links: [li('corporate counsel'), indeed('in-house counsel'), NALP],
  },
  smallfirm: {
    short: 'Small firm',
    what: 'Firms of 1–50 lawyers, or your own practice. Personal injury, family, criminal defense, estates, real estate, immigration and small business. Pay varies most here, and you meet clients from day one.',
    employers: ['Local and regional firms', 'Your own solo practice'],
    roles: ['Associate attorney', 'Personal injury associate', 'Criminal defense attorney', 'Estate planning attorney'],
    links: [li('associate attorney'), indeed('associate attorney small firm'), { label: 'ABA job board', url: 'https://www.americanbar.org/careercenter/' }],
  },
  government: {
    short: 'Government',
    what: 'Attorneys for federal, state, city and tribal governments: agencies, attorney general offices, regulators and county counsel. Qualifies for Public Service Loan Forgiveness.',
    employers: ['U.S. Department of Justice', 'State attorney general offices', 'SEC', 'EPA', 'City and county attorney offices', 'Tribal nations'],
    roles: ['DOJ Honors Program attorney', 'Assistant attorney general', 'Agency counsel', 'Regulatory attorney'],
    links: [{ label: 'USAJOBS attorney', url: 'https://www.usajobs.gov/search/results/?k=attorney' }, { label: 'DOJ Honors Program', url: 'https://www.justice.gov/legal-careers' }, li('government attorney')],
  },
  prosecutor: {
    short: 'Prosecutor',
    what: 'Criminal law for the state: charging and trying cases for a district attorney, attorney general or U.S. Attorney’s office. Heavy courtroom time early. Qualifies for PSLF.',
    employers: ['County district attorney offices', 'U.S. Attorney’s Offices', 'State attorney general offices', 'City prosecutor offices'],
    roles: ['Assistant district attorney', 'Assistant U.S. attorney', 'Juvenile prosecutor'],
    links: [li('assistant district attorney'), indeed('assistant district attorney'), { label: 'USAJOBS', url: 'https://www.usajobs.gov/search/results/?k=assistant%20united%20states%20attorney' }],
  },
  defender: {
    short: 'Public defender',
    what: 'Criminal defense for people who can’t afford a lawyer. Large caseloads, lots of trial work and meaningful impact. Qualifies for PSLF.',
    employers: ['State and county public defender offices', 'Federal Public Defender offices', 'Innocence projects'],
    roles: ['Assistant public defender', 'Appellate defender', 'Federal defender'],
    links: [{ label: 'PSJD public service jobs', url: 'https://www.psjd.org' }, li('public defender'), indeed('public defender')],
  },
  clerk: {
    short: 'Judicial clerk',
    what: 'One or two years working for a judge: researching and drafting opinions. Highly valued by firms and government; many firms pay clerkship bonuses when you join.',
    employers: ['U.S. Courts of Appeals', 'U.S. District Courts', 'State supreme courts', 'State appellate and trial courts'],
    roles: ['Federal law clerk', 'State appellate clerk', 'Trial court clerk'],
    links: [{ label: 'OSCAR clerkship portal', url: 'https://oscar.uscourts.gov' }, li('judicial law clerk')],
  },
  jag: {
    short: 'Military JAG',
    what: 'Lawyer and officer in the Army, Navy, Air Force, Marines or Coast Guard: criminal trials, legal help for service members, and international and national security law. Some branches add student loan repayment.',
    employers: ['Army JAG Corps', 'Navy JAG Corps', 'Air Force JAG Corps', 'Marine Corps', 'Coast Guard'],
    roles: ['Trial counsel', 'Defense counsel', 'Legal assistance attorney', 'Operational law attorney'],
    links: [{ label: 'Navy JAG careers', url: 'https://www.jag.navy.mil/careers/lawyers/' }, { label: 'Army JAG', url: 'https://www.goarmy.com/careers-and-jobs/specialty-careers/law' }, li('JAG attorney')],
  },
  family: {
    short: 'Family & social work',
    what: 'Law that sits next to social work: child welfare, foster care, domestic violence, guardianship, housing and benefits. Common at legal aid groups and county agencies, and a natural fit with a JD/MSW. Qualifies for PSLF.',
    employers: ['Legal aid societies', 'State child welfare agencies', 'Court Appointed Special Advocates (CASA)', 'YWCA', 'Children’s law centers'],
    roles: ['Child welfare attorney', 'Guardian ad litem', 'Domestic violence staff attorney', 'Housing and benefits attorney'],
    links: [{ label: 'PSJD public service jobs', url: 'https://www.psjd.org' }, li('child welfare attorney'), indeed('legal aid attorney')],
  },
  iptech: {
    short: 'IP & Entertainment',
    what: 'Protecting and licensing creative work and technology: copyright, trademarks, music and film deals, platforms and privacy. A natural fit for media, design and computer science majors.',
    employers: ['Disney', 'Netflix', 'Universal Music Group', 'Warner Bros. Discovery', 'Spotify', 'Google'],
    roles: ['Entertainment attorney', 'Trademark & copyright associate', 'Licensing & clearance counsel', 'Product & privacy counsel'],
    links: [li('entertainment attorney'), indeed('intellectual property attorney'), NALP],
  },
  professor: {
    short: 'Law professor',
    what: 'Teaching and writing legal scholarship. Most new professors are hired through the AALS hiring process after a clerkship, a teaching fellowship or a PhD, plus published articles.',
    employers: ['Law schools nationwide', 'Teaching fellowships (VAPs)', 'Legal writing programs'],
    roles: ['Visiting assistant professor', 'Legal writing professor', 'Tenure-track assistant professor'],
    links: [{ label: 'AALS faculty hiring', url: 'https://www.aals.org' }, { label: 'HigherEdJobs', url: 'https://www.higheredjobs.com' }, li('law professor')],
  },
  bigtech: {
    short: 'Big Tech UX',
    what: 'UX research inside the largest tech companies: studying how people use products and shaping what gets built. A Ph.D. opens research-scientist tracks.',
    employers: ['Google', 'Meta', 'Apple', 'Microsoft', 'Amazon', 'Netflix'],
    roles: ['UX researcher', 'Quantitative UX researcher', 'Research scientist (HCI)'],
    links: [li('UX researcher'), indeed('UX researcher')],
  },
  industry: {
    short: 'Industry UX',
    what: 'UX research and design at banks, health, retail and software companies, startups and design agencies.',
    employers: ['Capital One', 'Salesforce', 'Adobe', 'Intuit', 'Figma', 'IDEO'],
    roles: ['UX researcher', 'Design researcher', 'Product designer'],
    links: [li('UX research'), indeed('UX research')],
  },
  'entry-ms': {
    short: 'Entry UX',
    what: 'A first UX job: junior research or design roles, often through an internship that turns into an offer.',
    employers: ['Design agencies', 'Startups', 'In-house teams at banks and retailers'],
    roles: ['Associate UX researcher', 'UX designer I', 'UX research intern'],
    links: [li('associate UX researcher'), indeed('junior UX designer')],
  },
};
CAREER_INFO['bigtech-ms'] = CAREER_INFO.bigtech;
CAREER_INFO['industry-ms'] = CAREER_INFO.industry;

export const TRACK_INFO: Record<Track, { short: string; years: string; what: string }> = {
  jd: { short: 'JD', years: '3 yrs', what: 'The Juris Doctor: the 3-year degree every U.S. lawyer needs before taking the bar exam.' },
  jdm: { short: 'JD + HCI', years: '4 yrs', what: 'A JD plus a master’s in HCI, finished in about 4 years by sharing credits where the schools allow it.' },
  jdmba: { short: 'JD/MBA', years: '4 yrs', what: 'Law plus business (MBA) in 4 years instead of 5. For corporate law, in-house counsel, deals and running a company. Offered at most law schools, including OU.' },
  jdmsw: { short: 'JD/MSW', years: '4 yrs', what: 'Law plus social work (MSW). For child welfare, family, juvenile justice, disability and elder law, where clients need both legal and social help. Offered at many law schools; at some, like OU, you build it with the social work school.' },
  jdmpa: { short: 'JD/MPA', years: '4 yrs', what: 'Law plus public administration (MPA). For government, agencies, city and tribal leadership and policy work. Offered at many law schools; at some, like OU, you build it yourself.' },
  jdmph: { short: 'JD/MPH', years: '4 yrs', what: 'Law plus public health (MPH). For health law, hospitals, regulators and health policy. Offered at many law schools, including OU.' },
  llm: { short: 'JD + LL.M.', years: '4 yrs', what: 'A JD, then a one-year Master of Laws (LL.M.) to specialize, such as IP, tech or energy law. Adds a year of tuition and no salary.' },
  jdphd: { short: 'JD/PhD', years: '7 yrs', what: 'A JD plus a research PhD in HCI in about 7 years, with the PhD years funded. The strongest route to teaching law or tech-policy research.' },
  sjd: { short: 'SJD', years: '7 yrs', what: 'A JD, then a 1-year LL.M. and the S.J.D., a research doctorate in law. Mainly for academic careers.' },
  phd: { short: 'HCI Ph.D.', years: '5 yrs', what: 'A funded research doctorate in human-computer interaction: tuition waived, plus a yearly stipend.' },
  ms: { short: 'HCI Master’s', years: '1–2 yrs', what: 'A professional HCI master’s, the fastest way into UX research or design.' },
  mba: { short: 'MBA', years: '2 yrs', what: 'A Master of Business Administration: management, finance and strategy, usually after a few years of work.' },
  msn: { short: 'Nurse practitioner', years: '3 yrs', what: 'An MSN or BSN-to-DNP that trains registered nurses to become nurse practitioners. You need a BSN and RN license first.' },
  med: { short: 'M.Ed.', years: '1–2 yrs', what: 'A Master of Education for teachers and school leaders, often taken while teaching.' },
  mfa: { short: 'MFA', years: '2–3 yrs', what: 'A Master of Fine Arts, the studio degree for artists and the usual credential for teaching art in college.' },
  msw: { short: 'MSW', years: '2 yrs', what: 'A Master of Social Work, the degree needed for clinical social work and most hospital and school jobs.' },
  mph: { short: 'MPH', years: '1–2 yrs', what: 'A Master of Public Health for careers in epidemiology, health programs and health policy.' },
  mscs: { short: 'MS in CS', years: '1–2 yrs', what: 'A Master of Science in Computer Science for software and machine learning roles.' },
  meng: { short: 'MS in Engineering', years: '2 yrs', what: 'A master’s in mechanical, electrical or civil engineering for specialized and research roles.' },
};

/* ── About you: goals and stage, asked in onboarding ── */
export interface Goal { id: string; icon: string; label: string; tracks: Track[]; careers: string[] }
export const GOALS: Goal[] = [
  { id: 'debt', icon: '🪶', label: 'Keep debt low', tracks: ['jd', 'ms'], careers: [] },
  { id: 'wealth', icon: '📈', label: 'Build wealth fast', tracks: ['jd', 'jdmba', 'mba'], careers: ['biglaw', 'bigtech', 'bigtech-ms', 'mba-top'] },
  { id: 'impact', icon: '🤝', label: 'Public service & impact', tracks: ['jd', 'msw', 'jdmpa'], careers: ['pslf', 'defender', 'government', 'sw-child', 'epi'] },
  { id: 'corporate', icon: '💼', label: 'Corporate & business', tracks: ['mba', 'jdmba', 'jd'], careers: ['mba-us', 'biglaw', 'inhouse', 'midlaw'] },
  { id: 'courtroom', icon: '⚖️', label: 'Courtroom & criminal law', tracks: ['jd'], careers: ['prosecutor', 'defender'] },
  { id: 'family', icon: '🏡', label: 'Family & social work', tracks: ['msw', 'jdmsw'], careers: ['sw-child', 'family'] },
  { id: 'government', icon: '🏛️', label: 'Government & policy', tracks: ['jdmpa', 'jd'], careers: ['government', 'clerk', 'jag'] },
  { id: 'health', icon: '🩺', label: 'Health & medicine', tracks: ['msn', 'mph', 'jdmph'], careers: ['np', 'epi', 'government'] },
  { id: 'creative', icon: '🎬', label: 'Entertainment, IP & tech', tracks: ['jd', 'jdm'], careers: ['iptech'] },
  { id: 'research', icon: '🔬', label: 'Teaching & research', tracks: ['phd', 'med', 'jdphd'], careers: ['bigtech', 'teacher', 'professor'] },
  { id: 'design', icon: '🎨', label: 'Design, art & UX', tracks: ['ms', 'mfa', 'phd'], careers: ['industry-ms', 'art-director', 'industry'] },
  { id: 'balance', icon: '🌿', label: 'Work–life balance', tracks: ['jd', 'ms'], careers: ['government', 'inhouse', 'midlaw'] },
];
export const LIFE_STAGES = [
  { id: 'hs', label: 'High school' },
  { id: 'college', label: 'In college' },
  { id: 'grad', label: 'Graduated' },
  { id: 'change', label: 'Changing careers' },
];
export interface Profile {
  stage: string; field: string; goals: string[];
  school?: string; gradTerm?: string; homeState?: string; bio?: string; linkedin?: string; website?: string;
  gpa?: number | null; testType?: 'LSAT' | 'GRE' | 'None'; testTarget?: number | null; applyYear?: number | null;
}
export const US_STATES = ['AL','AK','AZ','AR','CA','CO','CT','DE','DC','FL','GA','HI','ID','IL','IN','IA','KS','KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ','NM','NY','NC','ND','OH','OK','OR','PA','RI','SC','SD','TN','TX','UT','VT','VA','WA','WV','WI','WY'];
/** Paths that fit a bachelor's major, and any grad degree for it that Bear College doesn't model yet. */
const MAJOR_FIT: Record<string, { tracks: Track[]; careers: string[]; notHere?: string }> = {
  'mass-media': { tracks: ['ms', 'mfa', 'jd'], careers: ['industry-ms', 'art-director', 'iptech'] },
  communications: { tracks: ['ms', 'mba', 'jd'], careers: ['industry-ms', 'mba-us', 'iptech'] },
  journalism: { tracks: ['jd', 'mph', 'ms'], careers: ['iptech', 'health-ed', 'government'] },
  advertising: { tracks: ['mba', 'ms', 'mfa'], careers: ['mba-us', 'industry-ms', 'art-director'] },
  'graphic-design': { tracks: ['ms', 'mfa', 'phd'], careers: ['industry-ms', 'art-director', 'industry'] },
  'fine-arts': { tracks: ['mfa', 'ms'], careers: ['artist', 'art-director', 'industry-ms'] },
  'performing-arts': { tracks: ['mfa', 'jd'], careers: ['artist', 'iptech'] },
  english: { tracks: ['jd', 'med', 'mfa'], careers: ['clerk', 'teacher', 'artist'] },
  history: { tracks: ['jd', 'med', 'jdmpa'], careers: ['government', 'teacher', 'clerk'] },
  philosophy: { tracks: ['jd', 'jdphd'], careers: ['clerk', 'professor'] },
  'liberal-arts': { tracks: ['jd', 'med', 'ms'], careers: ['government', 'teacher'] },
  'political-science': { tracks: ['jd', 'jdmpa', 'mph'], careers: ['government', 'clerk', 'epi'] },
  'public-policy': { tracks: ['jdmpa', 'mph', 'jd'], careers: ['government', 'epi', 'pslf'] },
  'international-affairs': { tracks: ['jdmpa', 'jd', 'mba'], careers: ['government', 'biglaw', 'mba-us'] },
  sociology: { tracks: ['msw', 'mph', 'jd'], careers: ['sw-child', 'health-ed', 'defender'] },
  psychology: { tracks: ['msw', 'ms', 'phd'], careers: ['sw-health', 'industry-ms', 'industry'], notHere: 'a counseling or clinical psychology degree' },
  'social-services': { tracks: ['msw', 'jdmsw'], careers: ['sw-child', 'family'] },
  economics: { tracks: ['mba', 'jd', 'jdmba'], careers: ['mba-us', 'biglaw', 'inhouse'] },
  finance: { tracks: ['mba', 'jdmba', 'jd'], careers: ['mba-us', 'inhouse', 'biglaw'] },
  accounting: { tracks: ['mba', 'jdmba'], careers: ['mba-us', 'inhouse'], notHere: 'a Master of Accountancy' },
  marketing: { tracks: ['mba', 'ms'], careers: ['mba-us', 'industry-ms'] },
  business: { tracks: ['mba', 'jdmba', 'jd'], careers: ['mba-us', 'inhouse', 'midlaw'] },
  'business-management': { tracks: ['mba', 'jdmba'], careers: ['mba-us', 'inhouse'] },
  'information-systems': { tracks: ['mscs', 'ms', 'mba'], careers: ['swe', 'industry-ms', 'mba-us'] },
  'computer-science': { tracks: ['mscs', 'ms', 'phd'], careers: ['swe', 'bigtech-ms', 'bigtech'] },
  'computer-engineering': { tracks: ['mscs', 'meng', 'jd'], careers: ['swe', 'elec-eng', 'iptech'] },
  'mechanical-engineering': { tracks: ['meng', 'mba', 'jd'], careers: ['mech-eng', 'mba-us', 'iptech'] },
  'electrical-engineering': { tracks: ['meng', 'mscs', 'jd'], careers: ['elec-eng', 'swe', 'iptech'] },
  'civil-engineering': { tracks: ['meng', 'jdmpa'], careers: ['civil-eng', 'government'] },
  mathematics: { tracks: ['mscs', 'phd', 'med'], careers: ['swe', 'bigtech', 'teacher'] },
  physics: { tracks: ['meng', 'mscs', 'phd'], careers: ['elec-eng', 'swe', 'bigtech'] },
  chemistry: { tracks: ['mph', 'jd', 'meng'], careers: ['epi', 'iptech'] },
  biology: { tracks: ['mph', 'jdmph'], careers: ['epi', 'government'], notHere: 'medical school' },
  nursing: { tracks: ['msn', 'mph', 'jdmph'], careers: ['np', 'health-manager', 'epi'] },
  'health-services': { tracks: ['mph', 'mba', 'jdmph'], careers: ['health-ed', 'mba-us', 'government'], notHere: 'an MHA on its own' },
  architecture: { tracks: ['ms', 'meng', 'jd'], careers: ['industry-ms', 'civil-eng', 'iptech'], notHere: 'a Master of Architecture' },
  education: { tracks: ['med', 'msw'], careers: ['teacher', 'instr-coord', 'sw-child'] },
};
/** Rank tracks and careers by how many of your goals point to them (earlier in a goal's list counts more),
 *  plus what fits your major, which counts as much as one goal. */
export function suggestFromGoals(goalIds: string[], field?: string) {
  const t: Record<string, number> = {}, c: Record<string, number> = {};
  const add = (tracks: string[], careers: string[]) => {
    tracks.forEach((x, i) => { t[x] = (t[x] ?? 0) + 3 - Math.min(i, 2); });
    careers.forEach((x, i) => { c[x] = (c[x] ?? 0) + 3 - Math.min(i, 2); });
  };
  GOALS.filter((g) => goalIds.includes(g.id)).forEach((g) => add(g.tracks, g.careers));
  const major = field?.trim() ? matchMajor(field) : null;
  const fit = major && major.id !== 'all' ? MAJOR_FIT[major.id] : undefined;
  if (fit) { add(fit.tracks, fit.careers); t[fit.tracks[0]] += 0.5; } // the major breaks a tie
  const rank = (o: Record<string, number>) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k]) => k);
  return { tracks: rank(t) as Track[], careers: rank(c), major: fit ? major!.label : null, notHere: fit?.notHere ?? null };
}

/** One icon per path, matching the goal icons. */
export const TRACK_ICON: Record<Track, string> = { jd: '⚖️', jdm: '🖥️', jdmba: '💼', jdmsw: '🏡', jdmpa: '🏛️', jdmph: '🩺', llm: '📜', jdphd: '🔬', sjd: '🎓', phd: '🧠', ms: '🎨', mba: '📊', msn: '🩺', med: '🍎', mfa: '🖌️', msw: '🤲', mph: '🌎', mscs: '💻', meng: '⚙️' };

/* ═══════════ Working now instead of grad school ═══════════
   Early-career median pay (ages 22–27, full-time, bachelor's degree only) by undergraduate major.
   Source: Federal Reserve Bank of New York, "The Labor Market for Recent College Graduates",
   outcomes by major, February 2026 release (2024 American Community Survey data). */
export interface BachelorMajor { id: string; label: string; salary: number; keys: string[] }
export const WORK_NOW_SOURCE = 'New York Fed, Labor Market for Recent College Graduates (Feb 2026 release, 2024 data): median pay at ages 22–27, full-time, bachelor’s only';
export const BACHELOR_MAJORS: BachelorMajor[] = [
  { id: 'all', label: 'All majors (median)', salary: 58000, keys: [] },
  { id: 'mass-media', label: 'Mass media', salary: 50000, keys: ['media', 'film', 'video', 'broadcast', 'radio', 'television', 'cinema', 'production', 'digital media', 'creative media'] },
  { id: 'communications', label: 'Communications', salary: 52000, keys: ['communication', 'comm '] },
  { id: 'journalism', label: 'Journalism', salary: 49000, keys: ['journalism'] },
  { id: 'advertising', label: 'Advertising & PR', salary: 60000, keys: ['advertising', 'public relations', ' pr'] },
  { id: 'graphic-design', label: 'Graphic design', salary: 50000, keys: ['graphic', 'design', 'ux', 'ui'] },
  { id: 'fine-arts', label: 'Fine arts', salary: 45000, keys: ['fine art', 'studio art', 'art'] },
  { id: 'performing-arts', label: 'Performing arts', salary: 44000, keys: ['theater', 'theatre', 'music', 'dance', 'performing'] },
  { id: 'english', label: 'English', salary: 48000, keys: ['english', 'literature', 'writing'] },
  { id: 'history', label: 'History', salary: 47500, keys: ['history'] },
  { id: 'philosophy', label: 'Philosophy', salary: 52000, keys: ['philosophy', 'religio'] },
  { id: 'liberal-arts', label: 'Liberal arts', salary: 45000, keys: ['liberal arts', 'general studies', 'humanities'] },
  { id: 'political-science', label: 'Political science', salary: 52000, keys: ['political', 'government', 'poli sci'] },
  { id: 'public-policy', label: 'Public policy & law', salary: 55000, keys: ['policy', 'pre-law', 'prelaw', 'legal studies', 'law'] },
  { id: 'international-affairs', label: 'International affairs', salary: 64000, keys: ['international'] },
  { id: 'sociology', label: 'Sociology', salary: 49900, keys: ['sociology', 'criminal', 'criminology', 'anthropology'] },
  { id: 'psychology', label: 'Psychology', salary: 45000, keys: ['psych'] },
  { id: 'social-services', label: 'Social services', salary: 43000, keys: ['social work', 'social services', 'human services'] },
  { id: 'economics', label: 'Economics', salary: 72000, keys: ['econ'] },
  { id: 'finance', label: 'Finance', salary: 70000, keys: ['finance'] },
  { id: 'accounting', label: 'Accounting', salary: 68000, keys: ['accounting'] },
  { id: 'marketing', label: 'Marketing', salary: 60000, keys: ['marketing'] },
  { id: 'business', label: 'General business', salary: 60000, keys: ['business', 'entrepreneur'] },
  { id: 'business-management', label: 'Business management', salary: 56000, keys: ['management'] },
  { id: 'information-systems', label: 'Information systems', salary: 67000, keys: ['information systems', 'mis', 'information technology', 'informatics'] },
  { id: 'computer-science', label: 'Computer science', salary: 87000, keys: ['computer science', 'software', 'cs'] },
  { id: 'computer-engineering', label: 'Computer engineering', salary: 90000, keys: ['computer engineering'] },
  { id: 'mechanical-engineering', label: 'Mechanical engineering', salary: 80000, keys: ['mechanical'] },
  { id: 'electrical-engineering', label: 'Electrical engineering', salary: 82000, keys: ['electrical'] },
  { id: 'civil-engineering', label: 'Civil engineering', salary: 75000, keys: ['civil'] },
  { id: 'mathematics', label: 'Mathematics', salary: 70000, keys: ['math', 'statistic'] },
  { id: 'physics', label: 'Physics', salary: 67000, keys: ['physics'] },
  { id: 'chemistry', label: 'Chemistry', salary: 50000, keys: ['chemistry'] },
  { id: 'biology', label: 'Biology', salary: 45000, keys: ['biology', 'pre-med', 'premed', 'life science'] },
  { id: 'nursing', label: 'Nursing', salary: 70000, keys: ['nursing'] },
  { id: 'health-services', label: 'Health services', salary: 50000, keys: ['health', 'kinesiology', 'public health'] },
  { id: 'architecture', label: 'Architecture', salary: 60000, keys: ['architecture'] },
  { id: 'education', label: 'Education', salary: 45000, keys: ['education', 'teaching'] },
];
/** Best match for a free-text major (from the profile). Longer, more specific keys win. */
export function matchMajor(field: string | undefined): BachelorMajor {
  const f = ` ${(field ?? '').toLowerCase()} `;
  let best: { m: BachelorMajor; len: number } | null = null;
  for (const m of BACHELOR_MAJORS) for (const k of m.keys) {
    if (f.includes(k) && (!best || k.length > best.len)) best = { m, len: k.length };
  }
  return best?.m ?? BACHELOR_MAJORS[0];
}
