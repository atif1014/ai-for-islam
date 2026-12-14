import { useState } from 'react';
import { Link, useLocation } from 'wouter';
import {
  ArrowRight,
  Building2,
  CalendarCheck2,
  ClipboardCheck,
  LoaderCircle,
  Plus,
  Send,
  Sparkles,
  Trash2,
  UsersRound,
} from 'lucide-react';
import {
  useAddOrgTeamMember,
  useCreateHelpOffer,
  useCreateProject,
  useDeleteOrgTeamMember,
  useOrgHome,
} from '@/lib/platform-api';
import { ProjectBriefWizard } from '@/components/ProjectBriefWizard';
import { useToast } from '@/hooks/use-toast';

export function OrgHomePage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const home = useOrgHome(true);
  const createProject = useCreateProject();
  const inviteOffer = useCreateHelpOffer();
  const addTeam = useAddOrgTeamMember();
  const removeTeam = useDeleteOrgTeamMember();

  const [showWizard, setShowWizard] = useState(false);
  const [invitingKey, setInvitingKey] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('');
  const [newEmail, setNewEmail] = useState('');

  if (home.isLoading) {
    return (
      <div className="platform-page">
        <div className="loading-block">Loading organization workspace…</div>
      </div>
    );
  }

  const org = home.data?.organization;
  const projects = home.data?.projects ?? [];
  const upcoming = home.data?.upcomingMeetings ?? [];

  return (
    <div className="platform-page">
      <div className="page-heading">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span className="eyebrow">Organizations &amp; community centres</span>
            {org?.isDemo && <span className="demo-pill">Demo data</span>}
          </div>
          <h1>{org?.name ?? 'Organization Workspace'}</h1>
          <p>
            {org
              ? `${org.leadName} (${org.leadRole}) · ${org.city}, ${org.country}. ${org.description}`
              : 'Post community needs with a structured brief, invite matched Muslim experts, and track every engagement.'}
          </p>
        </div>
        <button type="button" className="button button-primary" onClick={() => setShowWizard(true)}>
          <Plus size={16} /> Post a new need
        </button>
      </div>

      {/* Summary strip */}
      <div className="impact-metrics-six" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', marginBottom: 24 }}>
        <div className="panel" style={{ padding: 18 }}>
          <span className="overline">Active needs &amp; projects</span>
          <b style={{ display: 'block', fontSize: 26, marginTop: 4 }}>{projects.length}</b>
        </div>
        <div className="panel" style={{ padding: 18 }}>
          <span className="overline overline-cyan">Pending invites</span>
          <b style={{ display: 'block', fontSize: 26, marginTop: 4 }}>{home.data?.pendingInvitesCount ?? 0}</b>
        </div>
        <div className="panel" style={{ padding: 18 }}>
          <span className="overline">Active engagements</span>
          <b style={{ display: 'block', fontSize: 26, marginTop: 4 }}>{home.data?.activeEngagementsCount ?? 0}</b>
        </div>
        <div className="panel" style={{ padding: 18 }}>
          <span className="overline">Upcoming meetings</span>
          <b style={{ display: 'block', fontSize: 26, marginTop: 4 }}>{upcoming.length}</b>
        </div>
      </div>

      {/* Needs & Projects list with top matched experts per need */}
      <section style={{ marginBottom: 28 }}>
        <div className="panel-heading" style={{ marginBottom: 14 }}>
          <div>
            <span className="overline overline-cyan">Your Needs &amp; Projects</span>
            <h2>Manage needs, matches &amp; invites</h2>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <Link href="/requests" className="button button-outline button-compact">
              Requests &amp; invites
            </Link>
            <Link href="/tracker" className="button button-outline button-compact">
              <ClipboardCheck size={14} /> Tracker
            </Link>
          </div>
        </div>

        <div style={{ display: 'grid', gap: 18 }}>
          {projects.map((proj) => (
            <article className="panel" style={{ padding: 24 }} key={proj.id}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                <div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                    <span className="category-label">{proj.category}</span>
                    <span
                      className={`status-pill ${
                        proj.publicStatus === 'completed'
                          ? 'status-completed'
                          : proj.publicStatus === 'matched_in_progress'
                            ? 'status-in_progress'
                            : 'status-open'
                      }`}
                    >
                      {proj.publicStatus === 'completed'
                        ? 'Completed'
                        : proj.publicStatus === 'matched_in_progress'
                          ? 'Matched, in progress'
                          : 'Open'}
                    </span>
                  </div>
                  <Link href={`/projects/${proj.id}`} className="project-title-link">
                    <h3 style={{ marginTop: 8 }}>{proj.title}</h3>
                  </Link>
                  <p style={{ color: '#9FB0D0', marginTop: 4, fontSize: 14 }}>{proj.tagline}</p>
                </div>
                <Link href={`/projects/${proj.id}`} className="button button-outline button-compact">
                  Open brief &amp; tracker <ArrowRight size={14} />
                </Link>
              </div>

              {proj.topMatches && proj.topMatches.length > 0 && (
                <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid rgba(127, 239, 242, 0.14)' }}>
                  <span className="overline overline-cyan" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
                    <Sparkles size={13} /> Top matched experts for this need
                  </span>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 10 }}>
                    {proj.topMatches.map((m) => {
                      const key = `${proj.id}-${m.expertId}`;
                      return (
                        <div className="upcoming-meeting-card" key={key}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                            <b>{m.name}</b>
                            <span className="demo-pill">{m.score}%</span>
                          </div>
                          <small style={{ color: '#9FB0D0', display: 'block', marginTop: 2 }}>{m.profession}</small>
                          <small style={{ color: '#7FEFF2', display: 'block', marginTop: 4 }}>
                            {m.whyMatch.slice(0, 2).join(' · ')}
                          </small>
                          <div style={{ marginTop: 10 }}>
                            {m.pendingInviteId ? (
                              <span className="status-pill status-in_progress">Invite pending</span>
                            ) : (
                              <button
                                type="button"
                                className="button button-outline button-compact"
                                disabled={invitingKey === key}
                                onClick={() => {
                                  setInvitingKey(key);
                                  inviteOffer.mutate(
                                    {
                                      targetType: 'project',
                                      targetId: proj.id,
                                      direction: 'invite',
                                      expertId: m.expertId,
                                      message: `${org?.name ?? 'Our organization'} would love your help leading ${proj.title}.`,
                                      skills: m.skills.slice(0, 3).join(', '),
                                      hoursPerWeek: proj.hoursPerWeek ?? 4,
                                    },
                                    {
                                      onSuccess: () => {
                                        setInvitingKey(null);
                                        home.refetch();
                                        toast({ title: `Invited ${m.name}`, description: 'They can accept in Requests.' });
                                      },
                                      onError: (err) => {
                                        setInvitingKey(null);
                                        toast({ title: 'Could not invite', description: err.message, variant: 'destructive' });
                                      },
                                    },
                                  );
                                }}
                              >
                                {invitingKey === key ? <LoaderCircle className="spin" size={12} /> : <Send size={12} />}
                                Invite
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>
      </section>

      {/* Upcoming meetings + Org team members */}
      <div className="project-detail-grid">
        <section className="panel" style={{ padding: 22 }}>
          <div className="panel-heading" style={{ marginBottom: 14 }}>
            <div>
              <span className="overline overline-cyan">Organization Team</span>
              <h3>
                <UsersRound size={16} style={{ display: 'inline', marginRight: 6 }} />
                Staff &amp; coordinators
              </h3>
            </div>
          </div>

          <div className="contributors-list" style={{ marginBottom: 16 }}>
            {(org?.teamMembers ?? []).map((tm) => (
              <div className="contributor-row" key={tm.id} style={{ justifyContent: 'space-between' }}>
                <div>
                  <b>{tm.name}</b>
                  <small style={{ display: 'block', color: '#9FB0D0' }}>
                    {tm.role}{tm.email ? ` · ${tm.email}` : ''}
                  </small>
                </div>
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`Remove ${tm.name}`}
                  onClick={() => removeTeam.mutate(tm.id)}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>

          <form
            className="tracker-inline-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (!newName.trim()) return;
              addTeam.mutate(
                { name: newName.trim(), role: newRole.trim(), email: newEmail.trim() || null },
                {
                  onSuccess: () => {
                    setNewName('');
                    setNewRole('');
                    setNewEmail('');
                    toast({ title: 'Team member added' });
                  },
                },
              );
            }}
          >
            <div className="form-grid">
              <input className="field" required placeholder="Name" value={newName} onChange={(e) => setNewName(e.target.value)} />
              <input className="field" placeholder="Role (e.g. Coordinator)" value={newRole} onChange={(e) => setNewRole(e.target.value)} />
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <input className="field" placeholder="Email (optional)" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} />
              <button type="submit" className="button button-primary button-compact" disabled={addTeam.isPending}>
                <Plus size={13} /> Add
              </button>
            </div>
          </form>
        </section>

        <section className="panel" style={{ padding: 22 }}>
          <div className="panel-heading" style={{ marginBottom: 14 }}>
            <div>
              <span className="overline overline-cyan">Schedule</span>
              <h3>
                <CalendarCheck2 size={16} style={{ display: 'inline', marginRight: 6 }} />
                Upcoming meetings
              </h3>
            </div>
            <Link href="/tracker" className="text-link" style={{ fontSize: 13 }}>
              Full tracker <ArrowRight size={13} />
            </Link>
          </div>
          {upcoming.length === 0 ? (
            <p style={{ color: '#9FB0D0', fontSize: 14 }}>
              No confirmed meetings yet. Once an invited expert accepts, propose or confirm a session in Tracker.
            </p>
          ) : (
            <div style={{ display: 'grid', gap: 10 }}>
              {upcoming.map((m) => (
                <div className="upcoming-meeting-card" key={m.id}>
                  <b>{m.projectTitle}</b>
                  <small style={{ color: '#9FB0D0', display: 'block', marginTop: 3 }}>
                    with {m.helperName} · {new Date(m.startsAt).toLocaleString()}
                  </small>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {showWizard && (
        <ProjectBriefWizard
          mode="create-project"
          isPending={createProject.isPending}
          onClose={() => setShowWizard(false)}
          onSubmit={(values) => {
            createProject.mutate(values, {
              onSuccess: (created) => {
                setShowWizard(false);
                home.refetch();
                toast({ title: 'Need posted', description: `${created.title} is now live.` });
                if (created?.id) setLocation(`/projects/${created.id}`);
              },
              onError: (err) => {
                toast({ title: 'Could not post need', description: err.message, variant: 'destructive' });
              },
            });
          }}
        />
      )}
    </div>
  );
}
