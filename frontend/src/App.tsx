import { CSSProperties, FormEvent, useEffect, useState } from 'react';
import './App.css';

type Metric = {
  metric: string;
  label: string;
  unit: string;
  target: number;
  direction: 'higher' | 'lower';
  value: number;
  delta: number;
  score: number;
  onTarget: boolean;
};
type Dashboard = {
  generatedAt: string;
  postureScore: number;
  status: string;
  targetsMet: number;
  totalMetrics: number;
  current: Metric[];
  trend: { date: string; score: number }[];
  recommendations: { metric: string; severity: string; title: string; action: string }[];
};
type Tab = 'dashboard' | 'ingest' | 'methodology';
const staticDemo = import.meta.env.VITE_STATIC_DEMO === 'true';

const DEMO: Dashboard = {
  generatedAt: '2026-08-05T12:00:00.000Z',
  postureScore: 86,
  status: 'watch',
  targetsMet: 2,
  totalMetrics: 5,
  current: [
    { metric: 'patch_compliance', label: 'Patch compliance', unit: '%', target: 95, direction: 'higher', value: 94, delta: -3, score: 99, onTarget: false },
    { metric: 'mfa_coverage', label: 'MFA coverage', unit: '%', target: 98, direction: 'higher', value: 99, delta: 2, score: 100, onTarget: true },
    { metric: 'critical_vulnerabilities', label: 'Critical vulnerabilities', unit: 'count', target: 5, direction: 'lower', value: 12, delta: 3, score: 42, onTarget: false },
    { metric: 'mean_time_to_remediate', label: 'Mean time to remediate', unit: 'days', target: 14, direction: 'lower', value: 16, delta: 1, score: 88, onTarget: false },
    { metric: 'phishing_failure_rate', label: 'Phishing failure rate', unit: '%', target: 5, direction: 'lower', value: 3.9, delta: -0.9, score: 100, onTarget: true },
  ],
  trend: [
    { date: '2026-07-01', score: 71 }, { date: '2026-07-08', score: 76 },
    { date: '2026-07-15', score: 81 }, { date: '2026-07-22', score: 88 },
    { date: '2026-07-29', score: 95 }, { date: '2026-08-05', score: 86 },
  ],
  recommendations: [
    { metric: 'critical_vulnerabilities', severity: 'high', title: 'Critical vulnerabilities are outside target', action: 'Reduce by 7 count to meet the 5 count threshold.' },
    { metric: 'mean_time_to_remediate', severity: 'medium', title: 'Mean time to remediate is outside target', action: 'Reduce by 2 days to meet the 14 days threshold.' },
    { metric: 'patch_compliance', severity: 'medium', title: 'Patch compliance is outside target', action: 'Close the 1% gap to the 95% target.' },
  ],
};

const metricOptions = DEMO.current.map(({ metric, label, unit }) => ({ metric, label, unit }));
const linePoints = (trend: Dashboard['trend']) => trend
  .map((point, index) => `${(index / (trend.length - 1)) * 100},${100 - point.score}`)
  .join(' ');

