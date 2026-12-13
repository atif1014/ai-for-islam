import { useState, type FormEvent } from 'react';
import { useUser } from '@clerk/react';
import { Link, useLocation } from 'wouter';
import { motion } from 'framer-motion';
import {
  CalendarClock,
  Check,
  CheckCircle2,
  GraduationCap,
  LoaderCircle,
  Plus,
  Send,
  Sparkles,
  UsersRound,
  X,
} from 'lucide-react';
import {
  useApplyMentorship,
  useMentorshipApplications,
  useMentorshipCircles,
  useRequestMentorshipSession,
  type MentorshipApplication,
  type MentorshipCircle,
} from '@/lib/platform-api';
import { SCRIPTURE } from '@/data/scripture';
import { ArabicVerseCard, editorialEase } from '@/components/MotionPrimitives';
import { MatchScoreRing } from '@/components/AiMatchingExperience';
import { EditorialImageCard } from '@/components/EditorialImageCard';
import { OfferHelpModal, type OfferTarget } from '@/components/OfferHelpModal';
import { useToast } from '@/hooks/use-toast';

const TRACKS = [
  'All tracks',
  'AI & ML',
  'Software Engineering',
  'Law & Advocacy',
  'Medicine & Health',
  'Business & Entrepreneurship',
  'Islamic Studies & Leadership',
];

