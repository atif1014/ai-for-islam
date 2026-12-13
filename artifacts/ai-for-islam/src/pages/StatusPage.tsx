import { AlertCircle, CheckCircle2, Database, GitCommitHorizontal, RefreshCw, Server } from 'lucide-react';
import { useSystemHealth, useSystemStatus } from '@/lib/platform-api';

declare const __BUILD_COMMIT__: string | undefined;
declare const __BUILD_COMMIT_DATE__: string | undefined;

function formatTimestamp(iso: string | null | undefined): string {
  if (!iso || iso === 'unknown') return 'Not recorded yet';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZoneName: 'short',
  });
}

function formatUptime(seconds: number | undefined): string {
  if (typeof seconds !== 'number') return '—';
  if (seconds < 60) return `${seconds}s`;
  const mins = Math.floor(seconds / 60);
  if (mins < 60) return `${mins}m ${seconds % 60}s`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ${mins % 60}m`;
}

export function StatusPage() {
  const health = useSystemHealth();
  const status = useSystemStatus();

  const isFetching = health.isFetching || status.isFetching;
  const apiOk = !health.isError && health.data?.status === 'ok';
  const dbOk = apiOk && health.data?.db === 'connected';
  const counts = status.data?.counts;

  const commit =
    (status.data?.commit && status.data.commit !== 'unknown' ? status.data.commit : null) ||
    (health.data?.commit && health.data.commit !== 'unknown' ? health.data.commit : null) ||
    (typeof __BUILD_COMMIT__ === 'string' ? __BUILD_COMMIT__ : 'unknown');

  const commitDate =
    (status.data?.commitDate && status.data.commitDate !== 'unknown' ? status.data.commitDate : null) ||
    (health.data?.commitDate && health.data.commitDate !== 'unknown' ? health.data.commitDate : null) ||
    (typeof __BUILD_COMMIT_DATE__ === 'string' ? __BUILD_COMMIT_DATE__ : 'unknown');

  const handleRefresh = () => {
    void health.refetch();
    void status.refetch();
  };

  return (
    <div className="platform-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">Platform Verification · Live Telemetry</span>
          <h1>System status.</h1>
          <p>
            Live health checks, PostgreSQL connectivity, and real-time record counts queried
            directly from the AI for Islam database. Updates automatically every 30 seconds.
          </p>
        </div>
        <button
          type="button"
          className="button button-outline"
          onClick={handleRefresh}
          disabled={isFetching}
        >
          <RefreshCw size={15} className={isFetching ? 'spin' : ''} />
          {isFetching ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>

      <div className="status-checks-grid">
        <article className="status-check-card">
          <div className="status-check-head">
            <span className="status-service-icon"><Server size={18} /></span>
            <div>
              <h3>API Service</h3>
              <span className="status-meta-text">GET /api/health</span>
            </div>
            <span className={`status-indicator-badge ${apiOk ? 'status-ok' : 'status-err'}`}>
              {apiOk ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
              {health.isLoading ? 'Checking…' : apiOk ? 'Operational' : 'Unavailable'}
            </span>
          </div>
          <div className="status-check-details">
            <div>
              <span>Uptime</span>
              <strong>{formatUptime(health.data?.uptimeSeconds)}</strong>
            </div>
            <div>
              <span>Checked at</span>
              <strong>{formatTimestamp(health.data?.time)}</strong>
            </div>
          </div>
        </article>

        <article className="status-check-card">
          <div className="status-check-head">
            <span className="status-service-icon"><Database size={18} /></span>
            <div>
              <h3>PostgreSQL Database</h3>
              <span className="status-meta-text">Live SELECT 1 probe</span>
            </div>
            <span className={`status-indicator-badge ${dbOk ? 'status-ok' : 'status-err'}`}>
              {dbOk ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
              {health.isLoading ? 'Checking…' : dbOk ? 'Connected' : 'Error'}
            </span>
          </div>
          <div className="status-check-details">
            <div>
              <span>Last directory verification</span>
              <strong>{formatTimestamp(status.data?.lastDirectoryVerification)}</strong>
            </div>
            <div>
              <span>Verified links</span>
              <strong>
                {counts ? `${counts.directoryVerified} / ${counts.directoryTotal}` : '—'}
              </strong>
            </div>
          </div>
        </article>

        <article className="status-check-card">
          <div className="status-check-head">
            <span className="status-service-icon"><GitCommitHorizontal size={18} /></span>
            <div>
              <h3>Build Provenance</h3>
              <span className="status-meta-text">Active deployment revision</span>
            </div>
            <span className="status-indicator-badge status-ok">
              <CheckCircle2 size={15} />
              Recorded
            </span>
          </div>
          <div className="status-check-details">
            <div>
              <span>Commit</span>
              <strong className="font-mono">{commit}</strong>
            </div>
            <div>
              <span>Commit date</span>
              <strong>{formatTimestamp(commitDate)}</strong>
            </div>
          </div>
        </article>
      </div>

      <section className="panel status-counts-panel">
        <div className="panel-heading">
          <div>
            <span className="overline">Live database counts</span>
            <h2>Verified records in PostgreSQL</h2>
          </div>
          <span className="status-meta-text">Polls every 30s</span>
        </div>

        <div className="status-metrics-grid">
          <div className="status-metric-item">
            <span>Verified experts</span>
            <strong>{counts?.experts ?? '—'}</strong>
          </div>
          <div className="status-metric-item">
            <span>Community problems</span>
            <strong>{counts?.problems ?? '—'}</strong>
          </div>
          <div className="status-metric-item">
            <span>AI &amp; community projects</span>
            <strong>{counts?.projects ?? '—'}</strong>
          </div>
          <div className="status-metric-item">
            <span>Help offers accepted</span>
            <strong>{counts?.helpOffersAccepted ?? '—'}</strong>
          </div>
          <div className="status-metric-item">
            <span>Mentorship circles</span>
            <strong>{counts?.mentorshipCircles ?? '—'}</strong>
          </div>
          <div className="status-metric-item">
            <span>Curated AI tools</span>
            <strong>{counts?.tools ?? '—'}</strong>
          </div>
          <div className="status-metric-item">
            <span>Verified directory sites</span>
            <strong>{counts?.directoryVerified ?? '—'}</strong>
          </div>
        </div>
      </section>
    </div>
  );
}
