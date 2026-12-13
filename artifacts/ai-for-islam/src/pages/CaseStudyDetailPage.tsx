import { useState, type FormEvent } from 'react';
import { Link, useRoute } from 'wouter';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  Check,
  LoaderCircle,
  Send,
  UsersRound,
  Wrench,
  X,
} from 'lucide-react';
import {
  useAiTools,
  useProjectCaseStudy,
  usePublishCaseStudy,
  type ProjectDetailItem,
} from '@/lib/platform-api';
import { editorialEase } from '@/components/MotionPrimitives';
import { ShareRow } from '@/components/ShareRow';
import { useToast } from '@/hooks/use-toast';

function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function WriteCaseStudyModal({
  project,
  onClose,
  onPublished,
}: {
  project: ProjectDetailItem;
  onClose: () => void;
  onPublished?: () => void;
}) {
  const { toast } = useToast();
  const toolsQuery = useAiTools();
  const publish = usePublishCaseStudy();

  const [problem, setProblem] = useState(project.problemSummary || project.problemSolved || '');
  const [mainIssue, setMainIssue] = useState(project.triedBefore || '');
  const [approach, setApproach] = useState(project.currentMilestone || '');
  const [selectedTools, setSelectedTools] = useState<string[]>(project.techStack.slice(0, 3));
  const [extraTools, setExtraTools] = useState('');
  const [outcome, setOutcome] = useState('');
  const [lessonsLearned, setLessonsLearned] = useState('');
  const [communityImpact, setCommunityImpact] = useState(project.communityBenefit || '');
  const [teamSummary, setTeamSummary] = useState(
    [
      ...project.teamMembers,
      ...project.contributors
        .filter((c) => c.role === 'helper' || c.role === 'member')
        .map((c) => c.memberName),
    ].join(', '),
  );
  const [timelineSummary, setTimelineSummary] = useState(
    'Completed with matched community experts from brief to verified delivery.',
  );

  const toggleTool = (name: string) => {
    setSelectedTools((prev) =>
      prev.includes(name) ? prev.filter((t) => t !== name) : [...prev, name],
    );
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const customList = extraTools
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const toolsUsed = Array.from(new Set([...selectedTools, ...customList]));

    publish.mutate(
      {
        projectId: project.id,
        problem: problem.trim(),
        mainIssue: mainIssue.trim(),
        approach: approach.trim(),
        toolsUsed,
        outcome: outcome.trim(),
        lessonsLearned: lessonsLearned.trim(),
        communityImpact: communityImpact.trim(),
        teamSummary: teamSummary.trim(),
        timelineSummary: timelineSummary.trim(),
      },
      {
        onSuccess: () => {
          toast({
            title: 'Case study published',
            description: 'Now live publicly in Case Studies and linked from the project page.',
          });
          onPublished?.();
          onClose();
        },
        onError: (err) => {
          toast({ title: 'Could not publish case study', description: err.message, variant: 'destructive' });
        },
      },
    );
  };

  return (
    <div
      className="modal-scrim"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.section
        className="modal modal-wide"
        role="dialog"
        aria-modal="true"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: editorialEase }}
      >
        <div className="modal-heading">
          <div>
            <span className="eyebrow">Public Research-Style Report</span>
            <h2>Write case study for {project.title}</h2>
          </div>
          <button type="button" className="icon-button" aria-label="Close" onClick={onClose}>
            <X size={19} />
          </button>
        </div>

        <form className="form-stack" onSubmit={handleSubmit}>
          <label className="form-label">
            Problem *
            <textarea required rows={2} className="field" value={problem} onChange={(e) => setProblem(e.target.value)} />
          </label>
          <label className="form-label">
            Main issue / core bottleneck *
            <textarea required rows={2} className="field" value={mainIssue} onChange={(e) => setMainIssue(e.target.value)} />
          </label>
          <label className="form-label">
            Approach *
            <textarea required rows={3} className="field" value={approach} onChange={(e) => setApproach(e.target.value)} />
          </label>

          <div className="form-label">
            Tools &amp; apps used (select from AI Tools directory)
            <div className="wizard-skill-pills">
              {(toolsQuery.data?.tools ?? []).slice(0, 12).map((t) => {
                const picked = selectedTools.includes(t.name);
                return (
                  <button
                    type="button"
                    key={t.id}
                    className={`filter-pill ${picked ? 'filter-selected' : ''}`}
                    onClick={() => toggleTool(t.name)}
                  >
                    {picked && <Check size={11} style={{ marginRight: 4, display: 'inline' }} />}
                    {t.name}
                  </button>
                );
              })}
            </div>
            <input
              className="field"
              style={{ marginTop: 8 }}
              placeholder="Other tools or apps (comma-separated, e.g. PostGIS, Twilio SMS)"
              value={extraTools}
              onChange={(e) => setExtraTools(e.target.value)}
            />
          </div>

          <label className="form-label">
            Outcome / how it got solved *
            <textarea required rows={3} className="field" value={outcome} onChange={(e) => setOutcome(e.target.value)} placeholder="What shipped and how did it solve the challenge?" />
          </label>
          <label className="form-label">
            Lessons learned *
            <textarea required rows={2} className="field" value={lessonsLearned} onChange={(e) => setLessonsLearned(e.target.value)} placeholder="What would help another masjid or team avoid pitfalls?" />
          </label>
          <label className="form-label">
            Community impact *
            <textarea required rows={2} className="field" value={communityImpact} onChange={(e) => setCommunityImpact(e.target.value)} />
          </label>

          <div className="form-grid">
            <label className="form-label">
              Team &amp; contributors summary *
              <input required className="field" value={teamSummary} onChange={(e) => setTeamSummary(e.target.value)} />
            </label>
            <label className="form-label">
              Timeline summary *
              <input required className="field" value={timelineSummary} onChange={(e) => setTimelineSummary(e.target.value)} />
            </label>
          </div>

          <div className="modal-actions">
            <button type="button" className="button button-quiet" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="button button-primary" disabled={publish.isPending}>
              {publish.isPending ? <LoaderCircle className="spin" size={15} /> : <Send size={15} />}
              Publish case study
            </button>
          </div>
        </form>
      </motion.section>
    </div>
  );
}