export function MentorshipPage() {
  const { isSignedIn } = useUser();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const circles = useMentorshipCircles();
  const applications = useMentorshipApplications();
  const apply = useApplyMentorship();
  const requestSession = useRequestMentorshipSession();

  const [trackFilter, setTrackFilter] = useState('All tracks');
  const [showApply, setShowApply] = useState(false);
  const [selectedCircle, setSelectedCircle] = useState<MentorshipCircle | null>(null);
  const [offerTarget, setOfferTarget] = useState<OfferTarget | null>(null);
  const [applicantRole, setApplicantRole] = useState('University Student');
  const [track, setTrack] = useState('AI & ML');
  const [goals, setGoals] = useState('');
  const [freshMatch, setFreshMatch] = useState<MentorshipApplication | null>(null);

  const openCircleJoinRequest = (circle: MentorshipCircle) => {
    if (!isSignedIn) {
      toast({
        title: 'Sign in or try a demo account to offer help',
        description: 'Sign in to request to join a mentorship circle.',
      });
      setLocation('/sign-in#demo');
      return;
    }
    setOfferTarget({
      targetType: 'circle',
      targetId: circle.id,
      title: circle.title,
      subtitle: `Mentor: ${circle.mentorName} · ${circle.schedule}`,
      suggestedSkills: circle.skills,
      actionLabel: 'Request to join circle',
    });
  };

  const openApplyForCircle = (circle?: MentorshipCircle) => {
    setSelectedCircle(circle ?? null);
    setTrack(circle?.track ?? 'AI & ML');
    setFreshMatch(null);
    setShowApply(true);
  };

  const handleApply = (e: FormEvent) => {
    e.preventDefault();
    apply.mutate(
      {
        applicantRole: applicantRole.trim(),
        track,
        goals: goals.trim(),
        circleId: selectedCircle?.id ?? null,
      },
      {
        onSuccess: (created) => {
          setFreshMatch(created);
          setGoals('');
        },
      },
    );
  };

  const filteredCircles = (circles.data ?? []).filter(
    (c) => trackFilter === 'All tracks' || c.track === trackFilter,
  );

  return (
    <div className="platform-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">Raising the next generation of Muslim leaders</span>
          <h1>Mentorship Program & Circles</h1>
          <p>
            Scholars, engineers, physicians, attorneys, and entrepreneurs mentor Muslim youth,
            students, project teams, and community centers—matched intelligently by AI.
          </p>
        </div>
        {isSignedIn ? (
          <button className="button button-primary" onClick={() => openApplyForCircle()}>
            <Plus size={16} /> Apply for AI mentor match
          </button>
        ) : (
          <Link href="/sign-in#demo" className="button button-primary">
            <Plus size={16} /> Sign in to apply for mentorship
          </Link>
        )}
      </div>

      <ArabicVerseCard
        compact
        arabic={SCRIPTURE.q20_114.arabic}
        translation={SCRIPTURE.q20_114.translation}
        source={SCRIPTURE.q20_114.reference}
      />

      <EditorialImageCard
        src="/images/youth-mentorship.jpg"
        alt="Muslim youth and university students coding together on laptops alongside an encouraging mentor in a dark navy innovation lab"
        eyebrow="Intergenerational Mentorship"
        caption="Small, high-trust cohorts pairing Muslim youth and emerging engineers with experienced practitioners across AI, law, medicine, and entrepreneurship."
        aspect="21 / 8"
      />

      <div className="category-chip-bar" role="group" aria-label="Mentorship tracks">
        {TRACKS.map((t) => (
          <button
            key={t}
            className={`filter-pill ${trackFilter === t ? 'filter-selected' : ''}`}
            onClick={() => setTrackFilter(t)}
          >
            {t}
          </button>
        ))}
      </div>

      <section className="mission-section">
        <div className="section-header-inline">
          <div>
            <span className="eyebrow">Cohort-style learning</span>
            <h2>Active Mentorship Circles</h2>
          </div>
          <p>Small, high-trust cohorts pairing Muslim professionals with emerging builders.</p>
        </div>

        <div className="need-grid">
          {filteredCircles.map((circle) => {
            const pct = Math.min(100, Math.round((circle.enrolledCount / circle.capacity) * 100));
            return (
              <article className="need-card" key={circle.id}>
                <div className="need-card-top">
                  <span className="category-label">{circle.track}</span>
                  <span className="status-pill status-in_progress">
                    {circle.enrolledCount}/{circle.capacity} seats
                  </span>
                </div>
                <h2>{circle.title}</h2>
                <p className="need-org">
                  Led by <b>{circle.mentorName}</b> <span>·</span> {circle.mentorProfession}
                </p>
                <p className="need-description">{circle.description}</p>
                <div className="skill-tags">
                  {circle.skills.map((s) => (
                    <span key={s}>{s}</span>
                  ))}
                </div>
                <div className="project-progress" style={{ marginTop: 12 }}>
                  <div className="project-progress-head">
                    <span>
                      <CalendarClock size={12} style={{ display: 'inline', marginRight: 5 }} />
                      {circle.schedule}
                    </span>
                    <b>{pct}% full</b>
                  </div>
                  <div className="bar-track">
                    <i style={{ width: `${pct}%` }} />
                  </div>
                </div>
                <div className="project-actions" style={{ marginTop: 14 }}>
                  <button
                    type="button"
                    className="button button-primary button-compact"
                    onClick={() => openCircleJoinRequest(circle)}
                  >
                    <GraduationCap size={14} /> Request to join
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="mission-section">
        <div className="section-header-inline">
          <div>
            <span className="eyebrow">AI Mentorship Matches</span>
            <h2>Recent Matches & Session Requests</h2>
          </div>
          <p>Every mentee application is matched with a best-fit mentor and clear reasoning.</p>
        </div>

        <div className="match-list">
          {(applications.data ?? []).map((app) => (
            <div className="match-card" key={app.id}>
              <div className="match-avatar">
                {app.matchedMentorName
                  .split(' ')
                  .map((n) => n[0])
                  .slice(0, 2)
                  .join('')}
              </div>
              <div className="match-content">
                <div className="match-title-row">
                  <b>
                    {app.applicantName} → {app.matchedMentorName}
                  </b>
                  <span className="top-match-badge">{app.track}</span>
                </div>
                <small>{app.applicantRole}</small>
                <p style={{ marginTop: 6, color: '#cfe0f5', fontSize: 13 }}>{app.goals}</p>
                <div className="why-match-box">
                  <Sparkles size={13} />
                  <p>
                    <strong>Why AI matched them:</strong> {app.matchReason}
                  </p>
                </div>
              </div>
              <div className="match-side">
                <MatchScoreRing score={app.matchScore} />
                {app.sessionRequested ? (
                  <span className="status-pill status-completed">
                    <CheckCircle2 size={12} /> Session requested
                  </span>
                ) : isSignedIn ? (
                  <button
                    type="button"
                    className="button button-primary button-compact"
                    disabled={requestSession.isPending}
                    onClick={() => requestSession.mutate(app.id)}
                  >
                    Request session
                  </button>
                ) : (
                  <span className="status-pill status-matched">Matched</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Mentee Application + AI Match Modal */}
      {showApply && (
        <div
          className="modal-scrim"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowApply(false);
          }}
        >
          <motion.section
            className="modal modal-wide"
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: editorialEase }}
          >
            <div className="modal-heading">
              <div>
                <span className="eyebrow">AI Mentorship Matcher</span>
                <h2>
                  {selectedCircle ? `Apply to ${selectedCircle.title}` : 'Find your Muslim mentor'}
                </h2>
              </div>
              <button className="icon-button" aria-label="Close" onClick={() => setShowApply(false)}>
                <X size={19} />
              </button>
            </div>

            {freshMatch ? (
              <div className="form-stack">
                <div className="ai-brief-stream">
                  <div className="ai-brief-stream-top">
                    <CheckCircle2 size={16} />
                    <b>AI matched you with {freshMatch.matchedMentorName}!</b>
                    <span>{freshMatch.matchScore}% fit</span>
                  </div>
                  <p className="ai-brief-first-step">{freshMatch.matchReason}</p>
                </div>
                <div className="modal-actions">
                  <button type="button" className="button button-quiet" onClick={() => setShowApply(false)}>
                    Done
                  </button>
                  <button
                    type="button"
                    className="button button-primary"
                    disabled={freshMatch.sessionRequested || requestSession.isPending}
                    onClick={() =>
                      requestSession.mutate(freshMatch.id, {
                        onSuccess: (updated) => setFreshMatch(updated),
                      })
                    }
                  >
                    {freshMatch.sessionRequested ? (
                      <>
                        <Check size={15} /> Session Requested
                      </>
                    ) : (
                      <>
                        <UsersRound size={15} /> Request 1:1 Intro Session
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <form className="form-stack" onSubmit={handleApply}>
                <div className="form-grid">
                  <label className="form-label">
                    Who is applying?
                    <select
                      className="field"
                      value={applicantRole}
                      onChange={(e) => setApplicantRole(e.target.value)}
                    >
                      <option>High-School Student</option>
                      <option>University Student</option>
                      <option>Early-Career Professional</option>
                      <option>Muslim Project Team</option>
                      <option>Masjid / Community Center</option>
                    </select>
                  </label>
                  <label className="form-label">
                    Mentorship track
                    <select className="field" value={track} onChange={(e) => setTrack(e.target.value)}>
                      {TRACKS.filter((t) => t !== 'All tracks').map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className="form-label">
                  What are you hoping to learn, build, or solve?
                  <textarea
                    required
                    minLength={10}
                    rows={4}
                    className="field"
                    placeholder="e.g. I'm a high-school student interested in AI & medicine, or our community center wants mentorship on using AI for programs…"
                    value={goals}
                    onChange={(e) => setGoals(e.target.value)}
                  />
                </label>

                <div className="modal-actions">
                  <button type="button" className="button button-quiet" onClick={() => setShowApply(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="button button-primary" disabled={apply.isPending}>
                    {apply.isPending ? <LoaderCircle className="spin" size={15} /> : <Send size={15} />}
                    Match me with a mentor
                  </button>
                </div>
              </form>
            )}
          </motion.section>
        </div>
      )}
      {offerTarget && (
        <OfferHelpModal target={offerTarget} onClose={() => setOfferTarget(null)} />
      )}
    </div>
  );
}
