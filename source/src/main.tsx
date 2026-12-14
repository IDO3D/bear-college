import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

class Guard extends React.Component<{ children: React.ReactNode }, { err: boolean }> {
  state = { err: false };
  static getDerivedStateFromError() { return { err: true }; }
  render() {
    if (!this.state.err) return this.props.children;
    return (
      <div style={{ minHeight: '100vh', background: '#070A11', color: '#fff', display: 'grid', placeItems: 'center', padding: 32, fontFamily: 'Inter, -apple-system, sans-serif', textAlign: 'center' }}>
        <div>
          <div style={{ fontSize: 20, fontWeight: 600 }}>Something went wrong</div>
          <p style={{ color: 'rgba(255,255,255,.6)', fontSize: 14, marginTop: 8 }}>Your answers are safe on this device.</p>
          <button style={{ marginTop: 20, background: '#fff', color: '#0a1f4d', border: 0, borderRadius: 999, padding: '12px 22px', fontWeight: 600, fontSize: 15 }}
            onClick={() => { try { localStorage.removeItem('bear-audit-v2'); } catch { /* ignore */ } location.reload(); }}>Start fresh</button>
        </div>
      </div>
    );
  }
}

// Block pinch-zoom and double-tap zoom so the app stays put on iPhone.
document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });
document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });

// Keep a copy of the app on the phone so it opens offline (only where /sw.js is served, e.g. bear-college.vercel.app).
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => { /* no service worker on this host */ }); });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Guard><App /></Guard>
  </React.StrictMode>,
);
