import { motion } from 'framer-motion';
import { TRACK_PROGRAM, isMaster, type School, type Track } from '../data';
import { fmt, type Result } from '../model';
import { Crest } from './ui';

const CARD_H = 300;

const GAP = 14;

interface Props {
  schools: School[];
  results: Record<string, Result>;
  activeId: string;
  track: Track;
  onSelect: (id: string) => void;
  pinned: string[];
  onTogglePin: (id: string) => void;
}

export function WalletStack({ schools, results, activeId, track, onSelect, pinned, onTogglePin }: Props) {
  const idx = Math.max(0, schools.findIndex((s) => s.id === activeId));
  const active = schools[idx];
  const order = [active, ...schools.slice(idx + 1), ...schools.slice(0, idx)];
  const PEEK = 50;
  const height = CARD_H + GAP + (order.length - 1) * PEEK + 14;
  const step = (d: number) => onSelect(schools[(idx + d + schools.length) % schools.length].id);

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <span className="eyebrow">{schools.length} schools · tap a card to bring it to the front</span>
        <div className="flex gap-1.5">
          <button className="btn-ghost !px-2.5" aria-label="Previous school" data-testid="prev" onClick={() => step(-1)}>‹</button>
          <button className="btn-ghost !px-2.5" aria-label="Next school" data-testid="next" onClick={() => step(1)}>›</button>
        </div>
      </div>
      <div className="relative" style={{ height }} tabIndex={0} aria-label="School cards"
        onKeyDown={(e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); step(1); } if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); step(-1); } }}>
        {order.map((s, i) => {
          const r = results[s.id];
          const front = i === 0;
          const y = front ? 0 : CARD_H + GAP + (i - 1) * PEEK;
          const isPinned = pinned.includes(`${s.id}|${track}`);
          return (
            <motion.div
              key={s.id}
              data-testid={`card-${s.id}`}
              data-front={front ? 'true' : 'false'}
              className="absolute left-0 right-0 overflow-hidden"
              style={{ zIndex: front ? 50 : i, borderRadius: 22, cursor: front ? 'grab' : 'pointer', touchAction: 'pan-y' }}
              initial={false}
              animate={{ y, height: front ? CARD_H : PEEK + 14, scale: front ? 1 : 1 - Math.min(i, 8) * 0.004 }}
              transition={{ type: 'spring', stiffness: 380, damping: 34, mass: 0.9 }}
              whileHover={front ? undefined : { y: y - 4 }}
              drag={front ? 'x' : false}
              dragSnapToOrigin
              dragElastic={0.25}
              onDragEnd={(_, info) => { if (info.offset.x < -70) step(1); else if (info.offset.x > 70) step(-1); }}
              onClick={() => { if (!front) onSelect(s.id); }}
            >
              <div className="absolute inset-0" style={{ background: `linear-gradient(135deg, ${s.accent[0]} 0%, ${s.accent[1]} 100%)` }} />
              <div className="absolute inset-0" style={{ background: 'radial-gradient(120% 70% at 0% 0%, rgba(255,255,255,.28), rgba(255,255,255,0) 55%)' }} />
              <div className="absolute inset-0" style={{ boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.22), inset 0 1px 0 rgba(255,255,255,.35)', borderRadius: 22 }} />
              <div className="relative h-full flex flex-col text-white p-4 pt-[9px]">
                <div className="flex items-center gap-3" style={{ minHeight: 44 }}>
                  <Crest monogram={s.monogram} accent={[ 'rgba(255,255,255,.22)', 'rgba(255,255,255,.08)' ]} size={front ? 36 : 28} />
                  <div className="min-w-0 flex-1">
                    <div className="text-[15px] font-semibold tracking-tight truncate">{s.name}</div>
                    <div className="text-[12px] opacity-75 truncate">{s.kind === 'law' && TRACK_PROGRAM[track] ? s.program.replace('J.D.', TRACK_PROGRAM[track]!) : s.program}</div>
                  </div>
                  {!front && <div className="text-right tnum"><div className="text-[10px] opacity-70 uppercase tracking-wider">Yr-10</div><div className="text-[14px] font-semibold">{fmt(r.netWorth10)}</div></div>}
                  {front && (
                    <button
                      className="text-[12px] font-semibold rounded-full px-3 py-1.5 transition-colors"
                      style={{ background: isPinned ? '#fff' : 'rgba(255,255,255,.18)', color: isPinned ? s.accent[0] : '#fff', border: '1px solid rgba(255,255,255,.35)' }}
                      data-testid="pin"
                      data-tour="pin"
                      aria-pressed={isPinned}
                      onClick={(e) => { e.stopPropagation(); onTogglePin(s.id); }}
                    >{isPinned ? '✓ Pinned' : '＋ Pin & Compare'}</button>
                  )}
                </div>
                {front && (
                  <>
                    <p className="text-[13px] leading-snug opacity-90 mt-3 mb-auto max-w-[46ch]">{s.vibe}</p>
                    <div className="grid grid-cols-2 gap-px rounded-2xl overflow-hidden mt-3" style={{ background: 'rgba(255,255,255,.18)' }}>
                      <Metric label={isMaster(s.kind) ? 'Tuition per year' : 'Annual tuition'} value={s.kind === 'phd' ? 'Waived' : fmt(s.tuition)} sub={s.kind === 'phd' ? 'Full remission' : isMaster(s.kind) ? `${s.years}-year program · 2026-27` : 'Sticker, 2026-27'} />
                      <Metric label={s.kind === 'phd' ? 'Stipend' : 'Grant / scholarship'} value={fmt(r.grantPerYear)} sub={s.kind === 'phd' ? `${s.stipendMonths}-month stipend` : 'Year 1, your settings'} />
                      <Metric label="Debt at graduation" value={fmt(r.debtAtGrad)} sub={r.debtAtGrad < 1 ? 'No loans needed' : r.privAtGrad > 1 ? `${fmt(r.privAtGrad)} private` : 'All federal'} />
                      <Metric label="Starting pay → Yr-10 net worth" value={`${fmt(r.startingPay)} → ${fmt(r.netWorth10)}`} sub={r.career.label} />
                    </div>
                  </>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

function Metric({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="px-3 py-2.5" style={{ background: 'rgba(0,0,0,.14)', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)' }}>
      <div className="text-[10.5px] uppercase tracking-wider opacity-70 font-semibold">{label}</div>
      <div className="text-[17px] font-semibold tnum tracking-tight leading-tight mt-0.5">{value}</div>
      <div className="text-[11px] opacity-70 truncate">{sub}</div>
    </div>
  );
}