export default function App() {
  const [active, setActive] = useState<Tab>('dashboard');
  const [dashboard, setDashboard] = useState(DEMO);
  const [mode, setMode] = useState<'loading' | 'live' | 'demo'>(staticDemo ? 'demo' : 'loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (staticDemo) return;
    fetch('/api/dashboard')
      .then((response) => {
        if (!response.ok) throw new Error('API unavailable');
        return response.json();
      })
      .then(({ data }) => { setDashboard(data); setMode('live'); })
      .catch(() => setMode('demo'));
  }, []);

  async function ingest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage('');
    const form = new FormData(event.currentTarget);
    const payload = {
      metric: form.get('metric'),
      value: Number(form.get('value')),
      businessUnit: form.get('businessUnit'),
      timestamp: new Date(String(form.get('timestamp'))).toISOString(),
    };
    try {
      const response = await fetch('/api/kpis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const body = await response.json();
      if (!response.ok) {
        const detail = body.fields ? Object.values(body.fields).join(' ') : body.error;
        throw new Error(detail || 'Ingestion failed.');
      }
      setDashboard(body.dashboard);
      setMessage('KPI accepted and posture recalculated.');
      setActive('dashboard');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Ingestion failed.');
    }
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">S</span>
          <div><strong>Sentinel KPIs</strong><small>Security analytics</small></div>
        </div>
        <nav aria-label="Main navigation">
          {(['dashboard', 'ingest', 'methodology'] as Tab[]).map((tab) => (
            <button key={tab} className={active === tab ? 'active' : ''} aria-current={active === tab ? 'page' : undefined} onClick={() => setActive(tab)}>
              <span aria-hidden="true">{tab === 'dashboard' ? '◫' : tab === 'ingest' ? '+' : 'i'}</span>
              {tab === 'dashboard' ? 'Risk dashboard' : tab === 'ingest' ? (staticDemo ? 'Ingestion contract' : 'Ingest KPI') : 'Methodology'}
            </button>
          ))}
        </nav>
        <div className="sidebar-foot"><span className={`status-dot ${mode}`} aria-hidden="true" />{mode === 'live' ? 'API connected' : mode === 'loading' ? 'Connecting…' : 'Static demo dataset'}</div>
      </aside>

      <main>
        <header className="topbar">
          <div>
            <p className="eyebrow">Enterprise security posture</p>
            <h1>{active === 'dashboard' ? 'Risk command center' : active === 'ingest' ? (staticDemo ? 'Ingestion contract' : 'KPI data ingestion') : 'Scoring methodology'}</h1>
          </div>
          <div className="freshness">Updated {new Date(dashboard.generatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</div>
        </header>

        {active === 'dashboard' && <DashboardView dashboard={dashboard} mode={mode} />}
        {active === 'ingest' && <IngestForm onSubmit={ingest} message={message} staticMode={staticDemo} />}
        {active === 'methodology' && <Methodology />}
      </main>
    </div>
  );
}

function DashboardView({ dashboard, mode }: { dashboard: Dashboard; mode: string }) {
  return <div className="page">
    {mode === 'demo' && <div className="notice" role="status"><strong>Static demo.</strong> This public build uses a transparent, fixed six-week dataset. Run the API locally for validated ingestion and live recalculation.</div>}
    <section className="hero-grid">
      <article className="score-card">
        <div>
          <p className="label">Composite posture score</p>
          <div className="score">{dashboard.postureScore}<span>/100</span></div>
          <span className={`pill ${dashboard.status}`}>{dashboard.status.replace('-', ' ')}</span>
        </div>
        <div className="score-ring" role="img" aria-label={`${dashboard.postureScore} percent security posture score`} style={{ '--score': `${dashboard.postureScore * 3.6}deg` } as CSSProperties}><span>{dashboard.postureScore}%</span></div>
      </article>
      <article className="summary-card">
        <p className="label">Control targets</p>
        <strong>{dashboard.targetsMet} of {dashboard.totalMetrics} met</strong>
        <div className="bar"><span style={{ width: `${dashboard.targetsMet / dashboard.totalMetrics * 100}%` }} /></div>
        <small>{dashboard.totalMetrics - dashboard.targetsMet} metrics require action</small>
      </article>
      <article className="summary-card">
        <p className="label">Priority risks</p>
        <strong>{dashboard.recommendations.filter((item) => item.severity === 'high').length} high</strong>
        <small>{dashboard.recommendations.length} total recommendations generated</small>
      </article>
    </section>

    <section className="panel trend-panel">
      <div className="panel-head"><div><p className="label">Posture trajectory</p><h2>Six-week risk score</h2></div><span className="positive">+{dashboard.trend[dashboard.trend.length - 1].score - dashboard.trend[0].score} pts</span></div>
      <div className="chart-wrap">
        <div className="chart-axis"><span>100</span><span>75</span><span>50</span></div>
        <svg className="trend-chart" viewBox="0 0 100 55" preserveAspectRatio="none" role="img" aria-label="Security posture trend">
          <defs><linearGradient id="area" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4de3b2" stopOpacity=".28" /><stop offset="1" stopColor="#4de3b2" stopOpacity="0" /></linearGradient></defs>
          <polygon points={`0,55 ${linePoints(dashboard.trend)} 100,55`} fill="url(#area)" />
          <polyline points={linePoints(dashboard.trend)} fill="none" stroke="#4de3b2" strokeWidth="1.8" vectorEffect="non-scaling-stroke" />
          {dashboard.trend.map((point, index) => <circle key={point.date} cx={(index / (dashboard.trend.length - 1)) * 100} cy={100 - point.score} r="1.5" fill="#07110f" stroke="#4de3b2" strokeWidth=".8" />)}
        </svg>
      </div>
      <div className="dates">{dashboard.trend.map((point) => <span key={point.date}>{new Date(`${point.date}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>)}</div>
    </section>

    <div className="detail-grid">
      <section className="panel">
        <div className="panel-head"><div><p className="label">Latest signals</p><h2>KPI performance</h2></div><span className="muted">Target variance</span></div>
        <div className="metric-list">
          {dashboard.current.map((item) => {
            const improving = item.direction === 'higher' ? item.delta >= 0 : item.delta <= 0;
            return <div className="metric-row" key={item.metric}>
              <span className={`metric-icon ${item.onTarget ? 'good' : 'bad'}`}>{item.onTarget ? '✓' : '!'}</span>
              <div className="metric-name"><strong>{item.label}</strong><small>Target {item.direction === 'higher' ? '≥' : '≤'} {item.target}{item.unit === '%' ? '%' : ` ${item.unit}`}</small></div>
              <strong className="metric-value">{item.value}{item.unit === '%' ? '%' : ''}</strong>
              <span className={improving ? 'positive' : 'negative'}>{item.delta > 0 ? '+' : ''}{item.delta}</span>
            </div>;
          })}
        </div>
      </section>
      <section className="panel">
        <div className="panel-head"><div><p className="label">Action queue</p><h2>Prioritized insights</h2></div></div>
        <div className="risk-list">
          {dashboard.recommendations.length === 0 && <div className="empty">All tracked controls are within target.</div>}
          {dashboard.recommendations.map((item, index) => <article className="risk" key={item.metric}>
            <span className={`severity ${item.severity}`}>{item.severity}</span>
            <div><strong>{index + 1}. {item.title}</strong><p>{item.action}</p></div>
          </article>)}
        </div>
      </section>
    </div>
  </div>;
}

function IngestForm({ onSubmit, message, staticMode }: { onSubmit: (event: FormEvent<HTMLFormElement>) => void; message: string; staticMode: boolean }) {
  return <div className="page narrow">
    <div className="section-intro"><p>{staticMode
      ? 'This read-only contract shows the payload accepted by the TypeScript API. Public hosting does not execute or pretend to persist submissions.'
      : 'Submit a normalized control measurement. The API validates the payload, stores it in memory, and immediately recalculates posture and recommendations.'}</p></div>
    <form className="panel ingest-form" onSubmit={onSubmit}>
      <label>Metric<select name="metric" required disabled={staticMode}>{metricOptions.map((item) => <option key={item.metric} value={item.metric}>{item.label} ({item.unit})</option>)}</select></label>
      <div className="form-grid">
        <label>Value<input name="value" type="number" min="0" step="0.1" required placeholder="94" disabled={staticMode} /></label>
        <label>Business unit<input name="businessUnit" maxLength={80} required defaultValue="Enterprise" disabled={staticMode} /></label>
      </div>
      <label>Observed at<input name="timestamp" type="datetime-local" max={new Date().toISOString().slice(0, 16)} required defaultValue={new Date().toISOString().slice(0, 16)} disabled={staticMode} /></label>
      {message && <div className="form-message" role="status" aria-live="polite">{message}</div>}
      {staticMode
        ? <a className="primary" href="https://github.com/wats3082/System-security-kpi#quick-start">Run the live API locally</a>
        : <button className="primary" type="submit">Validate and ingest KPI</button>}
    </form>
  </div>;
}

function Methodology() {
  return <div className="page narrow">
    <div className="section-intro"><p>The score makes unlike security metrics comparable without hiding the underlying measurements.</p></div>
    <section className="panel methodology">
      <h2>Target-normalized scoring</h2>
      <code>higher-is-better: min(100, value ÷ target × 100)</code>
      <code>lower-is-better: min(100, target ÷ value × 100)</code>
      <p>The composite posture is the mean of current metric scores. Recommendations rank misses by normalized score, so the largest relative control gap appears first.</p>
      <h2>Production evolution</h2>
      <p>Persist immutable observations in DynamoDB, calculate weighted scores by control criticality, retain score provenance, and stream threshold changes through EventBridge for alerting.</p>
    </section>
  </div>;
}
