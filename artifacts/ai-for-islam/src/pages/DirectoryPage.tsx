import { useState } from 'react';
import { ArrowUpRight, Globe2, Search, ShieldCheck } from 'lucide-react';
import { useDirectoryLinks, useDirectoryStats } from '@/lib/platform-api';

function extractDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

function formatVerifiedDate(iso: string | null): string {
  if (!iso) return 'Verified';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Verified';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function DirectoryPage() {
  const [department, setDepartment] = useState<string>('All');
  const [query, setQuery] = useState('');

  const statsQuery = useDirectoryStats();
  const linksQuery = useDirectoryLinks({ department, q: query });

  const stats = statsQuery.data;
  const links = linksQuery.data?.links ?? [];
  const totalVerified = stats?.totalVerified ?? 0;
  const departmentCount = stats?.departmentCount ?? 0;

  return (
    <div className="platform-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">Vetted Resource Directory · HTTPS Verified</span>
          <h1>
            {statsQuery.isLoading
              ? 'Vetted websites across departments.'
              : `${totalVerified} verified websites across ${departmentCount} departments.`}
          </h1>
          <p>
            Every organization below is automatically checked over HTTPS. Only links that respond
            successfully over encrypted HTTPS appear here—helping Muslim students, professionals,
            and community institutions rely on trustworthy primary sources.
          </p>
        </div>
        {stats?.lastVerifiedAt && (
          <div className="resource-count-pill">
            <ShieldCheck size={15} />
            <span>Checked {formatVerifiedDate(stats.lastVerifiedAt)}</span>
          </div>
        )}
      </div>

      <div className="directory-controls">
        <div className="search-input-wrap">
          <Search size={16} />
          <input
            type="search"
            className="field search-field"
            placeholder="Search verified websites by name, domain, or topic..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search verified directory"
          />
        </div>

        <div className="category-chip-bar" role="group" aria-label="Filter resources by department">
          <button
            type="button"
            className={`filter-pill ${department === 'All' ? 'filter-selected' : ''}`}
            onClick={() => setDepartment('All')}
          >
            All ({totalVerified})
          </button>
          {(stats?.departments ?? [])
            .filter((d) => d.verifiedCount > 0)
            .map((dept) => (
              <button
                key={dept.department}
                type="button"
                className={`filter-pill ${department === dept.department ? 'filter-selected' : ''}`}
                onClick={() => setDepartment(dept.department)}
              >
                {dept.department} ({dept.verifiedCount})
              </button>
            ))}
        </div>
      </div>

      {linksQuery.isLoading ? (
        <div className="directory-grid">
          {Array.from({ length: 9 }).map((_, idx) => (
            <div className="resource-card" key={idx}>
              <span className="skeleton-line w-28" style={{ height: 18, marginBottom: 10 }} />
              <span className="skeleton-line w-52" style={{ height: 14, marginBottom: 10 }} />
              <span className="skeleton-line w-20" style={{ height: 12 }} />
            </div>
          ))}
        </div>
      ) : links.length === 0 ? (
        <div className="empty-state">
          <h3>No verified websites match this filter</h3>
          <p>Try a different search term or browse all departments.</p>
          <button
            type="button"
            className="button button-outline"
            onClick={() => {
              setDepartment('All');
              setQuery('');
            }}
          >
            Show all resources
          </button>
        </div>
      ) : (
        <div className="directory-grid">
          {links.map((item) => (
            <article className="resource-card directory-card" key={item.id}>
              <div className="directory-card-top">
                <span className="category-label">{item.department}</span>
                {item.verified && (
                  <span className="verified-badge">
                    <ShieldCheck size={12} />
                    Verified {formatVerifiedDate(item.verifiedAt)} · HTTPS
                  </span>
                )}
              </div>

              <h3>{item.name}</h3>
              <span className="directory-domain">
                <Globe2 size={13} />
                {extractDomain(item.url)}
              </span>

              <p className="resource-card-desc">{item.description}</p>

              <div className="resource-card-footer">
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener nofollow"
                  className="card-action"
                >
                  Open website <ArrowUpRight size={14} />
                </a>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
