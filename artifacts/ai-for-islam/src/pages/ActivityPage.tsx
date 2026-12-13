import { useState } from 'react';
import { Link } from 'wouter';
import { Activity, ArrowRight, BookOpen, CheckCircle2, Sparkles, UserPlus } from 'lucide-react';
import { usePublicActivity } from '@/lib/platform-api';

const TYPE_META: Record<string, { label: string; icon: typeof Activity }> = {
  offer_created: { label: 'Help offer', icon: UserPlus },
  offer_accepted: { label: 'Matched', icon: Sparkles },
  project_completed: { label: 'Completed', icon: CheckCircle2 },
  case_study_published: { label: 'Case study', icon: BookOpen },
};

function relativeTime(iso: string): string {
  const diffMs = Date.now() - Date.parse(iso);
  const mins = Math.max(1, Math.floor(diffMs / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function ActivityPage() {
  const [typeFilter, setTypeFilter] = useState('all');
  const query = usePublicActivity(40, typeFilter);

  return (
    <div className="platform-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">Public Transparency · Live Feed</span>
          <h1>Live Activity</h1>
          <p>
            Public milestones across offers, expert matches, completed projects, and published case
            studies. Private meeting links and team notes are never shown here.
          </p>
        </div>
        <Link href="/case-studies" className="button button-outline">
          Read Case Studies <ArrowRight size={15} />
        </Link>
      </div>

      <div className="filter-pills" style={{ marginBottom: 22 }}>
        {[
          { key: 'all', label: 'All activity' },
          { key: 'offer_created', label: 'Offers & invites' },
          { key: 'offer_accepted', label: 'Matched' },
          { key: 'project_completed', label: 'Completed' },
          { key: 'case_study_published', label: 'Case studies' },
        ].map((f) => (
          <button
            key={f.key}
            type="button"
            className={`filter-pill ${typeFilter === f.key ? 'filter-selected' : ''}`}
            onClick={() => setTypeFilter(f.key)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {query.isLoading ? (
        <div className="loading-block" role="status">
          <span className="skeleton-line w-28" />
          <span className="skeleton-line w-52" />
        </div>
      ) : (
        <div className="public-activity-list">
          {(query.data ?? []).map((event) => {
            const meta = TYPE_META[event.type] ?? { label: 'Update', icon: Activity };
            const Icon = meta.icon;
            return (
              <Link href={event.targetLink} className="public-activity-row panel" key={event.id}>
                <span className="public-activity-icon">
                  <Icon size={16} />
                </span>
                <div className="public-activity-main">
                  <span className="overline overline-cyan">{meta.label}</span>
                  <b>{event.message}</b>
                </div>
                <span className="public-activity-time">{relativeTime(event.createdAt)}</span>
                <ArrowRight size={15} />
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
