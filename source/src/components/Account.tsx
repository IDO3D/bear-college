import { useState } from 'react';
import { GOALS, LIFE_STAGES, US_STATES, type Profile } from '../data';
import { friendlyAuthError, supabase, type Session } from '../supabase';

export const STATE_NAMES: Record<string, string> = {"AL": "Alabama", "AK": "Alaska", "AZ": "Arizona", "AR": "Arkansas", "CA": "California", "CO": "Colorado", "CT": "Connecticut", "DE": "Delaware", "DC": "Washington, DC", "FL": "Florida", "GA": "Georgia", "HI": "Hawaii", "ID": "Idaho", "IL": "Illinois", "IN": "Indiana", "IA": "Iowa", "KS": "Kansas", "KY": "Kentucky", "LA": "Louisiana", "ME": "Maine", "MD": "Maryland", "MA": "Massachusetts", "MI": "Michigan", "MN": "Minnesota", "MS": "Mississippi", "MO": "Missouri", "MT": "Montana", "NE": "Nebraska", "NV": "Nevada", "NH": "New Hampshire", "NJ": "New Jersey", "NM": "New Mexico", "NY": "New York", "NC": "North Carolina", "ND": "North Dakota", "OH": "Ohio", "OK": "Oklahoma", "OR": "Oregon", "PA": "Pennsylvania", "RI": "Rhode Island", "SC": "South Carolina", "SD": "South Dakota", "TN": "Tennessee", "TX": "Texas", "UT": "Utah", "VT": "Vermont", "VA": "Virginia", "WA": "Washington", "WV": "West Virginia", "WI": "Wisconsin", "WY": "Wyoming"};
const field = 'w-full rounded-2xl px-4 py-3 text-[16px] outline-none hairline';
const fieldStyle = { background: 'rgb(var(--fg-rgb) / .04)', color: 'var(--ink)' };

function Label({ children, hint }: { children: React.ReactNode; hint?: string }) {
  return <span className="block text-[12px] font-semibold mb-1.5" style={{ color: 'var(--ink-3)' }}>{children}{hint && <span className="font-normal"> {hint}</span>}</span>;
}

