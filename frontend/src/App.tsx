import { useState } from 'react';
import './App.css';

type Tab = 'summary' | 'kpi-input' | 'dashboard' | 'alerts';

const NAV: { id: Tab; label: string }[] = [
  { id: 'summary', label: 'Summary' },
  { id: 'kpi-input', label: 'KPI Ingest' },
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'alerts', label: 'Alerts' },
];

export default function App() {
  const [active, setActive] = useState<Tab>('summary');

  return (
    <div className="shell">
      <header className="top-bar">
        <div>
          <p className="eyebrow">Security KPI</p>
          <h1>Operational metrics and risk visibility</h1>
          <p className="tagline">Portfolio-style UI over an AWS serverless metrics backend.</p>
        </div>
      </header>

      <div className="body">
        <aside className="sidebar">
          {NAV.map((item) => (
            <button
              key={item.id}
              className={`nav-btn${active === item.id ? ' active' : ''}`}
              onClick={() => setActive(item.id)}
            >
              <span className="nav-dot" />
              {item.label}
            </button>
          ))}
        </aside>

        <main className="content">
          {active === 'summary' && (
            <section className="page">
              <h2>Product Summary</h2>
              <p className="lead">
                Capture security KPIs and surface trends for response time, incident volume, and control health.
              </p>
              <div className="card-grid">
                <article className="card"><h3>Data Ingest</h3><p>Submit KPI records by team, site, and period.</p></article>
                <article className="card"><h3>Risk Dashboard</h3><p>Aggregate severity and trends in one executive view.</p></article>
                <article className="card"><h3>SLA Tracking</h3><p>Measure mean time to detect and respond.</p></article>
                <article className="card"><h3>Automated Alerts</h3><p>Trigger notifications when thresholds are exceeded.</p></article>
              </div>
            </section>
          )}

          {active === 'kpi-input' && (
            <section className="page">
              <h2>KPI Ingest MVP</h2>
              <div className="list-card">
                <code>POST /api/kpis</code>
                <code>GET /api/kpis?period=30d</code>
                <p>Core fields: metricName, value, unit, businessUnit, timestamp.</p>
              </div>
            </section>
          )}

          {active === 'dashboard' && (
            <section className="page">
              <h2>Dashboard Metrics MVP</h2>
              <div className="list-card">
                <code>GET /api/dashboard/summary</code>
                <code>GET /api/dashboard/trends</code>
              </div>
            </section>
          )}

          {active === 'alerts' && (
            <section className="page">
              <h2>Alerting MVP</h2>
              <div className="list-card">
                <code>POST /api/alerts/rules</code>
                <code>GET /api/alerts/events</code>
                <p>Future: SNS + EventBridge integration for automated notifications.</p>
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