export function CaseStudyDetailPage() {
  const [, params] = useRoute('/projects/:id/case-study');
  const projectId = params?.id ? Number(params.id) : null;
  const query = useProjectCaseStudy(projectId);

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
        <Link href="/case-studies" className="text-link" style={{ marginBottom: 16, display: 'inline-flex', gap: 6, alignItems: 'center' }}>
          <ArrowLeft size={15} /> All Case Studies
        </Link>
        <div className="panel" style={{ padding: 28 }}>
          <h2>Case study not found</h2>
          <p style={{ color: '#9FB0D0', marginTop: 8 }}>
            No public case study has been published for this project yet.
          </p>
        </div>
      </div>
    );
  }

  const study = query.data;

  return (
    <div className="platform-page case-paper-wrap">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <Link href="/case-studies" className="text-link" style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
          <ArrowLeft size={15} /> All Case Studies
        </Link>
        <Link href={`/projects/${study.projectId}`} className="text-link">
          Open project page
        </Link>
      </div>

      <article className="panel case-paper">
        <header className="case-paper-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span className="eyebrow">
              <BookOpen size={13} style={{ display: 'inline', marginRight: 5 }} />
              Case Study · {study.projectCategory}
            </span>
            {study.isDemo && <span className="demo-pill">Demo data</span>}
          </div>

          <h1>{study.projectTitle}</h1>
          {study.projectTagline && <p className="case-paper-subtitle">{study.projectTagline}</p>}

          <div className="case-paper-authors">
            <UsersRound size={15} />
            <span>
              {study.authors.map((a) => `${a.name} (${a.role})`).join(' · ') || study.teamSummary}
            </span>
          </div>

          <div className="case-paper-dates">
            <span>
              <Calendar size={13} /> Published {formatDate(study.publishedAt)}
            </span>
            <span>Completed {formatDate(study.completedAt)}</span>
            {study.projectCity && (
              <span>
                {study.projectCity}
                {study.projectCountry ? `, ${study.projectCountry}` : ''}
              </span>
            )}
          </div>
        </header>

        <section className="case-paper-section">
          <h2>1. Problem</h2>
          <p>{study.problem}</p>
        </section>

        <section className="case-paper-section">
          <h2>2. Main Issue</h2>
          <p>{study.mainIssue}</p>
        </section>

        <section className="case-paper-section">
          <h2>3. Approach</h2>
          <p>{study.approach}</p>
        </section>

        <section className="case-paper-section">
          <h2>
            <Wrench size={16} style={{ display: 'inline', marginRight: 6 }} />
            4. Tools &amp; Apps Used
          </h2>
          <div className="skill-tags" style={{ marginTop: 10 }}>
            {(study.toolsUsed ?? []).map((t) => (
              <span key={t}>{t}</span>
            ))}
          </div>
        </section>

        <section className="case-paper-section">
          <h2>5. Outcome — How It Got Solved</h2>
          <p>{study.outcome}</p>
        </section>

        <section className="case-paper-section">
          <h2>6. Lessons Learned</h2>
          <p>{study.lessonsLearned}</p>
        </section>

        <section className="case-paper-section">
          <h2>7. Community Impact</h2>
          <p>{study.communityImpact}</p>
        </section>

        <section className="case-paper-section">
          <h2>8. Team &amp; Contributors</h2>
          <p>{study.teamSummary}</p>
        </section>

        <section className="case-paper-section">
          <h2>9. Timeline</h2>
          <p>{study.timelineSummary}</p>
          <div className="case-timeline-metrics">
            <div>
              <span className="overline">Meetings held / logged</span>
              <b>{study.meetingCount}</b>
            </div>
            <div>
              <span className="overline">First meeting</span>
              <b>{formatDate(study.firstMeetingAt)}</b>
            </div>
            <div>
              <span className="overline">Latest meeting</span>
              <b>{formatDate(study.lastMeetingAt)}</b>
            </div>
            <div>
              <span className="overline">Completed</span>
              <b>{formatDate(study.completedAt)}</b>
            </div>
          </div>
        </section>

        <div style={{ marginTop: 24, paddingTop: 16, borderTop: '1px solid rgba(159, 176, 208, 0.14)' }}>
          <ShareRow title={`Case Study: ${study.projectTitle}`} />
        </div>
      </article>
    </div>
  );
}