/** Sign up / log in, then edit your background. Everything also stays on this device. */
export function Account({ session, profile, setProfile, userName, setUserName, syncState }: {
  session: Session | null; profile: Profile; setProfile: React.Dispatch<React.SetStateAction<Profile>>;
  userName: string; setUserName: (v: string) => void; syncState: 'idle' | 'saving' | 'saved' | 'error';
}) {
  const [mode, setMode] = useState<'signup' | 'login' | 'reset'>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'error' | 'ok'; text: string } | null>(null);
  const up = <K extends keyof Profile>(k: K, v: Profile[K]) => setProfile((p) => ({ ...p, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg(null);
    if (!/^\S+@\S+\.\S+$/.test(email)) { setMsg({ kind: 'error', text: 'Enter a valid email address.' }); return; }
    if (mode !== 'reset' && password.length < 8) { setMsg({ kind: 'error', text: 'Use a password of at least 8 characters.' }); return; }
    setBusy(true);
    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + location.pathname } });
        if (error) throw error;
        setMsg({ kind: 'ok', text: data.session ? 'Account created. Your plan is now saved to it.' : 'Almost done: open the link we emailed you to confirm, then log in.' });
      } else if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
        if (error) throw error;
        setMsg({ kind: 'ok', text: 'If that email has an account, a reset link is on its way.' });
      }
    } catch (err) {
      setMsg({ kind: 'error', text: friendlyAuthError((err as Error).message) });
    } finally { setBusy(false); }
  };

  if (!session) {
    return (
      <div className="space-y-4" data-testid="account-auth">
        <p className="text-[14px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>
          Save your plan and background to an account so it follows you to any device. Without one, everything stays on this device only.
        </p>
        <div className="flex gap-1 p-1 rounded-full" style={{ background: 'rgb(var(--fg-rgb) / .06)' }} role="tablist">
          {(['signup', 'login'] as const).map((m) => (
            <button key={m} role="tab" aria-selected={mode === m} className="press flex-1 rounded-full py-2.5 text-[14px] font-semibold"
              style={mode === m ? { background: 'var(--glass-strong)', color: 'var(--ink)' } : { color: 'var(--ink-3)' }}
              onClick={() => { setMode(m); setMsg(null); }} data-testid={`auth-${m}`}>{m === 'signup' ? 'Sign up' : 'Log in'}</button>
          ))}
        </div>
        <form onSubmit={submit} className="space-y-3" noValidate>
          <label className="block"><Label>Email</Label>
            <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value.trim())} className={field} style={fieldStyle} data-testid="auth-email" placeholder="you@school.edu" />
          </label>
          {mode !== 'reset' && (
            <label className="block"><Label hint={mode === 'signup' ? '(8+ characters)' : undefined}>Password</Label>
              <input type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} value={password} onChange={(e) => setPassword(e.target.value)}
                className={field} style={fieldStyle} data-testid="auth-password" />
            </label>
          )}
          {msg && <p role="status" className="text-[13.5px] leading-snug" style={{ color: msg.kind === 'error' ? 'var(--red)' : 'var(--green)' }} data-testid="auth-msg">{msg.text}</p>}
          <button type="submit" disabled={busy} className="btn-primary press w-full !py-3.5" data-testid="auth-submit">
            {busy ? 'One moment…' : mode === 'signup' ? 'Create account' : mode === 'login' ? 'Log in' : 'Send reset link'}
          </button>
          <div className="text-center">
            {mode === 'login' && <button type="button" className="text-[13px] underline underline-offset-4" style={{ color: 'var(--ink-3)' }} onClick={() => { setMode('reset'); setMsg(null); }}>Forgot password?</button>}
            {mode === 'reset' && <button type="button" className="text-[13px] underline underline-offset-4" style={{ color: 'var(--ink-3)' }} onClick={() => { setMode('login'); setMsg(null); }}>Back to log in</button>}
          </div>
        </form>
        <p className="text-[11.5px] leading-relaxed" style={{ color: 'var(--ink-3)' }}>Only you can see your profile. Bear College never shows it to other users.</p>
      </div>
    );
  }

  const num = (v: string) => (v === '' ? null : Number(v));
  return (
    <div className="space-y-5" data-testid="account-profile">
      <div className="glass !rounded-2xl p-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[12px]" style={{ color: 'var(--ink-3)' }}>Signed in as</div>
          <div className="text-[14.5px] font-semibold truncate">{session.user.email}</div>
        </div>
        <span className="text-[12px] shrink-0" style={{ color: syncState === 'error' ? 'var(--red)' : 'var(--ink-3)' }} data-testid="sync-state">
          {syncState === 'saving' ? 'Saving…' : syncState === 'error' ? 'Offline · saved on this device' : syncState === 'idle' ? 'Connecting…' : 'Saved ✓'}
        </span>
      </div>

      <section className="space-y-3">
        <div className="eyebrow">About you</div>
        <label className="block"><Label>Name</Label>
          <input value={userName} onChange={(e) => setUserName(e.target.value.slice(0, 40))} className={field} style={fieldStyle} autoComplete="given-name" /></label>
        <div><Label>Where are you now?</Label>
          <div className="flex flex-wrap gap-2">{LIFE_STAGES.map((x) => <button key={x.id} className="chip press !py-2 !px-3.5" aria-pressed={profile.stage === x.id} onClick={() => up('stage', profile.stage === x.id ? '' : x.id)}>{x.label}</button>)}</div></div>
        <label className="block"><Label>Major or field</Label>
          <input value={profile.field} onChange={(e) => up('field', e.target.value.slice(0, 60))} className={field} style={fieldStyle} /></label>
        <label className="block"><Label hint="(optional, 400 characters)">Short bio</Label>
          <textarea value={profile.bio ?? ''} onChange={(e) => up('bio', e.target.value.slice(0, 400))} rows={3} className={field + ' resize-none'} style={fieldStyle}
            placeholder="What you’re studying, building or aiming for" data-testid="bio-input" /></label>
      </section>

      <section className="space-y-3">
        <div className="eyebrow">School</div>
        <label className="block"><Label>Current school</Label>
          <input value={profile.school ?? ''} onChange={(e) => up('school', e.target.value.slice(0, 80))} className={field} style={fieldStyle} placeholder="e.g. University of Oklahoma" /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block"><Label>Graduation</Label>
            <input value={profile.gradTerm ?? ''} onChange={(e) => up('gradTerm', e.target.value.slice(0, 20))} className={field} style={fieldStyle} placeholder="Fall 2027" /></label>
          <label className="block"><Label>Home state</Label>
            <span className="relative block">
              <select value={profile.homeState ?? ''} onChange={(e) => up('homeState', e.target.value)} className={`${field} appearance-none pr-10 truncate`}
                style={{ ...fieldStyle, WebkitAppearance: 'none', WebkitTextFillColor: profile.homeState ? 'var(--ink)' : 'var(--ink-3)' }} aria-label="Home state" data-testid="home-state">
                <option value="">Choose a state</option>{US_STATES.map((st) => <option key={st} value={st}>{STATE_NAMES[st] ?? st}</option>)}
              </select>
              <svg className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--ink-3)' }} aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
            </span></label>
        </div>
      </section>

      <section className="space-y-3">
        <div className="eyebrow">Scores and targets</div>
        <div className="grid grid-cols-2 gap-3">
          <label className="block"><Label>GPA</Label>
            <input inputMode="decimal" value={profile.gpa ?? ''} onChange={(e) => { const v = e.target.value; if (/^\d?(\.\d{0,2})?$/.test(v)) up('gpa', v === '' ? null : Math.min(4.33, Number(v))); }} className={field} style={fieldStyle} placeholder="3.60" /></label>
          <label className="block"><Label>Apply in</Label>
            <input inputMode="numeric" value={profile.applyYear ?? ''} onChange={(e) => { const v = e.target.value.replace(/\D/g, '').slice(0, 4); up('applyYear', num(v)); }} className={field} style={fieldStyle} placeholder="2027" /></label>
        </div>
        <div><Label>Test</Label>
          <div className="flex gap-2">{(['LSAT', 'GRE', 'None'] as const).map((t) => <button key={t} className="chip press !py-2 !px-4" aria-pressed={profile.testType === t} onClick={() => up('testType', t)}>{t}</button>)}</div></div>
        {profile.testType && profile.testType !== 'None' && (
          <label className="block"><Label hint={profile.testType === 'LSAT' ? '(120–180)' : '(260–340)'}>Target score</Label>
            <input inputMode="numeric" value={profile.testTarget ?? ''} onChange={(e) => up('testTarget', num(e.target.value.replace(/\D/g, '').slice(0, 3)))} className={field} style={fieldStyle} placeholder={profile.testType === 'LSAT' ? '165' : '320'} /></label>
        )}
      </section>

      <section className="space-y-3">
        <div className="eyebrow">Links</div>
        <label className="block"><Label>LinkedIn</Label>
          <input type="url" value={profile.linkedin ?? ''} onChange={(e) => up('linkedin', e.target.value.trim().slice(0, 200))} className={field} style={fieldStyle} placeholder="https://linkedin.com/in/…" /></label>
        <label className="block"><Label>Website or portfolio</Label>
          <input type="url" value={profile.website ?? ''} onChange={(e) => up('website', e.target.value.trim().slice(0, 200))} className={field} style={fieldStyle} placeholder="https://…" /></label>
      </section>

      <section className="space-y-2">
        <div className="eyebrow">Goals</div>
        <div className="flex flex-wrap gap-2">{GOALS.map((g) => (
          <button key={g.id} className="chip press !py-2 !px-3" aria-pressed={profile.goals.includes(g.id)}
            onClick={() => up('goals', profile.goals.includes(g.id) ? profile.goals.filter((x) => x !== g.id) : [...profile.goals, g.id])}>{g.icon} {g.label}</button>
        ))}</div>
      </section>

      <button className="btn-ghost press w-full !py-3 !rounded-full" onClick={() => supabase.auth.signOut()} data-testid="sign-out">Log out</button>
      <p className="text-[11.5px] leading-relaxed" style={{ color: 'var(--ink-3)' }}>Changes save automatically. Only you can see your profile.</p>
    </div>
  );
}
