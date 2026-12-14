import { fmtFull, fmtPct, type Result } from './model';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

/** Build the printable plan report. Kept separate so it can be tested without printing. */
export function reportHTML(r: Result, planName: string, userName: string, roi?: { grade: string; pct: number }): string {
  const today = new Date().toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });
  const money = (v: number) => `<span class="${v < 0 ? 'neg' : ''}">${fmtFull(v)}</span>`;
  const rows = r.rows.map((y) => `<tr><td>${y.year}</td><td>${y.age}</td><td>${esc(y.phase)}</td><td>${fmtFull(y.income)}</td><td>${fmtFull(y.loanPayments)}</td><td>${fmtFull(y.loanBalance)}</td><td>${fmtFull(y.investments)}</td><td>${money(y.netWorth)}</td></tr>`).join('');
  return `<div class="rp">
  <header><div class="brand">BEAR COLLEGE</div><div class="muted">Plan report · ${esc(today)}</div></header>
  <h1>${esc(userName ? `${userName}’s plan` : 'Your plan')}: ${esc(planName)}</h1>
  <p class="muted">${esc(r.school.name)} · ${esc(r.career.label)} · ${r.schoolYears} years in school</p>
  <section class="kpis">
    <div><span>Debt at graduation</span><b>${fmtFull(r.debtAtGrad)}</b></div>
    <div><span>First-year loan payments</span><b>${fmtFull(r.annualPayment)}</b></div>
    <div><span>Starting salary</span><b>${fmtFull(r.startingPay)}</b></div>
    <div><span>Net worth, year 10</span><b>${money(r.netWorth10)}</b></div>
    <div><span>Reaches $1 million</span><b>${r.millionAge ? `Age ${r.millionAge}` : 'Not in this plan'}</b></div>
    ${roi ? `<div><span>ROI grade vs. working now</span><b>${esc(roi.grade)} · ${esc(fmtPct(roi.pct))} at 60</b></div>` : ''}
  </section>
  <h2>Year by year</h2>
  <table><thead><tr><th>Year</th><th>Age</th><th>Phase</th><th>Income</th><th>Loan payments</th><th>Loans left</th><th>Invested</th><th>Net worth</th></tr></thead><tbody>${rows}</tbody></table>
  <h2>Where the numbers come from</h2>
  <p>${esc(r.school.basis)}. Source: ${esc(r.school.source)}.</p>
  <p class="muted">Bear College is a planning model, not financial advice. 2026-27 costs, stipends and salaries were checked in December 2026; future raises, investment returns and loan rules are estimates.</p>
</div>`;
}

const PRINT_CSS = `
#bc-print{display:none}
@media print{
  @page{margin:14mm}
  body>*:not(#bc-print){display:none!important}
  html,body{background:#fff!important}
  #bc-print{display:block!important;color:#111;font:11pt/1.45 -apple-system,system-ui,Segoe UI,Roboto,sans-serif}
  #bc-print header{display:flex;justify-content:space-between;align-items:baseline;border-bottom:1px solid #ccc;padding-bottom:6px;margin-bottom:12px}
  #bc-print .brand{letter-spacing:.28em;font-weight:700}
  #bc-print h1{font-size:18pt;margin:0 0 4px}
  #bc-print h2{font-size:13pt;margin:18px 0 6px}
  #bc-print .muted{color:#555}
  #bc-print .kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:12px 0}
  #bc-print .kpis div{border:1px solid #ddd;border-radius:8px;padding:8px}
  #bc-print .kpis span{display:block;font-size:9pt;color:#555}
  #bc-print .kpis b{font-size:13pt}
  #bc-print table{width:100%;border-collapse:collapse;font-size:9pt}
  #bc-print th,#bc-print td{border-bottom:1px solid #e5e5e5;padding:4px 6px;text-align:right}
  #bc-print th:nth-child(3),#bc-print td:nth-child(3){text-align:left}
  #bc-print thead{display:table-header-group}
  #bc-print tr{break-inside:avoid}
  #bc-print .neg{color:#b91c1c}
}`;

/** Open the browser's print dialog with just the report; people choose "Save as PDF" there. */
export function exportPlanPdf(r: Result, planName: string, userName: string, roi?: { grade: string; pct: number }): void {
  document.getElementById('bc-print')?.remove();
  document.getElementById('bc-print-css')?.remove();
  const style = document.createElement('style');
  style.id = 'bc-print-css'; style.textContent = PRINT_CSS;
  const box = document.createElement('div');
  box.id = 'bc-print'; box.innerHTML = reportHTML(r, planName, userName, roi);
  document.head.appendChild(style); document.body.appendChild(box);
  const prevTitle = document.title;
  document.title = `Bear College plan - ${planName}`;
  const done = () => { box.remove(); style.remove(); document.title = prevTitle; window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  window.setTimeout(() => window.print(), 50);
}
