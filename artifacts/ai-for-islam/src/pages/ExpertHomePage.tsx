import { useState } from 'react';
import { Link } from 'wouter';
import {
  ArrowRight,
  CalendarCheck2,
  Check,
  ClipboardCheck,
  LoaderCircle,
  Send,
  Sparkles,
  UsersRound,
  X,
} from 'lucide-react';
import {
  useExpertHome,
  useUpdateHelpOfferStatus,
} from '@/lib/platform-api';
import { useToast } from '@/hooks/use-toast';

export function ExpertHomePage() {
  const { toast } = useToast();
  const home = useExpertHome(true);
  const updateOffer = useUpdateHelpOfferStatus();
  const [busyId, setBusyId] = useState<number | null>(null);

  if (home.isLoading) {
    return (
      <div className="platform-page">
        <div className="loading-block">Loading expert workspace…</div>
      </div>
    );
  }

  const profile = home.data?.expertProfile;
  const invites = home.data?.pendingInvites ?? [];
  const matched = home.data?.matchedNeeds ?? [];
  const ledProjects = home.data?.ledProjects ?? [];
  const upcoming = home.data?.upcomingMeetings ?? [];

  const handleDecision = (id: number, status: 'accepted' | 'declined', title: string) => {
    setBusyId(id);
    updateOffer.mutate(
      { id, status },
      {
        onSuccess: () => {
          setBusyId(null);
          home.refetch();
          toast({
            title: status === 'accepted' ? 'Invite accepted' : 'Invite declined',
            description:
              status === 'accepted'
                ? `You are now leading ${title}. Open Tracker to propose a meeting or invite teammates.`
                : `Declined invite on ${title}.`,
          });
        },
        onError: (err) => {
          setBusyId(null);
          toast({ title: 'Could not update invite', description: err.message, variant: 'destructive' });
        },
      },
    );
  };

  return (
    <div className="platform-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">Expert &amp; Professional Workspace</span>
          <h1>{profile ? `Welcome, ${profile.name}` : 'Expert Home'}</h1>
          <p>
            {profile
              ? `${profile.profession} · ${profile.location} · ${profile.availability}`
              : 'Review matched community needs, accept organization invites, lead project teams, and track meetings.'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <Link href="/tracker" className="button button-primary">
            <ClipboardCheck size={15} /> Open Tracker
          </Link>
          <Link href="/projects" className="button button-outline">
            All Needs &amp; Projects
          </Link>
        </div>
      </div>

      {/* Pending Invites */}
      {invites.length > 0 && (
        <section className="panel" style={{ padding: 22, marginBottom: 24, borderColor: 'rgba(0, 217, 245, 0.35)' }}>
          <span className="overline overline-cyan">Pending Invitations ({invites.length})</span>
          <h2 style={{ marginTop: 4, marginBottom: 12 }}>Organizations invited you to lead</h2>
          <div style={{ display: 'grid', gap: 12 }}>
            {invites.map((inv) => (
              <div className="upcoming-meeting-card" key={inv.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: 240 }}>
                  <Link href={`/projects/${inv.targetId}`} className="project-title-link">
                    <b>{inv.targetTitle}</b>
                  </Link>
                  <p style={{ color: '#9FB0D0', fontSize: 13, marginTop: 4 }}>{inv.message}</p>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className="button button-primary button-compact"
                    disabled={busyId === inv.id}
                    onClick={() => handleDecision(inv.id, 'accepted', inv.targetTitle)}
                  >
                    {busyId === inv.id ? <LoaderCircle className="spin" size={13} /> : <Check size={13} />}
                    Accept
                  </button>
                  <button
                    type="button"
                    className="button button-outline button-compact"
                    disabled={busyId === inv.id}
                    onClick={() => handleDecision(inv.id, 'declined', inv.targetTitle)}
                  >
                    <X size={13} /> Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* My Team (projects led by this expert) */}
      <section className="panel" style={{ padding: 22, marginBottom: 24 }}>
        <div className="panel-heading" style={{ marginBottom: 14 }}>
          <div>
            <span className="overline overline-cyan">My Team</span>
            <h2>
              <UsersRound size={17} style={{ display: 'inline', marginRight: 6 }} />
              Projects you lead ({ledProjects.length})
            </h2>
          </div>
          <Link href="/tracker" className="text-link" style={{ fontSize: 13 }}>
            Meetings &amp; updates <ArrowRight size={13} />
          </Link>
        </div>

        {ledProjects.length === 0 ? (
          <p style={{ color: '#9FB0D0', fontSize: 14 }}>
            Once you accept an organization invite or offer, the project appears here so you can invite fellow experts and post volunteer roles.
          </p>
        ) : (
          <div style={{ display: 'grid', gap: 14 }}>
            {ledProjects.map((lp) => (
              <div className="upcoming-meeting-card" key={lp.id}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <div>
                    <Link href={`/projects/${lp.id}`} className="project-title-link">
                      <b>{lp.title}</b>
                    </Link>
                    <small style={{ color: '#9FB0D0', display: 'block', marginTop: 2 }}>
                      {lp.teamName} · {lp.contributors.length} team contributors · {lp.volunteerRoles.length} volunteer roles
                    </small>
                  </div>
                  <Link href={`/projects/${lp.id}`} className="button button-outline button-compact">
                    <Send size={12} /> Manage team &amp; roles
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Matched Needs */}
      <div className="project-detail-grid">
        <section className="panel" style={{ padding: 22 }}>
          <span className="overline overline-cyan">
            <Sparkles size={13} style={{ display: 'inline', marginRight: 5 }} />
            Ranked for your skills &amp; city
          </span>
          <h2 style={{ marginTop: 4, marginBottom: 14 }}>Matched needs</h2>
          <div style={{ display: 'grid', gap: 12 }}>
            {matched.map((item) => (
              <div className="upcoming-meeting-card" key={item.id}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <Link href={`/projects/${item.id}`} className="project-title-link">
                    <b>{item.title}</b>
                  </Link>
                  <span className="demo-pill">{item.score}%</span>
                </div>
                <small style={{ color: '#9FB0D0', display: 'block', marginTop: 3 }}>
                  {item.teamName}{item.city ? ` · ${item.city}` : ''}
                </small>
                <small style={{ color: '#7FEFF2', display: 'block', marginTop: 4 }}>
                  {item.whyMatch.slice(0, 2).join(' · ')}
                </small>
              </div>
            ))}
          </div>
        </section>

        <section className="panel" style={{ padding: 22 }}>
          <span className="overline overline-cyan">Schedule</span>
          <h2 style={{ marginTop: 4, marginBottom: 14 }}>
            <CalendarCheck2 size={16} style={{ display: 'inline', marginRight: 6 }} />
            Upcoming meetings
          </h2>
          {upcoming.length === 0 ? (
            <p style={{ color: '#9FB0D0', fontSize: 14 }}>
              No upcoming confirmed meetings. Propose or confirm one inside Tracker.
            </p>
          ) : (
            <div style={{ display: 'grid', gap: 10 }}>
              {upcoming.map((m) => (
                <div className="upcoming-meeting-card" key={m.id}>
                  <b>{m.projectTitle}</b>
                  <small style={{ color: '#9FB0D0', display: 'block', marginTop: 3 }}>
                    {new Date(m.startsAt).toLocaleString()} ({m.meetingType})
                  </small>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
