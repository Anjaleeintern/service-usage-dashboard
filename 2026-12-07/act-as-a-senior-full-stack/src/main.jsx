import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

const numberFormat = new Intl.NumberFormat('en-US');
const moneyFormat = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const serviceName = (value) => value ? value.split('-').map(part => part === 'api' ? 'API' : part.charAt(0).toUpperCase() + part.slice(1)).join('-') : 'Unknown service';
const validNumber = (value) => typeof value === 'number' && Number.isFinite(value) && value >= 0;
const validDate = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;

function App() {
  const [records, setRecords] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [selectedService, setSelectedService] = useState('all');

  useEffect(() => {
    let active = true;
    fetch('/api/usage')
      .then(async response => {
        if (!response.ok) throw new Error((await response.json()).error || 'Could not load usage data.');
        return response.json();
      })
      .then(data => {
        if (!Array.isArray(data)) throw new Error('The API returned an unexpected data format.');
        if (active) { setRecords(data); setStatus('ready'); }
      })
      .catch(err => { if (active) { setError(err.message || 'Could not load usage data.'); setStatus('error'); } });
    return () => { active = false; };
  }, []);

  const services = useMemo(() => [...new Set(records.map(row => typeof row.service === 'string' ? row.service.trim().toLowerCase() : '').filter(Boolean))].sort(), [records]);
  const filtered = useMemo(() => {
    const seen = new Set();
    return records.filter(row => {
      if (!row || typeof row !== 'object') return false;
      const key = JSON.stringify(row);
      if (seen.has(key)) return false;
      seen.add(key);
      return selectedService === 'all' || (typeof row.service === 'string' && row.service.trim().toLowerCase() === selectedService);
    }).sort((a, b) => {
      const leftDate = validDate(a.date) ? a.date : '';
      const rightDate = validDate(b.date) ? b.date : '';
      return leftDate.localeCompare(rightDate) || String(a.service || '').localeCompare(String(b.service || ''));
    });
  }, [records, selectedService]);

  const metrics = useMemo(() => {
    const byService = new Map();
    let requests = 0;
    for (const row of filtered) {
      if (validNumber(row.requests)) {
        requests += row.requests;
        const name = typeof row.service === 'string' ? row.service.trim().toLowerCase() : '';
        if (name) byService.set(name, (byService.get(name) || 0) + row.requests);
      }
    }
    const leader = [...byService].sort((a, b) => b[1] - a[1])[0];
    const dates = filtered.map(row => row.date).filter(validDate).sort();
    return { requests, activeServices: byService.size, leader, start: dates[0], end: dates.at(-1) };
  }, [filtered]);

  return <main className="shell">
    <header className="topbar"><a className="brand" href="#top" aria-label="Ops overview home"><span className="brand-mark">O</span><span>OPS<span className="brand-muted"> / OVERVIEW</span></span></a><div className="topbar-right"><span className="live-dot"/> Usage reporting <span className="topbar-divider"/> <span className="today">OCT 2026</span></div></header>
    <section className="page" id="top">
      <div className="heading-row"><div><div className="eyebrow"><span className="eyebrow-line"/> OPERATIONS</div><h1>Service Usage Dashboard</h1><p className="subtitle">A clear view of service traffic, coverage, and daily activity.</p></div><div className="period-pill"><span className="calendar-icon">▦</span><span>{metrics.start && metrics.end ? `${new Date(`${metrics.start}T00:00:00Z`).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'})} — ${new Date(`${metrics.end}T00:00:00Z`).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'})}` : 'Usage period'}</span></div></div>
      <div className="toolbar"><div className="filter-copy"><span className="filter-icon">☷</span><div><strong>Filter view</strong><span>Choose a service to focus the report</span></div></div><label className="select-wrap"><span className="sr-only">Filter by service</span><select value={selectedService} onChange={event => setSelectedService(event.target.value)} disabled={status !== 'ready'}><option value="all">All Services</option>{services.map(name => <option key={name} value={name}>{serviceName(name)}</option>)}</select><span className="select-chevron">⌄</span></label></div>
      {status === 'loading' ? <div className="state-card"><span className="spinner"/> Loading service usage…</div> : status === 'error' ? <div className="state-card error-state"><span className="state-symbol">!</span><div><strong>We couldn’t load the dashboard</strong><p>{error}</p><button className="retry-button" onClick={() => window.location.reload()}>Try again</button></div></div> : <>
        <section className="metrics" aria-label="Usage summary">
          <article className="metric-card"><div className="metric-label">TOTAL REQUESTS <span className="metric-icon requests-icon">↗</span></div><div className="metric-value">{numberFormat.format(metrics.requests)}</div><div className="metric-foot"><span className="foot-dot blue"/> Requests in selected view</div></article>
          <article className="metric-card"><div className="metric-label">ACTIVE SERVICES <span className="metric-icon services-icon">⌘</span></div><div className="metric-value">{numberFormat.format(metrics.activeServices)}<span className="value-unit"> services</span></div><div className="metric-foot"><span className="foot-dot green"/> With valid request records</div></article>
          <article className="metric-card"><div className="metric-label">TOP SERVICE BY VOLUME <span className="metric-icon top-icon">✦</span></div><div className="metric-value metric-service">{metrics.leader ? serviceName(metrics.leader[0]) : '—'}</div><div className="metric-foot"><span className="foot-dot violet"/>{metrics.leader ? `${numberFormat.format(metrics.leader[1])} requests` : 'No valid request data'}</div></article>
        </section>
        <section className="table-card"><div className="table-heading"><div><h2>Daily usage</h2><p>Request volume and reliability by service</p></div><span className="record-count">{filtered.length} {filtered.length === 1 ? 'record' : 'records'}</span></div>
          {filtered.length === 0 ? <div className="empty-state"><span className="empty-icon">⌕</span><strong>No usage records found</strong><p>There are no records for this service yet.</p></div> : <div className="table-scroll"><table><thead><tr><th>DATE</th><th>SERVICE</th><th>REGION</th><th className="numeric">REQUESTS</th><th className="numeric">ERRORS</th><th className="numeric">P95 LATENCY</th><th className="numeric">COST (USD)</th></tr></thead><tbody>{filtered.map((row,index) => {
            const service = typeof row.service === 'string' ? row.service.trim().toLowerCase() : '';
            const dateOk = validDate(row.date);
            return <tr key={`${row.date}-${service}-${row.region}-${index}`}><td className="date-cell">{dateOk ? new Date(`${row.date}T00:00:00Z`).toLocaleDateString('en-US',{month:'short',day:'2-digit',year:'numeric',timeZone:'UTC'}) : <span className="muted">Invalid date</span>}</td><td><span className="service-cell"><span className="service-dot"/>{service ? serviceName(service) : 'Unknown service'}</span></td><td><span className="region-tag">{typeof row.region === 'string' && row.region.trim() ? row.region : '—'}</span></td><td className="numeric tabular">{validNumber(row.requests) ? numberFormat.format(row.requests) : '—'}</td><td className="numeric tabular">{validNumber(row.errors) ? numberFormat.format(row.errors) : '—'}</td><td className="numeric tabular">{validNumber(row.p95_ms) ? <>{numberFormat.format(row.p95_ms)}<span className="unit"> ms</span></> : '—'}</td><td className="numeric tabular">{validNumber(row.cost_usd) ? moneyFormat.format(row.cost_usd) : '—'}</td></tr>;
          })}</tbody></table></div>}
          {filtered.length > 0 && <div className="table-footer"><span><span className="footer-dot"/> Data loaded from the usage source</span><span>Rows with invalid values are shown as —</span></div>}
        </section><footer className="page-footer"><span>Service health at a glance</span><span>All figures reflect the selected service view.</span></footer>
      </>}
    </section>
  </main>;
}

createRoot(document.getElementById('root')).render(<React.StrictMode><App/></React.StrictMode>);
