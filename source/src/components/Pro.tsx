import { useState } from 'react';
import { openBillingPortal, startCheckout, type ProState } from '../pro';

const FEATURES: { t: string; d: string }[] = [
  { t: 'Full LSAT Lab', d: 'Every mock, timed or untimed, and all 10 skill drills with explanations.' },
  { t: 'Compare unlimited schools', d: 'Put as many schools on the graph as you want. Free compares 3.' },
  { t: 'Export your plan as a PDF', d: 'A clean report of your debt, payments and net worth, year by year.' },
];

/** The Pro screen: what you get, the price, and checkout. Members see their plan and a way to manage it. */
export function ProPanel({ pro, signedIn, openAccount, reason }: { pro: ProState; signedIn: boolean; openAccount: () => void; reason?: string | null }) {
  const [interval, setInterval] = useState<'year' | 'month'>('year');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const go = async (fn: () => Promise<void>) => {
    setErr(null); setBusy(true);
    try { await fn(); } catch (e) { setErr((e as Error).message); setBusy(false); }
  };

  if (pro.pro) {
    const when = pro.renews ? new Date(pro.renews).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' }) : null;
    return (
      <div className="space-y-4" data-testid="pro-member">
        <div className="rounded-[24px] p-5 greet">
          <div className="text-[12px] font-semibold uppercase tracking-[.14em]" style={{ color: 'var(--gold)' }}>Bear College Pro</div>
          <div className="display text-[24px] font-semibold tracking-tight mt-1">You’re Pro.</div>
          <p className="text-[13.5px] mt-1" style={{ color: 'var(--ink-2)' }}>
            {pro.interval === 'month' ? 'Monthly plan' : 'Yearly plan'}{when ? ` · ${pro.status === 'canceled' ? 'ends' : 'renews'} ${when}` : ''}
            {pro.status === 'past_due' ? ' · your last payment didn’t go through; update your card to keep Pro.' : ''}
          </p>
        </div>
        <ul className="space-y-2">{FEATURES.map((f) => <li key={f.t} className="flex gap-2.5 text-[14px]"><span style={{ color: 'var(--green, #5FE3A1)' }}>✓</span><span>{f.t}</span></li>)}</ul>
        <button className="btn-ghost press w-full !py-3.5 !rounded-full" disabled={busy} onClick={() => go(openBillingPortal)} data-testid="pro-manage">
          {busy ? 'Opening…' : 'Manage subscription'}
        </button>
        {err && <p className="text-[13px]" role="alert" style={{ color: 'var(--red, #FF6B81)' }}>{err}</p>}
        <p className="text-[11.5px]" style={{ color: 'var(--ink-3)' }}>Change plan, update your card or cancel on Stripe’s secure page.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4" data-testid="pro-offer">
      {reason && <p className="text-[13px] rounded-2xl px-3.5 py-2.5" style={{ background: 'var(--gold-dim)', color: 'var(--ink)' }} data-testid="pro-reason">{reason}</p>}
      <div>
        <div className="display text-[26px] font-semibold tracking-tight leading-tight">Plan further with Pro.</div>
        <p className="text-[14px] mt-1.5" style={{ color: 'var(--ink-2)' }}>Everything else in Bear College stays free.</p>
      </div>
      <ul className="space-y-3">
        {FEATURES.map((f) => (
          <li key={f.t} className="flex gap-3">
            <span className="w-7 h-7 rounded-full grid place-items-center shrink-0 text-[13px]" style={{ background: 'rgb(var(--accent-rgb) / .16)', color: 'var(--accent)' }}>✓</span>
            <span><span className="block text-[15px] font-semibold">{f.t}</span><span className="block text-[12.5px] mt-0.5" style={{ color: 'var(--ink-3)' }}>{f.d}</span></span>
          </li>
        ))}
      </ul>

      <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Billing">
        {([['year', '$49.99', 'per year', 'Save 40%'], ['month', '$6.99', 'per month', '']] as const).map(([v, price, per, tag]) => (
          <button key={v} role="radio" aria-checked={interval === v} onClick={() => setInterval(v)} data-testid={`pro-${v}`}
            className="press rounded-[20px] p-3.5 text-left relative min-h-[88px]"
            style={{ border: `1.5px solid ${interval === v ? 'var(--accent)' : 'rgb(var(--frost-rgb) / .16)'}`, background: interval === v ? 'rgb(var(--accent-rgb) / .1)' : 'rgb(var(--fg-rgb) / .03)' }}>
            {tag && <span className="absolute top-2.5 right-2.5 text-[10px] font-semibold px-2 py-0.5 rounded-full" style={{ background: 'var(--gold-dim)', color: 'var(--gold)' }}>{tag}</span>}
            <span className="block text-[12px] font-semibold" style={{ color: 'var(--ink-3)' }}>{v === 'year' ? 'Yearly' : 'Monthly'}</span>
            <span className="block display text-[22px] font-semibold tnum mt-1">{price}</span>
            <span className="block text-[11.5px]" style={{ color: 'var(--ink-3)' }}>{per}{v === 'year' ? ' · $4.17/mo' : ''}</span>
          </button>
        ))}
      </div>

      {signedIn ? (
        <button className="btn-primary press w-full !py-4 !rounded-full text-[16px] font-semibold" disabled={busy} onClick={() => go(() => startCheckout(interval))} data-testid="pro-checkout">
          {busy ? 'Opening checkout…' : `Get Pro · ${interval === 'year' ? '$49.99/year' : '$6.99/month'}`}
        </button>
      ) : (
        <button className="btn-primary press w-full !py-4 !rounded-full text-[16px] font-semibold" onClick={openAccount} data-testid="pro-signin">
          Create a free account to continue
        </button>
      )}
      {err && <p className="text-[13px]" role="alert" style={{ color: 'var(--red, #FF6B81)' }}>{err}</p>}
      <p className="text-[11.5px] leading-relaxed" style={{ color: 'var(--ink-3)' }}>
        Payments are handled by Stripe; Bear College never sees your card. Renews automatically until you cancel, which you can do anytime in Manage subscription. Bear College is a planning tool, not financial advice.
      </p>
    </div>
  );
}
