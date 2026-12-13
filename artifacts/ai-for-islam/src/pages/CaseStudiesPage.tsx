import { Link } from 'wouter';
import { ArrowRight, BookOpen, Calendar, MapPin, UsersRound } from 'lucide-react';
import { useCaseStudies } from '@/lib/platform-api';

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function CaseStudiesPage() {
  const query = useCaseStudies();

  return (
    <div className="platform-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">Community Knowledge · Research-Style Reports</span>
          <h1>Case Studies</h1>
          <p>
            Documented outcomes from completed community projects—what problem was tackled, which
            AI tools helped, what worked, and lessons other masjids and teams can reuse.
          </p>
        </div>
        <Link href="/projects" className="button button-primary">
          Explore active projects <ArrowRight size={15} />
        </Link>
      </div>

      {query.isLoading ? (
        <div className="loading-block" role="status">
          <span className="skeleton-line w-28" />
          <span className="skeleton-line w-52" />
        </div>
      ) : (query.data ?? []).length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">
            <BookOpen size={24} />
          </span>
          <h3>No case studies published yet</h3>
          <p>When a project reaches Completed, its lead can publish a reusable public case study.</p>
        </div>
      ) : (
        <div className="case-studies-grid">
          {(query.data ?? []).map((study) => (
            <article className="panel case-study-card" key={study.id}>
              <div className="need-card-top">
                <span className="category-label">{study.projectCategory}</span>
                {study.isDemo && <span className="demo-pill">Demo data</span>}
              </div>
              <h2>
                <Link href={`/projects/${study.projectId}/case-study`} className="project-title-link">
                  {study.projectTitle}
                </Link>
              </h2>
              <p className="case-study-excerpt">{study.outcome}</p>

              <div className="skill-tags" style={{ marginTop: 12 }}>
                {(study.toolsUsed ?? []).slice(0, 5).map((tool) => (
                  <span key={tool}>{tool}</span>
                ))}
              </div>

              <div className="case-study-meta">
                <span>
                  <UsersRound size={13} /> {study.authors.length} contributors
                </span>
                {study.projectCity && (
                  <span>
                    <MapPin size={13} /> {study.projectCity}
                    {study.projectCountry ? `, ${study.projectCountry}` : ''}
                  </span>
                )}
                <span>
                  <Calendar size={13} /> Published {formatDate(study.publishedAt)}
                </span>
              </div>

              <Link href={`/projects/${study.projectId}/case-study`} className="card-action">
                Read full case study <ArrowRight size={14} />
              </Link>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
