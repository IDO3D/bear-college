import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

export interface TourStep { target?: string; title: string; body: string; tip?: string }

export const TOUR_STEPS: TourStep[] = [
  { title: 'Welcome to your 10-year audit', body: 'This simulator plays out ten years of money for each graduate program: tuition, stipends, loans, salary and net worth. The tour takes about a minute. Use the arrow keys or the buttons below.', tip: 'You can restart this tour anytime with the Tutorial button.' },
  { target: 'track', title: '1 · Pick a track', body: 'Switch between a Ph.D. in HCI (5 years, paid), an HCI Master’s (1–2 years, you pay), a JD (3 years) and a JD-Master’s (4 years). The schools and careers change with the track.' },
  { target: 'wallet', title: '2 · Flip through schools', body: 'Each card is a school. Tap any card in the stack to bring it to the front, use the ‹ › buttons or arrow keys, or drag the front card left or right. The front card shows tuition, stipend or grant, debt at graduation and Year-10 net worth.', tip: 'Every card updates live as you change the sliders.' },
  { target: 'pin', title: '3 · Pin & compare', body: 'Pin up to 3 schools, from any track, to draw them on the same graph. Try pinning MIT, then switching to JD and looking at your state’s law school.' },
  { target: 'chart', title: '4 · Read the 10-year graph', body: 'Net Worth shows savings minus what you owe. Loan Balance shows debt rising in school and falling during repayment. Annual Income shows stipend, then salary. Hover any year to see each school’s numbers and phase.' },
  { target: 'stats', title: '5 · Your key numbers', body: 'Debt at graduation, your first-year loan payment, the salary you should aim for (so payments stay at 10% of pay) and your Year-10 net worth for the front card.' },
  { target: 'household', title: '6 · Single or married', body: 'Choose Married to add a spouse’s income. 30% of it goes toward school and family costs, because most schools count a spouse’s income when they set aid.' },
  { target: 'children', title: '7 · Children simulator', body: 'Add 0–4 children. Each one adds childcare costs (adjustable, about $15K a year) and a child tax credit. In law school those costs are usually borrowed, so watch the debt climb.' },
  { target: 'schol', title: '8 · Scholarships & fellowships', body: 'Slide the share of tuition covered, or tap a preset: NSF GRFP (Ph.D.), Knight-Hennessy (Stanford only), Soros, Tillman, a merit half-ride or a full ride.' },
  { target: 'work', title: '9 · Work while in school', body: 'Add Federal Work-Study and side or freelance income. Tutoring, design, video or any part-time skill can cut borrowing a lot.' },
  { target: 'career', title: '10 · Choose a career', body: 'Pick a career preset with a published salary, or drag the starting salary yourself. The Public Interest track pays loans based on income, for Public Service Loan Forgiveness.' },
  { target: 'million', title: '11 · Road to $1 million', body: 'Scroll down to see the age you reach $1M on the front card’s path, with income vs. expenses for every year. Change your starting age and investment return here.' },
  { target: 'goal', title: '12 · Set a goal age', body: 'Pick the age you want to hit $1M, like 29. You’ll see how far short this path falls and how much extra to invest each month to close the gap.' },
  { target: 'accel', title: '13 · Speed it up', body: 'Turn on internships, a 1L firm summer, freelance work, a sign-on bonus, maxing your 401(k) or living lean. Each badge shows how many years it saves.' },
  { target: 'ledger', title: '14 · Year-by-year ledger', body: 'Every year in a row: income and where it comes from, taxes, tuition, living, childcare, loan payments, what you saved or borrowed, investment growth and net worth. The green row is your $1M year.' },
  { target: 'refs', title: '15 · Look things up', body: 'Open the 2026-27 federal loan rules and work-study, the scholarship cards with deadlines, or the full method behind every number.' },
  { title: 'You’re ready', body: 'Try this first: pin your favorite Ph.D., switch to JD, pin your state’s law school, then turn on Married with 1 child and see which path holds up.', tip: 'Tip: every number pill with ⟷ can be dragged left or right.' },
];

interface Rect { top: number; left: number; width: number; height: number }

