import { useState, type FormEvent } from 'react';
import { Link } from 'wouter';
import {
  CalendarCheck2,
  Check,
  CheckCircle2,
  Clock3,
  ExternalLink,
  LoaderCircle,
  MapPin,
  MessageSquarePlus,
  Send,
  Video,
  XCircle,
} from 'lucide-react';
import { useListExperts } from '@workspace/api-client-react';
import {
  useCreateEngagementUpdate,
  useProposeMeeting,
  useSetEngagementOutcome,
  useUpdateMeeting,
  type EngagementItem,
} from '@/lib/platform-api';
import { useToast } from '@/hooks/use-toast';

function formatInTz(iso: string | null | undefined, tz = 'America/Toronto'): string {
  if (!iso) return '';
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      timeZoneName: 'short',
    }).format(new Date(iso));
  } catch {
    return new Date(iso).toLocaleString();
  }
}

function formatDateShort(iso: string | null | undefined): string {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

const STATUS_LABELS: Record<EngagementItem['status'], string> = {
  active: 'Active',
  continuing: 'Continuing',
  didnt_work_out: "Didn't work out",
  referred: 'Referred',
  completed: 'Completed',
};

export function EngagementTrackerPanel({
  engagement,
  currentMemberId,
  showProjectLink = true,
}: {
  engagement: EngagementItem;
  currentMemberId?: number | null;
  showProjectLink?: boolean;
}) {
  const { toast } = useToast();
  const experts = useListExperts();
  const proposeMeeting = useProposeMeeting();
  const updateMeeting = useUpdateMeeting();
  const createUpdate = useCreateEngagementUpdate();
  const setOutcome = useSetEngagementOutcome();

  const [showMeetingForm, setShowMeetingForm] = useState(false);
  const [meetingType, setMeetingType] = useState<'online' | 'in_person'>('online');
  const [meetingLink, setMeetingLink] = useState('https://meet.google.com/');
  const [place, setPlace] = useState('');
  const [city, setCity] = useState('');
  const [startsAt, setStartsAt] = useState(() => {
    const d = new Date(Date.now() + 1000 * 60 * 60 * 24 * 2);
    d.setMinutes(0, 0, 0);
    return d.toISOString().slice(0, 16);
  });
  const [timezone, setTimezone] = useState('America/Toronto');

  const [updateSummary, setUpdateSummary] = useState('');
  const [updateNextStep, setUpdateNextStep] = useState('');

  const [outcomeStatus, setOutcomeStatus] = useState<
    'continuing' | 'didnt_work_out' | 'referred' | 'completed'
  >(engagement.status === 'active' ? 'continuing' : engagement.status);
  const [outcomeReason, setOutcomeReason] = useState<
    'skills_mismatch' | 'timing' | 'scope_changed' | 'other'
  >(engagement.outcomeReason ?? 'timing');
  const [outcomeNote, setOutcomeNote] = useState(engagement.outcomeNote ?? '');
  const [referredName, setReferredName] = useState(engagement.referredMemberName ?? '');

  const handleProposeMeeting = (e: FormEvent) => {
    e.preventDefault();
    proposeMeeting.mutate(
      {
        engagementId: engagement.id,
        meetingType,
        meetingLink: meetingType === 'online' ? meetingLink.trim() : null,
        place: meetingType === 'in_person' ? place.trim() : null,
        city: meetingType === 'in_person' ? city.trim() : null,
        startsAt: new Date(startsAt).toISOString(),
        timezone,
      },
      {
        onSuccess: () => {
          setShowMeetingForm(false);
          toast({
            title: 'Meeting proposed',
            description: 'The other party has been notified to confirm the time.',
          });
        },
        onError: (err) => {
          toast({ title: 'Could not propose meeting', description: err.message, variant: 'destructive' });
        },
      },
    );
  };

  const handleMeetingAction = (
    meetingId: number,
    action: 'confirm' | 'cancel' | 'mark_held',
    side?: 'owner' | 'helper',
  ) => {
    updateMeeting.mutate(
      { engagementId: engagement.id, meetingId, action, side },
      {
        onSuccess: () => {
          toast({
            title:
              action === 'confirm'
                ? 'Meeting confirmed'
                : action === 'cancel'
                  ? 'Meeting cancelled'
                  : 'Meeting held confirmed',
          });
        },
        onError: (err) => {
          toast({ title: 'Could not update meeting', description: err.message, variant: 'destructive' });
        },
      },
    );
  };

  const handleAddUpdate = (e: FormEvent) => {
    e.preventDefault();
    if (updateSummary.trim().length < 5) return;
    const latestHeld = engagement.meetings.find((m) => m.status === 'held');
    createUpdate.mutate(
      {
        engagementId: engagement.id,
        meetingId: latestHeld?.id ?? null,
        summary: updateSummary.trim(),
        nextStep: updateNextStep.trim(),
      },
      {
        onSuccess: () => {
          setUpdateSummary('');
          setUpdateNextStep('');
          toast({ title: 'Post-meeting update added' });
        },
        onError: (err) => {
          toast({ title: 'Could not save update', description: err.message, variant: 'destructive' });
        },
      },
    );
  };

  const handleSaveOutcome = (e: FormEvent) => {
    e.preventDefault();
    setOutcome.mutate(
      {
        engagementId: engagement.id,
        status: outcomeStatus,
        outcomeReason: outcomeStatus === 'didnt_work_out' ? outcomeReason : null,
        outcomeNote: outcomeNote.trim() || null,
        referredName: outcomeStatus === 'referred' ? referredName.trim() || null : null,
      },
      {
        onSuccess: () => {
          toast({
            title: `Outcome updated: ${STATUS_LABELS[outcomeStatus]}`,
            description:
              outcomeStatus === 'completed'
                ? 'Project marked completed. You can now publish a public case study.'
                : 'Both team members can see this status in the tracker.',
          });
        },
        onError: (err) => {
          toast({ title: 'Could not save outcome', description: err.message, variant: 'destructive' });
        },
      },
    );
  };

  const isJudge = engagement.viewerRole === 'judge';
  const latestMeeting = engagement.meetings[engagement.meetings.length - 1];

  return (
    <article className="panel tracker-card">
      <div className="tracker-card-head">
        <div>
          <span className="overline overline-cyan">
            {engagement.targetType} · {engagement.ownerName} &amp; {engagement.helperName}
          </span>
          <h3 style={{ marginTop: 4 }}>
            {showProjectLink ? (
              <Link href={engagement.targetLink} className="project-title-link">
                {engagement.targetTitle}
              </Link>
            ) : (
              `${engagement.helperName} (${engagement.helperProfession})`
            )}
          </h3>
          <small style={{ color: '#9FB0D0' }}>
            Next step: {engagement.nextAction}
          </small>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span
            className={`status-pill ${
              engagement.status === 'didnt_work_out'
                ? 'status-declined'
                : engagement.status === 'completed'
                  ? 'status-completed'
                  : 'status-in_progress'
            }`}
          >
            {STATUS_LABELS[engagement.status]}
          </span>
        </div>
      </div>

      {/* 4-Step Two-Sided Checklist */}
      <div className="tracker-checklist">
        <div className="tracker-check-item is-done">
          <CheckCircle2 size={15} />
          <div>
            <b>Contacted</b>
            <small>{formatDateShort(engagement.contactedAt)}</small>
          </div>
        </div>
        <div className={`tracker-check-item ${engagement.hasConfirmedMeeting ? 'is-done' : ''}`}>
          <CalendarCheck2 size={15} />
          <div>
            <b>Meeting scheduled</b>
            <small>{engagement.hasConfirmedMeeting ? 'Confirmed' : 'Pending'}</small>
          </div>
        </div>
        <div className={`tracker-check-item ${engagement.hasHeldMeeting ? 'is-done' : ''}`}>
          <Check size={15} />
          <div>
            <b>Meeting held (both sides)</b>
            <small>
              {engagement.hasHeldMeeting
                ? 'Confirmed by both'
                : latestMeeting?.ownerHeldAt || latestMeeting?.helperHeldAt
                  ? '1 of 2 confirmed'
                  : 'Not yet held'}
            </small>
          </div>
        </div>
        <div className={`tracker-check-item ${engagement.updates.length > 0 ? 'is-done' : ''}`}>
          <MessageSquarePlus size={15} />
          <div>
            <b>Post-meeting update</b>
            <small>{engagement.updates.length} logged</small>
          </div>
        </div>
      </div>

      {/* Meetings Section */}
      <div className="tracker-subsection">
        <div className="tracker-subsection-head">
          <span className="overline">Meetings ({engagement.meetings.length})</span>
          <button
            type="button"
            className="button button-outline button-compact"
            onClick={() => setShowMeetingForm((v) => !v)}
          >
            {showMeetingForm ? 'Close form' : '+ Propose meeting'}
          </button>
        </div>

        {showMeetingForm && (
          <form className="tracker-inline-form" onSubmit={handleProposeMeeting}>
            <div className="form-grid">
              <label className="form-label">
                Meeting type
                <select
                  className="field"
                  value={meetingType}
                  onChange={(e) => setMeetingType(e.target.value as 'online' | 'in_person')}
                >
                  <option value="online">Online (Zoom / Google Meet / Teams)</option>
                  <option value="in_person">In person</option>
                </select>
              </label>
              <label className="form-label">
                Date &amp; time
                <input
                  type="datetime-local"
                  required
                  className="field"
                  value={startsAt}
                  onChange={(e) => setStartsAt(e.target.value)}
                />
              </label>
            </div>

            {meetingType === 'online' ? (
              <div className="form-grid">
                <label className="form-label">
                  Meeting link (paste URL)
                  <input
                    type="url"
                    required
                    className="field"
                    placeholder="https://meet.google.com/abc-defg-hij"
                    value={meetingLink}
                    onChange={(e) => setMeetingLink(e.target.value)}
                  />
                </label>
                <label className="form-label">
                  Timezone
                  <select className="field" value={timezone} onChange={(e) => setTimezone(e.target.value)}>
                    <option value="America/Toronto">America/Toronto</option>
                    <option value="America/New_York">America/New_York</option>
                    <option value="America/Chicago">America/Chicago</option>
                    <option value="America/Vancouver">America/Vancouver</option>
                    <option value="Europe/London">Europe/London</option>
                    <option value="UTC">UTC</option>
                  </select>
                </label>
              </div>
            ) : (
              <div className="form-grid">
                <label className="form-label">
                  Place / address
                  <input
                    required
                    className="field"
                    placeholder="e.g. Masjid community room or local cafe"
                    value={place}
                    onChange={(e) => setPlace(e.target.value)}
                  />
                </label>
                <label className="form-label">
                  City
                  <input
                    className="field"
                    placeholder="e.g. Toronto"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  />
                </label>
              </div>
            )}

            <div className="modal-actions" style={{ marginTop: 8 }}>
              <button type="submit" className="button button-primary button-compact" disabled={proposeMeeting.isPending}>
                {proposeMeeting.isPending ? <LoaderCircle className="spin" size={14} /> : <Send size={14} />}
                Send proposal
              </button>
            </div>
          </form>
        )}

        {engagement.meetings.length > 0 && (
          <div className="tracker-timeline">
            {engagement.meetings.map((m) => {
              const canConfirm =
                m.status === 'proposed' &&
                (isJudge || (currentMemberId != null && m.proposedByMemberId !== currentMemberId));
              const ownerConfirmed = Boolean(m.ownerHeldAt);
              const helperConfirmed = Boolean(m.helperHeldAt);
              const canMarkMySideHeld =
                (m.status === 'confirmed' || m.status === 'held') &&
                ((engagement.viewerRole === 'owner' && !ownerConfirmed) ||
                  (engagement.viewerRole === 'helper' && !helperConfirmed) ||
                  (isJudge && (!ownerConfirmed || !helperConfirmed)));

              return (
                <div className="tracker-timeline-entry" key={m.id}>
                  <div className="tracker-entry-head">
                    <span className="tracker-entry-type">
                      {m.meetingType === 'online' ? <Video size={14} /> : <MapPin size={14} />}
                      <b>{m.meetingType === 'online' ? 'Online meeting' : 'In-person meeting'}</b>
                    </span>
                    <span
                      className={`status-pill ${
                        m.status === 'cancelled'
                          ? 'status-declined'
                          : m.status === 'held'
                            ? 'status-completed'
                            : 'status-in_progress'
                      }`}
                    >
                      {m.status}
                    </span>
                  </div>
                  <p className="tracker-entry-meta">
                    <Clock3 size={13} /> {formatInTz(m.startsAt, m.timezone)} · Attendees:{' '}
                    {m.attendees.join(' & ')}
                  </p>
                  {m.meetingType === 'online' && m.meetingLink && (
                    <a
                      href={m.meetingLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-link"
                      style={{ fontSize: 13, marginTop: 4, display: 'inline-flex', gap: 5, alignItems: 'center' }}
                    >
                      {m.meetingLink} <ExternalLink size={12} />
                    </a>
                  )}
                  {m.meetingType === 'in_person' && m.place && (
                    <p style={{ fontSize: 13, color: '#9FB0D0', marginTop: 4 }}>
                      {m.place}{m.city ? ` · ${m.city}` : ''}
                    </p>
                  )}

                  {/* Two-sided held confirmation indicators */}
                  {(m.status === 'confirmed' || m.status === 'held') && (
                    <div className="held-checks-row">
                      <span className={`held-pill ${ownerConfirmed ? 'is-held' : ''}`}>
                        {ownerConfirmed ? <Check size={12} /> : <Clock3 size={12} />}
                        Lead ({engagement.ownerName}):{' '}
                        {ownerConfirmed ? `Held ${formatDateShort(m.ownerHeldAt)}` : 'Awaiting confirmation'}
                      </span>
                      <span className={`held-pill ${helperConfirmed ? 'is-held' : ''}`}>
                        {helperConfirmed ? <Check size={12} /> : <Clock3 size={12} />}
                        Helper ({engagement.helperName}):{' '}
                        {helperConfirmed ? `Held ${formatDateShort(m.helperHeldAt)}` : 'Awaiting confirmation'}
                      </span>
                    </div>
                  )}

                  <div className="tracker-entry-actions">
                    {canConfirm && (
                      <button
                        type="button"
                        className="button button-primary button-compact"
                        disabled={updateMeeting.isPending}
                        onClick={() => handleMeetingAction(m.id, 'confirm')}
                      >
                        <Check size={13} /> Confirm meeting
                      </button>
                    )}
                    {canMarkMySideHeld && (
                      <button
                        type="button"
                        className="button button-primary button-compact"
                        disabled={updateMeeting.isPending}
                        onClick={() =>
                          handleMeetingAction(
                            m.id,
                            'mark_held',
                            isJudge ? (!ownerConfirmed ? 'owner' : 'helper') : undefined,
                          )
                        }
                      >
                        <CheckCircle2 size={13} /> Confirm meeting held
                      </button>
                    )}
                    {m.status !== 'cancelled' && m.status !== 'held' && (
                      <button
                        type="button"
                        className="button button-quiet button-compact"
                        disabled={updateMeeting.isPending}
                        onClick={() => handleMeetingAction(m.id, 'cancel')}
                      >
                        <XCircle size={13} /> Cancel
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Post-meeting updates */}
      <div className="tracker-subsection">
        <span className="overline">Post-meeting updates ({engagement.updates.length})</span>
        {engagement.updates.length > 0 && (
          <div className="tracker-timeline" style={{ marginTop: 10 }}>
            {engagement.updates.map((u) => (
              <div className="tracker-timeline-entry" key={u.id}>
                <div className="tracker-entry-head">
                  <b>{u.authorName}</b>
                  <small style={{ color: '#9FB0D0' }}>{formatDateShort(u.createdAt)}</small>
                </div>
                <p style={{ marginTop: 6, color: '#F2F7FF', fontSize: 14 }}>{u.summary}</p>
                {u.nextStep && (
                  <p style={{ marginTop: 6, color: '#7FEFF2', fontSize: 13 }}>
                    <b>Next step:</b> {u.nextStep}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}

        <form className="tracker-inline-form" style={{ marginTop: 12 }} onSubmit={handleAddUpdate}>
          <label className="form-label">
            What was discussed?
            <textarea
              rows={2}
              className="field"
              placeholder="A few lines summarizing what you covered in the session…"
              value={updateSummary}
              onChange={(e) => setUpdateSummary(e.target.value)}
            />
          </label>
          <div className="form-grid">
            <label className="form-label">
              Next step
              <input
                className="field"
                placeholder="e.g. Share updated disclaimer banner by Thursday"
                value={updateNextStep}
                onChange={(e) => setUpdateNextStep(e.target.value)}
              />
            </label>
            <div style={{ display: 'flex', alignItems: 'flex-end' }}>
              <button
                type="submit"
                className="button button-outline button-compact"
                disabled={createUpdate.isPending || updateSummary.trim().length < 5}
              >
                {createUpdate.isPending ? <LoaderCircle className="spin" size={14} /> : <MessageSquarePlus size={14} />}
                Add update
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Outcome */}
      <div className="tracker-subsection">
        <span className="overline">Engagement outcome</span>
        {engagement.outcome && (
          <div className="tracker-outcome-summary">
            <b>Recorded outcome: {STATUS_LABELS[engagement.status]}</b>
            {engagement.outcomeReason && (
              <span> · Reason: {engagement.outcomeReason.replace('_', ' ')}</span>
            )}
            {engagement.referredMemberName && (
              <span> · Referred to: {engagement.referredMemberName}</span>
            )}
            {engagement.outcomeNote && <p style={{ marginTop: 6 }}>{engagement.outcomeNote}</p>}
          </div>
        )}

        <form className="tracker-inline-form" style={{ marginTop: 10 }} onSubmit={handleSaveOutcome}>
          <div className="form-grid">
            <label className="form-label">
              Outcome status
              <select
                className="field"
                value={outcomeStatus}
                onChange={(e) =>
                  setOutcomeStatus(
                    e.target.value as 'continuing' | 'didnt_work_out' | 'referred' | 'completed',
                  )
                }
              >
                <option value="continuing">Continuing</option>
                <option value="didnt_work_out">Didn&apos;t work out</option>
                <option value="referred">Referred to someone else</option>
                <option value="completed">Completed</option>
              </select>
            </label>

            {outcomeStatus === 'didnt_work_out' && (
              <label className="form-label">
                Reason (required)
                <select
                  className="field"
                  value={outcomeReason}
                  onChange={(e) =>
                    setOutcomeReason(
                      e.target.value as 'skills_mismatch' | 'timing' | 'scope_changed' | 'other',
                    )
                  }
                >
                  <option value="skills_mismatch">Skills mismatch</option>
                  <option value="timing">Timing</option>
                  <option value="scope_changed">Scope changed</option>
                  <option value="other">Other</option>
                </select>
              </label>
            )}

            {outcomeStatus === 'referred' && (
              <label className="form-label">
                Referred expert (pick or type name)
                <input
                  list={`experts-list-${engagement.id}`}
                  className="field"
                  placeholder="Pick an expert or enter a name"
                  value={referredName}
                  onChange={(e) => setReferredName(e.target.value)}
                />
                <datalist id={`experts-list-${engagement.id}`}>
                  {(experts.data ?? []).map((exp) => (
                    <option key={exp.id} value={exp.name}>
                      {exp.profession}
                    </option>
                  ))}
                </datalist>
              </label>
            )}
          </div>

          <label className="form-label">
            Outcome note
            <input
              className="field"
              placeholder="Short private note for the team record…"
              value={outcomeNote}
              onChange={(e) => setOutcomeNote(e.target.value)}
            />
          </label>

          <div className="modal-actions" style={{ marginTop: 6 }}>
            <button type="submit" className="button button-primary button-compact" disabled={setOutcome.isPending}>
              {setOutcome.isPending ? <LoaderCircle className="spin" size={14} /> : <Check size={14} />}
              Save outcome
            </button>
          </div>
        </form>
      </div>
    </article>
  );
}
