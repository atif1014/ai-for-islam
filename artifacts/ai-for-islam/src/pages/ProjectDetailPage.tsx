import { useState } from 'react';
import { useUser } from '@clerk/react';
import { Link, useLocation, useRoute } from 'wouter';
import {
  ArrowLeft,
  BookOpen,
  ClipboardCheck,
  Clock3,
  Cpu,
  Edit3,
  Heart,
  LoaderCircle,
  MapPin,
  Milestone,
  Search,
  Send,
  Sparkles,
  UserPlus,
  UsersRound,
  Video,
} from 'lucide-react';
import { useGetCommunitySession, useListExperts } from '@workspace/api-client-react';
import {
  useCreateHelpOffer,
  useCreateVolunteerRole,
  useDecideVolunteerApplication,
  useEngageProject,
  useEngagements,
  useProject,
  useUpdateProject,
  useVolunteerRoles,
  type ClosestMatchItem,
} from '@/lib/platform-api';
import { MatchScoreRing } from '@/components/AiMatchingExperience';
import { ShareRow } from '@/components/ShareRow';
import { OfferHelpModal, type OfferTarget } from '@/components/OfferHelpModal';
import { ProjectBriefWizard } from '@/components/ProjectBriefWizard';
import { EngagementTrackerPanel } from '@/components/EngagementTrackerPanel';
import { WriteCaseStudyModal } from '@/pages/CaseStudyDetailPage';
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

const PUBLIC_STATUS_LABEL: Record<string, string> = {
  open: 'Open',
  matched_in_progress: 'Matched, in progress',
  completed: 'Completed',
};

const BRIEF_STATUS_LABEL: Record<string, string> = {
  idea: 'Early idea',
  started: 'Started / pilot',
  stuck: 'Stuck on a blocker',
  needs_scaling: 'Needs scaling',
};

const MEETING_PREF_LABEL: Record<string, string> = {
  online: 'Online only',
  in_person: 'In person preferred',
  either: 'Online or in person',
};

