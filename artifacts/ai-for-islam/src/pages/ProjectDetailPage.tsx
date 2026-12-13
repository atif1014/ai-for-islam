import { useState } from 'react';
import { useUser } from '@clerk/react';
import { Link, useLocation, useRoute } from 'wouter';
import {
  ArrowLeft,
  Cpu,
  Heart,
  LoaderCircle,
  Milestone,
  Sparkles,
  UserPlus,
  UsersRound,
} from 'lucide-react';
import { useEngageProject, useProject } from '@/lib/platform-api';
import { MatchScoreRing } from '@/components/AiMatchingExperience';
import { ShareRow } from '@/components/ShareRow';
import { OfferHelpModal, type OfferTarget } from '@/components/OfferHelpModal';
import { useToast } from '@/hooks/use-toast';

function initials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export function ProjectDetailPage() {
  const [, params] = useRoute('/projects/:id');
  const projectId = params?.id ? Number(params.id) : null;
  const { isSignedIn } = useUser();
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const query = useProject(projectId);
  const engage = useEngageProject();
  const [offerTarget, setOfferTarget] = useState<OfferTarget | null>(null);

  const requireAuthForOffer = (actionLabel: string) => {
    const project = query.data;
    if (!project) return;
    if (!isSignedIn) {
      toast({
        title: 'Sign in or try a demo account to offer help',
        description: 'Pick Expert Helper, Project Lead, Student, or Judge in one click.',
      });
      setLocation('/sign-in#demo');
      return;
    }
    setOfferTarget({
      targetType: 'project',
      targetId: project.id,
      title: project.title,
      subtitle: `Led by ${project.ownerName ?? project.teamName}`,
      suggestedSkills: project.needs,
      actionLabel,
    });
  };

  const handleFollow = () => {
    const project = query.data;
    if (!project) return;
    if (!isSignedIn) {
      toast({
        title: 'Sign in or try a demo account to offer help',
        description: 'Sign in to follow projects and track milestones.',
      });
      setLocation('/sign-in#demo');
      return;
    }
    engage.mutate(
      { id: project.id, role: 'follower', note: 'Following project milestones' },
      {
        onSuccess: () => {
          toast({ title: `Following ${project.title}` });
          query.refetch();
        },
        onError: (err) => {
          toast({ title: 'Could not follow project', description: err.message, variant: 'destructive' });
        },
      },
    );
  };

  if (query.isLoading) {
    return (
      <div className="platform-page">
        <div className="loading-block" role="status">
          <span className="skeleton-line w-28" />
          <span className="skeleton-line w-52" />
        </div>
      </div>
    );
  }

  if (query.isError || !query.data) {
    return (
      <div className="platform-page">
        <Link href="/projects" className="text-link" style={{ marginBottom: 18, display: 'inline-flex', gap: 6, alignItems: 'center' }}>
          <ArrowLeft size={15} /> Back to all projects
        </Link>
        <div className="panel" style={{ padding: 28 }}>
          <h2>Project not found</h2>
          <p style={{ color: '#9FB0D0', marginTop: 8 }}>
            This project may have been removed or the link is incorrect.
          </p>
          <Link href="/projects" className="button button-primary" style={{ marginTop: 16 }}>
            Browse all projects
          </Link>
        </div>
      </div>
    );
  }

  const project = query.data;
  const activeContributors = project.contributors.filter((c) => c.role === 'helper' || c.role === 'member');
  const totalTeamCount = project.teamMembers.length + activeContributors.length;

  return (
    <div className="platform-page">
      <div style={{ marginBottom: 20 }}>
        <Link href="/projects" className="text-link" style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
          <ArrowLeft size={15} /> Back to Projects
        </Link>
      </div>

      <div className="page-heading">
        <div>
          <span className="eyebrow">{project.category} · {project.teamName}</span>
          <h1>{project.title}</h1>
          <p>{project.tagline}</p>
        </div>
        <div className="hero-actions" style={{ margin: 0 }}>
          <button
            type="button"
            className="button button-primary"
            onClick={() => requireAuthForOffer('Send offer of help')}
          >
            <UserPlus size={16} /> Offer help
          </button>
          <button
            type="button"
            className="button button-outline"
            disabled={engage.isPending}
            onClick={handleFollow}
          >
            {engage.isPending ? <LoaderCircle className="spin" size={15} /> : <Heart size={15} />}
            Follow ({project.followersCount})
          </button>
        </div>
      </div>

      <div className="project-detail-grid">
        <div className="project-detail-main">
          <section className="panel" style={{ padding: 24 }}>
            <span className="overline">Problem it solves</span>
            <p style={{ marginTop: 8, color: '#F2F7FF' }}>{project.problemSolved}</p>

            <div style={{ marginTop: 22 }}>
              <span className="overline overline-cyan">
                <Milestone size={12} /> Current milestone
              </span>
              <p style={{ marginTop: 8, color: '#9FB0D0' }}>{project.currentMilestone}</p>
            </div>

            <div className="project-progress" style={{ marginTop: 18 }}>
              <div className="project-progress-head">
                <span>Milestone progress</span>
                <b>{project.progress}%</b>
              </div>
              <div className="bar-track">
                <i style={{ width: `${project.progress}%` }} />
              </div>
            </div>

            <div style={{ marginTop: 22 }}>
              <span className="overline overline-cyan">Needs from the Ummah</span>
              <div className="needs-tags" style={{ marginTop: 8 }}>
                {project.needs.map((need) => (
                  <span key={need}>{need}</span>
                ))}
              </div>
            </div>

            <div style={{ marginTop: 22 }}>
              <span className="overline">
                <Cpu size={12} /> Tech &amp; AI stack
              </span>
              <div className="skill-tags" style={{ marginTop: 8 }}>
                {project.techStack.map((tech) => (
                  <span key={tech}>{tech}</span>
                ))}
              </div>
            </div>

            <div style={{ marginTop: 24, paddingTop: 16, borderTop: '1px solid rgba(159, 176, 208, 0.14)' }}>
              <ShareRow title={project.title} />
            </div>
          </section>

          <section className="panel" style={{ padding: 24 }}>
            <div className="panel-heading">
              <div>
                <span className="overline overline-cyan">AI Mentor Recommendations</span>
                <h2>Suggested mentors for this project</h2>
              </div>
            </div>
            <div className="match-list">
              {project.recommendedMentors.map((mentor) => (
                <div className="match-card" key={mentor.expertId}>
                  <div className="match-avatar">{initials(mentor.name)}</div>
                  <div className="match-content">
                    <b>{mentor.name}</b>
                    <small>
                      {mentor.profession}
                      {mentor.location ? ` · ${mentor.location}` : ''}
                    </small>
                    <div className="why-match-box">
                      <Sparkles size={13} />
                      <p>{mentor.reason}</p>
                    </div>
                    <div className="skill-tags">
                      {mentor.skills.slice(0, 4).map((s) => (
                        <span key={s}>{s}</span>
                      ))}
                    </div>
                  </div>
                  <div className="match-side">
                    <MatchScoreRing score={mentor.score} />
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <aside className="project-detail-aside">
          <section className="panel" style={{ padding: 22 }}>
            <span className="overline">Project lead</span>
            <div className="contributor-row" style={{ marginTop: 12 }}>
              <span className="contributor-avatar">{initials(project.ownerName ?? project.teamName)}</span>
              <div>
                <div className="demo-persona-name-row">
                  <b>{project.ownerName ?? project.teamName}</b>
                  {project.ownerIsDemo && <span className="demo-pill">DEMO</span>}
                </div>
                <small style={{ color: '#9FB0D0' }}>{project.teamName}</small>
              </div>
            </div>
          </section>

          <section className="panel" style={{ padding: 22 }}>
            <div className="panel-heading" style={{ marginBottom: 14 }}>
              <div>
                <span className="overline overline-cyan">Team &amp; Contributors</span>
                <h3 style={{ marginTop: 4 }}>{totalTeamCount} builders</h3>
              </div>
              <UsersRound size={18} style={{ color: '#7FEFF2' }} />
            </div>

            <div className="contributors-list">
              {project.teamMembers.map((memberName) => (
                <div className="contributor-row" key={`core-${memberName}`}>
                  <span className="contributor-avatar">{initials(memberName)}</span>
                  <div>
                    <b>{memberName}</b>
                    <small style={{ display: 'block', color: '#9FB0D0' }}>Core team</small>
                  </div>
                </div>
              ))}
              {activeContributors.map((c) => (
                <div className="contributor-row" key={`contrib-${c.id}`}>
                  <span className="contributor-avatar contributor-avatar-helper">{initials(c.memberName)}</span>
                  <div>
                    <div className="demo-persona-name-row">
                      <b>{c.memberName}</b>
                      {c.isDemo && <span className="demo-pill">DEMO</span>}
                    </div>
                    <small style={{ display: 'block', color: '#9FB0D0' }}>
                      Accepted {c.role}{c.note ? ` · ${c.note}` : ''}
                    </small>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              className="button button-primary"
              style={{ width: '100%', marginTop: 18 }}
              onClick={() => requireAuthForOffer('Offer to join team')}
            >
              <UserPlus size={15} /> Offer help / Join team
            </button>
          </section>
        </aside>
      </div>

      {offerTarget && (
        <OfferHelpModal target={offerTarget} onClose={() => setOfferTarget(null)} />
      )}
    </div>
  );
}
