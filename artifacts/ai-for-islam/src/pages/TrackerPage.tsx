import { useState } from 'react';
import { Link } from 'wouter';
import { ArrowRight, ClipboardCheck } from 'lucide-react';
import { useGetCommunitySession } from '@workspace/api-client-react';
import { useEngagements } from '@/lib/platform-api';
import { EngagementTrackerPanel } from '@/components/EngagementTrackerPanel';

export function TrackerPage() {
  const session = useGetCommunitySession();
  const engagements = useEngagements(true);
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'continuing' | 'referred' | 'didnt_work_out' | 'completed'>('all');

  const items = (engagements.data ?? []).filter(
    (e) => statusFilter === 'all' || e.status === statusFilter,
  );

  return (
    <div className="platform-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">Private Team Workspace · Two-Sided Tracker</span>
          <h1>Engagement Tracker</h1>
          <p>
            Track every active collaboration as a project lead or helper: confirm meetings, tick
            meeting held on both sides, log updates, and record outcomes.
          </p>
        </div>
        <Link href="/requests" className="button button-outline">
          Requests inbox <ArrowRight size={15} />
        </Link>
      </div>

      <div className="filter-pills" style={{ marginBottom: 20 }}>
        {(
          [
            { key: 'all', label: 'All engagements' },
            { key: 'active', label: 'Active' },
            { key: 'continuing', label: 'Continuing' },
            { key: 'referred', label: 'Referred' },
            { key: 'didnt_work_out', label: "Didn't work out" },
            { key: 'completed', label: 'Completed' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            className={`filter-pill ${statusFilter === tab.key ? 'filter-selected' : ''}`}
            onClick={() => setStatusFilter(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {engagements.isLoading ? (
        <div className="loading-block" role="status">
          <span className="skeleton-line w-28" />
          <span className="skeleton-line w-52" />
        </div>
      ) : items.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">
            <ClipboardCheck size={24} />
          </span>
          <h3>No engagements in this view</h3>
          <p>
            Once a help offer or expert invite is accepted, your shared two-sided tracker appears
            here automatically.
          </p>
          <Link href="/projects" className="button button-primary">
            Explore projects <ArrowRight size={15} />
          </Link>
        </div>
      ) : (
        <div className="tracker-list">
          {items.map((eng) => (
            <EngagementTrackerPanel
              key={eng.id}
              engagement={eng}
              currentMemberId={session.data?.id ? Number(session.data.id) : null}
            />
          ))}
        </div>
      )}
    </div>
  );
}