export function ProjectDetailPage() {
  const [, params] = useRoute('/projects/:id');
  const projectId = params?.id ? Number(params.id) : null;
  const { isSignedIn } = useUser();
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const session = useGetCommunitySession({ query: { enabled: Boolean(isSignedIn), queryKey: ['/api/community/session'] } });
  const query = useProject(projectId);
  const engage = useEngageProject();
  const updateProject = useUpdateProject();
  const inviteMutation = useCreateHelpOffer();

  const [activeTab, setActiveTab] = useState<'overview' | 'tracker'>('overview');
  const [offerTarget, setOfferTarget] = useState<OfferTarget | null>(null);
  const [showEditBrief, setShowEditBrief] = useState(false);
  const [showWriteCaseStudy, setShowWriteCaseStudy] = useState(false);
  const [invitingExpertId, setInvitingExpertId] = useState<number | null>(null);
  const [teamInviteQuery, setTeamInviteQuery] = useState('');
  const allExperts = useListExperts();
  const projectVolRoles = useVolunteerRoles(projectId);
  const createVolRole = useCreateVolunteerRole();
  const decideVolApp = useDecideVolunteerApplication();
  const [showPostVolRole, setShowPostVolRole] = useState(false);
  const [volTitle, setVolTitle] = useState('');
  const [volDesc, setVolDesc] = useState('');
  const [volSkills, setVolSkills] = useState('Prompt design, Testing');
  const [volHours, setVolHours] = useState('2');
  const [volFormat, setVolFormat] = useState<'online' | 'in_person' | 'either'>('online');

  const project = query.data;
  const engagementsQuery = useEngagements(
    Boolean(isSignedIn && project?.isTeamMember && activeTab === 'tracker'),
    projectId,
  );

  const requireAuthForOffer = (actionLabel: string) => {
    if (!project) return;
    if (!isSignedIn) {
      toast({
        title: 'Sign in or try a demo account to offer help',
        description: 'Pick Expert Helper, Project Lead, Student, or Judge in one click.',
      });
      setLocation('/sign-in#demo');
      return;
    }
    const briefSkills =
      project.helpSkills && project.helpSkills.length > 0 ? project.helpSkills : project.needs;
    setOfferTarget({
      targetType: 'project',
      targetId: project.id,
      title: project.title,
      subtitle: `Led by ${project.ownerName ?? project.teamName}`,
      suggestedSkills: briefSkills,
      defaultHoursPerWeek: project.hoursPerWeek ?? 3,
      actionLabel,
    });
  };

  const handleInviteExpert = (match: ClosestMatchItem) => {
    if (!project) return;
    setInvitingExpertId(match.expertId);
    inviteMutation.mutate(
      {
        targetType: 'project',
        targetId: project.id,
        direction: 'invite',
        expertId: match.expertId,
        message: `Hi ${match.name}, your background in ${match.profession} closely matches our brief for ${project.title}. Would you be open to helping (${project.hoursPerWeek ?? 2} hrs/wk)?`,
        skills: match.skills.slice(0, 3).join(', '),
        hoursPerWeek: project.hoursPerWeek ?? 2,
      },
      {
        onSuccess: () => {
          toast({
            title: `Invited ${match.name}`,
            description: 'They have been notified and can accept or decline in Requests.',
          });
        },
        onError: (err) => {
          toast({ title: 'Could not send invite', description: err.message, variant: 'destructive' });
        },
        onSettled: () => setInvitingExpertId(null),
      },
    );
  };

  const handleFollow = () => {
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

  if (query.isError || !project) {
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

  const activeContributors = project.contributors.filter((c) => c.role === 'helper' || c.role === 'member');
  const totalTeamCount = project.teamMembers.length + activeContributors.length;
  const publicStatusKey = project.publicStatus ?? 'open';
  const isCompleted = publicStatusKey === 'completed';

  return (
    <div className="platform-page">
      <div style={{ marginBottom: 20 }}>
        <Link href="/projects" className="text-link" style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
          <ArrowLeft size={15} /> Back to Projects
        </Link>
      </div>

      <div className="page-heading">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 6 }}>
            <span className="eyebrow" style={{ margin: 0 }}>{project.category} · {project.teamName}</span>
            <span
              className={`status-pill ${
                isCompleted
                  ? 'status-completed'
                  : publicStatusKey === 'matched_in_progress'
                    ? 'status-in_progress'
                    : 'status-open'
              }`}
            >
              {PUBLIC_STATUS_LABEL[publicStatusKey] ?? 'Open'}
            </span>
          </div>
          <h1>{project.title}</h1>
          <p>{project.tagline}</p>
        </div>
        <div className="hero-actions" style={{ margin: 0 }}>
          {project.hasCaseStudy && (
            <Link href={`/projects/${project.id}/case-study`} className="button button-primary">
              <BookOpen size={15} /> View case study
            </Link>
          )}
          {isCompleted && project.isOwner && !project.hasCaseStudy && (
            <button
              type="button"
              className="button button-primary"
              onClick={() => setShowWriteCaseStudy(true)}
            >
              <BookOpen size={15} /> Write case study
            </button>
          )}
          <button
            type="button"
            className={`button ${project.hasCaseStudy ? 'button-outline' : 'button-primary'}`}
            onClick={() => requireAuthForOffer('Send offer of help')}
          >
            <UserPlus size={16} /> Offer help
          </button>
          {project.isOwner && (
            <button
              type="button"
              className="button button-outline"
              onClick={() => setShowEditBrief(true)}
            >
              <Edit3 size={15} /> Edit brief
            </button>
          )}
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

      {/* Team-only Tracker Tab */}
      {project.isTeamMember && (
        <div className="tabs" role="tablist" aria-label="Project sections" style={{ marginBottom: 22 }}>
          <button
            role="tab"
            type="button"
            aria-selected={activeTab === 'overview'}
            className={activeTab === 'overview' ? 'tab-active' : ''}
            onClick={() => setActiveTab('overview')}
          >
            Overview &amp; Project Brief
          </button>
          <button
            role="tab"
            type="button"
            aria-selected={activeTab === 'tracker'}
            className={activeTab === 'tracker' ? 'tab-active' : ''}
            onClick={() => setActiveTab('tracker')}
          >
            <ClipboardCheck size={14} style={{ display: 'inline', marginRight: 5 }} />
            Tracker (Team only)
          </button>
        </div>
      )}

      {activeTab === 'tracker' && project.isTeamMember ? (
        <div>
          {engagementsQuery.isLoading ? (
            <div className="loading-block" role="status">
              <span className="skeleton-line w-28" />
              <span className="skeleton-line w-52" />
            </div>
          ) : (engagementsQuery.data ?? []).length === 0 ? (
            <div className="panel" style={{ padding: 28 }}>
              <h3>No active engagements on this project yet</h3>
              <p style={{ color: '#9FB0D0', marginTop: 6 }}>
                Accept a help offer in Requests or invite one of the Closest Matches on the Overview tab to start tracking meetings and outcomes.
              </p>
            </div>
          ) : (
            <div className="tracker-list">
              {(engagementsQuery.data ?? []).map((eng) => (
                <EngagementTrackerPanel
                  key={eng.id}
                  engagement={eng}
                  currentMemberId={session.data?.id ? Number(session.data.id) : null}
                  showProjectLink={false}
                />
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="project-detail-grid">
          <div className="project-detail-main">
            {/* Project Brief Card */}
            <section className="panel project-brief-card" style={{ padding: 24 }}>
              <div className="panel-heading" style={{ marginBottom: 16 }}>
                <div>
                  <span className="overline overline-cyan">Project brief</span>
                  <h2 style={{ marginTop: 4 }}>What this project needs before you offer help</h2>
                </div>
                {project.currentStatus && (
                  <span className="status-pill status-in_progress">
                    {BRIEF_STATUS_LABEL[project.currentStatus] ?? project.currentStatus}
                  </span>
                )}
              </div>

              <div className="brief-section-grid">
                <div className="brief-section">
                  <span className="overline">1. Problem &amp; affected community</span>
                  <p style={{ marginTop: 6, color: '#F2F7FF' }}>
                    {project.problemSummary || project.problemSolved}
                  </p>
                  {(project.affectedCommunity || project.peopleAffectedEstimate) && (
                    <p style={{ marginTop: 8, color: '#9FB0D0', fontSize: 13 }}>
                      <b>Who is affected:</b> {project.affectedCommunity || 'Local Muslim community'}
                      {project.peopleAffectedEstimate
                        ? ` (~${project.peopleAffectedEstimate.toLocaleString()} people)`
                        : ''}
                    </p>
                  )}
                </div>

                <div className="brief-section">
                  <span className="overline">2. Current situation &amp; what was tried</span>
                  <p style={{ marginTop: 6, color: '#9FB0D0' }}>
                    {project.triedBefore || 'Early prototyping underway with local community volunteers.'}
                  </p>
                  <p style={{ marginTop: 8, color: '#F2F7FF', fontSize: 14 }}>
                    <Milestone size={13} style={{ display: 'inline', marginRight: 5, color: '#7FEFF2' }} />
                    <b>Current milestone:</b> {project.currentMilestone}
                  </p>
                </div>

                <div className="brief-section">
                  <span className="overline overline-cyan">3. Help needed &amp; community benefit</span>
                  <div className="needs-tags" style={{ marginTop: 8 }}>
                    {(project.helpSkills && project.helpSkills.length > 0
                      ? project.helpSkills
                      : project.needs
                    ).map((sk) => (
                      <span key={sk}>{sk}</span>
                    ))}
                  </div>
                  <p style={{ marginTop: 10, color: '#9FB0D0', fontSize: 13 }}>
                    <Clock3 size={13} style={{ display: 'inline', marginRight: 5 }} />
                    <b>Estimated commitment:</b> {project.hoursPerWeek ?? 3} hrs / week
                  </p>
                  {project.communityBenefit && (
                    <p style={{ marginTop: 6, color: '#F2F7FF', fontSize: 14 }}>
                      <b>Community benefit:</b> {project.communityBenefit}
                    </p>
                  )}
                </div>

                <div className="brief-section">
                  <span className="overline">4. Logistics &amp; meeting preference</span>
                  <div className="brief-logistics-row">
                    <span>
                      <MapPin size={14} />{' '}
                      {[project.city, project.region, project.country].filter(Boolean).join(', ') || 'Remote / Global'}
                    </span>
                    <span>
                      <Video size={14} />{' '}
                      {MEETING_PREF_LABEL[project.meetingPreference ?? 'either'] ?? 'Online or in person'}
                    </span>
                    <span>
                      <Clock3 size={14} /> Timeline: {project.timelineUrgency || 'Flexible'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="project-progress" style={{ marginTop: 20 }}>
                <div className="project-progress-head">
                  <span>Milestone progress</span>
                  <b>{project.progress}%</b>
                </div>
                <div className="bar-track">
                  <i style={{ width: `${project.progress}%` }} />
                </div>
              </div>

              <div style={{ marginTop: 20 }}>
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

            {/* Closest Matches (Skills + Location Factor + Invite to help) */}
            <section className="panel" style={{ padding: 24 }}>
              <div className="panel-heading">
                <div>
                  <span className="overline overline-cyan">Skills + Location Ranking</span>
                  <h2>Closest matches</h2>
                </div>
              </div>
              <div className="match-list">
                {(project.closestMatches ?? []).map((match) => (
                  <div className="match-card" key={match.expertId}>
                    <div className="match-avatar">{initials(match.name)}</div>
                    <div className="match-content">
                      <div className="demo-persona-name-row">
                        <b>{match.name}</b>
                        <span className="status-pill status-in_progress" style={{ fontSize: 11 }}>
                          {match.meetingMode}
                        </span>
                      </div>
                      <small>
                        {match.profession}
                        {match.location ? ` · ${match.location}` : ''}
                      </small>
                      <div className="why-match-box">
                        <Sparkles size={13} />
                        <ul className="why-match-list">
                          {match.whyMatch.map((bullet) => (
                            <li key={bullet}>{bullet}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="skill-tags">
                        {match.skills.slice(0, 4).map((s) => (
                          <span key={s}>{s}</span>
                        ))}
                      </div>
                    </div>
                    <div className="match-side">
                      <MatchScoreRing score={match.score} />
                      {(project.isOwner || project.isTeamMember) && (
                        <button
                          type="button"
                          className="button button-outline button-compact"
                          style={{ marginTop: 8 }}
                          disabled={invitingExpertId === match.expertId}
                          onClick={() => handleInviteExpert(match)}
                        >
                          {invitingExpertId === match.expertId ? (
                            <LoaderCircle className="spin" size={13} />
                          ) : (
                            <Send size={13} />
                          )}
                          Invite to help
                        </button>
                      )}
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
                  <span className="overline overline-cyan">Who is helping</span>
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
                        Accepted {c.role}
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

            {(project.isOwner || project.isTeamMember) && (
              <section className="panel" style={{ padding: 22, marginTop: 16 }}>
                <span className="overline overline-cyan">Build your team</span>
                <h3 style={{ marginTop: 4, marginBottom: 8 }}>Invite experts to team</h3>
                <label className="search-field" style={{ marginBottom: 10 }}>
                  <Search size={14} />
                  <input
                    aria-label="Search experts by skill or name"
                    placeholder="Search skill (React, LLM, legal)…"
                    value={teamInviteQuery}
                    onChange={(e) => setTeamInviteQuery(e.target.value)}
                  />
                </label>
                <div className="contributors-list">
                  {(allExperts.data ?? [])
                    .filter((exp) => {
                      const q = teamInviteQuery.trim().toLowerCase();
                      if (!q) return true;
                      return `${exp.name} ${exp.profession} ${exp.skills.join(' ')} ${exp.location}`
                        .toLowerCase()
                        .includes(q);
                    })
                    .slice(0, 4)
                    .map((exp) => (
                      <div
                        className="contributor-row"
                        key={`inv-exp-${exp.id}`}
                        style={{ justifyContent: 'space-between', alignItems: 'center' }}
                      >
                        <div style={{ minWidth: 0 }}>
                          <b style={{ fontSize: 13 }}>{exp.name}</b>
                          <small style={{ display: 'block', color: '#9FB0D0', fontSize: 12 }}>
                            {exp.profession}
                          </small>
                        </div>
                        <button
                          type="button"
                          className="button button-outline button-compact"
                          disabled={invitingExpertId === exp.id}
                          onClick={() => {
                            setInvitingExpertId(exp.id);
                            inviteMutation.mutate(
                              {
                                targetType: 'project',
                                targetId: project.id,
                                direction: 'invite',
                                expertId: exp.id,
                                message: `You are invited to join the team on ${project.title}.`,
                                skills: exp.skills.slice(0, 3).join(', '),
                                hoursPerWeek: project.hoursPerWeek ?? 3,
                              },
                              {
                                onSuccess: () => {
                                  setInvitingExpertId(null);
                                  toast({
                                    title: `Invited ${exp.name} to team`,
                                    description: 'They can accept in Requests to join the project team.',
                                  });
                                },
                                onError: (err) => {
                                  setInvitingExpertId(null);
                                  toast({
                                    title: 'Could not send invite',
                                    description: err.message,
                                    variant: 'destructive',
                                  });
                                },
                              },
                            );
                          }}
                        >
                          {invitingExpertId === exp.id ? <LoaderCircle className="spin" size={12} /> : <Send size={12} />}
                          Invite to team
                        </button>
                      </div>
                    ))}
                </div>
              </section>
            )}

            {/* Volunteer Roles (Post & review applications for Owner / Accepted Lead) */}
            {(project.isOwner || project.isTeamMember || (projectVolRoles.data ?? []).length > 0) && (
              <section className="panel" style={{ padding: 22, marginTop: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                  <div>
                    <span className="overline overline-cyan">Student &amp; Volunteer Roles</span>
                    <h3 style={{ marginTop: 2 }}>Open volunteer roles</h3>
                  </div>
                  {(project.isOwner || project.isTeamMember) && (
                    <button
                      type="button"
                      className="button button-outline button-compact"
                      onClick={() => setShowPostVolRole((v) => !v)}
                    >
                      {showPostVolRole ? 'Close' : '+ Post role'}
                    </button>
                  )}
                </div>

                {showPostVolRole && (
                  <form
                    className="tracker-inline-form"
                    style={{ marginBottom: 12 }}
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!projectId) return;
                      createVolRole.mutate(
                        {
                          projectId,
                          title: volTitle.trim(),
                          description: volDesc.trim(),
                          skills: volSkills.split(',').map((s) => s.trim()).filter(Boolean),
                          hoursPerWeek: Number(volHours) || 2,
                          format: volFormat,
                          city: project.city ?? null,
                        },
                        {
                          onSuccess: () => {
                            setShowPostVolRole(false);
                            setVolTitle('');
                            setVolDesc('');
                            toast({ title: 'Volunteer role posted', description: 'Students can now apply in Community.' });
                          },
                          onError: (err) => {
                            toast({ title: 'Could not post role', description: err.message, variant: 'destructive' });
                          },
                        },
                      );
                    }}
                  >
                    <input
                      required
                      minLength={3}
                      className="field"
                      placeholder="Role title (e.g. Volunteer: FAQ content tester)"
                      value={volTitle}
                      onChange={(e) => setVolTitle(e.target.value)}
                    />
                    <textarea
                      required
                      minLength={10}
                      rows={2}
                      className="field"
                      placeholder="What will the volunteer help with?"
                      value={volDesc}
                      onChange={(e) => setVolDesc(e.target.value)}
                    />
                    <div className="form-grid">
                      <input className="field" placeholder="Skills (comma-separated)" value={volSkills} onChange={(e) => setVolSkills(e.target.value)} />
                      <input type="number" min="1" max="20" className="field" value={volHours} onChange={(e) => setVolHours(e.target.value)} />
                    </div>
                    <select className="field" value={volFormat} onChange={(e) => setVolFormat(e.target.value as 'online' | 'in_person' | 'either')}>
                      <option value="online">Online</option>
                      <option value="in_person">In person</option>
                      <option value="either">Online or in person</option>
                    </select>
                    <button type="submit" className="button button-primary button-compact" disabled={createVolRole.isPending}>
                      Publish volunteer role
                    </button>
                  </form>
                )}

                <div style={{ display: 'grid', gap: 10 }}>
                  {(projectVolRoles.data ?? []).map((vr) => (
                    <div className="upcoming-meeting-card" key={vr.id}>
                      <b>{vr.title}</b>
                      <small style={{ display: 'block', color: '#9FB0D0', marginTop: 2 }}>
                        {vr.hoursPerWeek} hrs/wk · {vr.format} · {vr.applicationsCount} applicant(s)
                      </small>
                      {vr.canManage && vr.applications.length > 0 && (
                        <div style={{ marginTop: 8, display: 'grid', gap: 6 }}>
                          {vr.applications.map((app) => (
                            <div key={app.id} style={{ padding: 8, borderRadius: 8, background: '#050A1F' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                                <b style={{ fontSize: 12 }}>{app.applicantName}</b>
                                <span className="demo-pill">{app.status}</span>
                              </div>
                              <small style={{ display: 'block', color: '#9FB0D0', marginTop: 3 }}>{app.message}</small>
                              {app.status === 'pending' && (
                                <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                                  <button
                                    type="button"
                                    className="button button-primary button-compact"
                                    onClick={() =>
                                      decideVolApp.mutate(
                                        { applicationId: app.id, status: 'accepted' },
                                        {
                                          onSuccess: () => {
                                            query.refetch();
                                            toast({ title: `Accepted ${app.applicantName}`, description: 'Added to the project team.' });
                                          },
                                        },
                                      )
                                    }
                                  >
                                    Accept
                                  </button>
                                  <button
                                    type="button"
                                    className="button button-outline button-compact"
                                    onClick={() => decideVolApp.mutate({ applicationId: app.id, status: 'declined' })}
                                  >
                                    Decline
                                  </button>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}
          </aside>
        </div>
      )}

      {offerTarget && (
        <OfferHelpModal target={offerTarget} onClose={() => setOfferTarget(null)} />
      )}

      {showEditBrief && (
        <ProjectBriefWizard
          mode="edit-project"
          initialValues={project}
          isPending={updateProject.isPending}
          onClose={() => setShowEditBrief(false)}
          onSubmit={(values) => {
            updateProject.mutate(
              { id: project.id, data: values },
              {
                onSuccess: () => {
                  setShowEditBrief(false);
                  toast({ title: 'Project brief updated' });
                  query.refetch();
                },
                onError: (err) => {
                  toast({ title: 'Could not update brief', description: err.message, variant: 'destructive' });
                },
              },
            );
          }}
        />
      )}

      {showWriteCaseStudy && (
        <WriteCaseStudyModal
          project={project}
          onClose={() => setShowWriteCaseStudy(false)}
          onPublished={() => setLocation(`/projects/${project.id}/case-study`)}
        />
      )}
    </div>
  );
}