export function Tour({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [i, setI] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const [vw, setVw] = useState(() => window.innerWidth);
  const [vh, setVh] = useState(() => window.innerHeight);
  const [cardH, setCardH] = useState(260);
  const cardRef = useRef<HTMLDivElement>(null);
  const step = TOUR_STEPS[i];
  const last = i === TOUR_STEPS.length - 1;

  const measure = useCallback(() => {
    setVw(window.innerWidth); setVh(window.innerHeight);
    if (!step?.target) { setRect(null); return; }
    const el = document.querySelector(`[data-tour="${step.target}"]`);
    if (!el) { setRect(null); return; }
    const r = el.getBoundingClientRect();
    setRect({ top: r.top, left: r.left, width: r.width, height: r.height });
  }, [step]);

  useEffect(() => { if (open) setI(0); }, [open]);

  useLayoutEffect(() => {
    if (!open) return;
    const el = step?.target ? document.querySelector(`[data-tour="${step.target}"]`) : null;
    if (el) {
      const r = el.getBoundingClientRect();
      if (r.top < 80 || r.bottom > window.innerHeight - 220) el.scrollIntoView({ block: r.height > window.innerHeight * 0.6 ? 'start' : 'center', behavior: 'smooth' });
    }
    measure();
    const t1 = setTimeout(measure, 380), t2 = setTimeout(measure, 700);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => { clearTimeout(t1); clearTimeout(t2); window.removeEventListener('resize', measure); window.removeEventListener('scroll', measure, true); };
  }, [open, i, step, measure]);

  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); if (last) onClose(); else setI((x) => x + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); setI((x) => Math.max(0, x - 1)); }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open, last, onClose]);

  useLayoutEffect(() => { if (cardRef.current) setCardH(cardRef.current.offsetHeight); }, [i, vw, open]);
  const pad = 10, gap = 14;
  const cardW = Math.min(380, vw - 32);
  let cardTop = vh / 2 - cardH / 2, cardLeft = vw / 2 - cardW / 2;
  if (rect) {
    const below = rect.top + rect.height + pad + gap;
    const centerX = Math.min(Math.max(16, rect.left + rect.width / 2 - cardW / 2), vw - cardW - 16);
    const clampY = (y: number) => Math.min(Math.max(16, y), vh - cardH - 16);
    if (vh - below >= cardH + 16) { cardTop = below; cardLeft = centerX; }
    else if (rect.top - pad - gap >= cardH + 16) { cardTop = rect.top - pad - gap - cardH; cardLeft = centerX; }
    else if (vw - (rect.left + rect.width + pad + gap) >= cardW + 16) { cardLeft = rect.left + rect.width + pad + gap; cardTop = clampY(rect.top); }
    else if (rect.left - pad - gap >= cardW + 16) { cardLeft = rect.left - pad - gap - cardW; cardTop = clampY(rect.top); }
    else { cardLeft = centerX; cardTop = vh - cardH - 16; }
  }
  cardTop = Math.min(Math.max(16, cardTop), Math.max(16, vh - cardH - 16));

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[60]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} data-testid="tour" role="dialog" aria-modal="true" aria-label="Tutorial">
          {rect ? (
            <motion.div className="fixed pointer-events-none rounded-[22px]"
              initial={false}
              animate={{ top: rect.top - pad, left: rect.left - pad, width: rect.width + pad * 2, height: rect.height + pad * 2 }}
              transition={{ type: 'spring', stiffness: 260, damping: 32 }}
              style={{ boxShadow: '0 0 0 9999px rgba(10,10,20,.52), 0 0 0 2px rgba(255,255,255,.9), 0 0 32px 6px rgba(10,132,255,.45)' }} />
          ) : (
            <div className="fixed inset-0" style={{ background: 'rgba(10,10,20,.52)' }} />
          )}
          <div className="fixed inset-0" onClick={(e) => e.stopPropagation()} />
          <motion.div ref={cardRef} key={i} className="glass glass-strong fixed p-5 !rounded-[22px]" style={{ width: cardW, top: cardTop, left: cardLeft }}
            initial={{ opacity: 0, y: 8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 400, damping: 32 }}>
            <div className="flex items-center justify-between mb-2">
              <span className="eyebrow">Tutorial · {i + 1} of {TOUR_STEPS.length}</span>
              <button className="text-[12px] font-medium" style={{ color: 'var(--ink-2)' }} onClick={onClose} data-testid="tour-skip">Skip</button>
            </div>
            <h3 className="text-[18px] font-semibold tracking-tight mb-1.5">{step.title}</h3>
            <p className="text-[14px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>{step.body}</p>
            {step.tip && <p className="text-[12.5px] mt-2.5 px-3 py-2 rounded-xl" style={{ background: 'rgba(10,132,255,.1)', color: 'var(--accent)' }}>{step.tip}</p>}
            <div className="flex items-center justify-between mt-4">
              <div className="flex gap-1" aria-hidden="true">
                {TOUR_STEPS.map((_, k) => <span key={k} className="h-1.5 rounded-full transition-all" style={{ width: k === i ? 16 : 6, background: k === i ? 'var(--accent)' : 'var(--fill)' }} />)}
              </div>
              <div className="flex gap-2">
                {i > 0 && <button className="btn-ghost" onClick={() => setI(i - 1)}>Back</button>}
                <button className="text-[13px] font-semibold px-4 py-[7px] rounded-[10px] text-white" style={{ background: 'var(--accent)' }} data-testid="tour-next"
                  onClick={() => (last ? onClose() : setI(i + 1))}>{last ? 'Start exploring' : i === 0 ? 'Show me' : 'Next'}</button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
