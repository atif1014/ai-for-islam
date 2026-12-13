import { useState, type FormEvent } from 'react';
import { useUser } from '@clerk/react';
import { Link, useLocation } from 'wouter';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ListChecks,
  LoaderCircle,
  Plus,
  Search,
  Send,
  Sparkles,
  Target,
  UsersRound,
  WandSparkles,
  X,
} from 'lucide-react';
import {
  useAnalyzeProblem,
  useCreateProblem,
  useProblems,
  useTakeOnProblem,
  useUpdateProblemStatus,
  type ProblemAnalysis,
  type ProblemItem,
} from '@/lib/platform-api';
import { SCRIPTURE } from '@/data/scripture';
import { ArabicVerseCard, editorialEase } from '@/components/MotionPrimitives';
import { MatchScoreRing, TypewriterText } from '@/components/AiMatchingExperience';
import { ShareRow } from '@/components/ShareRow';
import { OfferHelpModal, type OfferTarget } from '@/components/OfferHelpModal';
import { ProjectBriefWizard } from '@/components/ProjectBriefWizard';
import { useToast } from '@/hooks/use-toast';

const CATEGORIES = [
  'All',
  'AI & Technology',
  'Legal & Advocacy',
  'Health & Medicine',
  'Education',
  'Mental Health',
  'Finance & Zakat',
  'Media & Advocacy',
  'Environment & Stewardship',
  'Youth & Community',
];

export function ProblemsPage() {
  const { isSignedIn } = useUser();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const problems = useProblems();
  const analyze = useAnalyzeProblem();
  const create = useCreateProblem();
  const takeOn = useTakeOnProblem();
  const updateStatus = useUpdateProblemStatus();

  const [category, setCategory] = useState('All');
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'in_progress' | 'solved'>('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<ProblemItem | null>(null);
  const [offerTarget, setOfferTarget] = useState<OfferTarget | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  const openProblemOffer = (problem: ProblemItem) => {
    if (!isSignedIn) {
      toast({
        title: 'Sign in or try a demo account to offer help',
        description: 'Pick Expert Helper, Project Lead, Student, or Judge in one click.',
      });
      setLocation('/sign-in#demo');
      return;
    }
    setOfferTarget({
      targetType: 'problem',
      targetId: problem.id,
      title: problem.title,
      subtitle: `${problem.organization} · ${problem.category}`,
      suggestedSkills:
        problem.helpSkills && problem.helpSkills.length > 0
          ? problem.helpSkills
          : problem.skillsNeeded,
      defaultHoursPerWeek: problem.hoursPerWeek ?? 3,
      actionLabel: 'Send offer to help solve',
    });
  };

  // Create form state
  const [organization, setOrganization] = useState('');
  const [description, setDescription] = useState('');
  const [analysis, setAnalysis] = useState<ProblemAnalysis | null>(null);
  const [title, setTitle] = useState('');
  const [formCategory, setFormCategory] = useState('AI & Technology');
  const [summary, setSummary] = useState('');
  const [rootCauses, setRootCauses] = useState('');
  const [solutionPlan, setSolutionPlan] = useState('');
  const [skillsNeeded, setSkillsNeeded] = useState('');
  const [urgency, setUrgency] = useState<'urgent' | 'soon' | 'flexible'>('soon');

  const handleAnalyze = () => {
    analyze.mutate(
      { description: description.trim(), organization: organization.trim() },
      {
        onSuccess: (data) => {
          setAnalysis(data);
          setTitle(data.title);
          setFormCategory(data.category);
          setSummary(data.summary);
          setRootCauses(data.rootCauses.join('\n'));
          setSolutionPlan(data.solutionPlan.join('\n'));
          setSkillsNeeded(data.skillsNeeded.join(', '));
          setUrgency(data.urgency);
        },
      },
    );
  };

  const handleSubmitProblem = (e: FormEvent) => {
    e.preventDefault();
    create.mutate(
      {
        organization: organization.trim(),
        category: formCategory,
        title: title.trim(),
        description: description.trim(),
        summary: summary.trim() || description.trim().slice(0, 220),
        rootCauses: rootCauses
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        solutionPlan: solutionPlan
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        skillsNeeded: skillsNeeded
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        urgency,
      },
      {
        onSuccess: (created) => {
          setShowCreate(false);
          setOrganization('');
          setDescription('');
          setAnalysis(null);
          setTitle('');
          setSummary('');
          setRootCauses('');
          setSolutionPlan('');
          setSkillsNeeded('');
          setSelected(created);
        },
      },
    );
  };

  const filtered = (problems.data ?? []).filter((p) => {
    const catOk = category === 'All' || p.category === category;
    const statusOk = statusFilter === 'all' || p.status === statusFilter;
    const text = `${p.title} ${p.organization} ${p.category} ${p.description} ${p.skillsNeeded.join(' ')}`.toLowerCase();
    return catOk && statusOk && text.includes(search.toLowerCase());
  });

  const liveSelected = selected ? (problems.data ?? []).find((p) => p.id === selected.id) ?? selected : null;

  return (
    <div className="platform-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">Bring a problem · Get it solved</span>
          <h1>Problems Board</h1>
          <p>
            Masjids, community centers, charities, schools, and individuals post real challenges—AI
            breaks each down into root causes, a step-by-step plan, and matched Muslim solvers.
          </p>
        </div>
        {isSignedIn ? (
          <button className="button button-primary" onClick={() => setShowCreate(true)}>
            <Plus size={16} /> Bring a problem
          </button>
        ) : (
          <Link href="/sign-in#demo" className="button button-primary">
            <Plus size={16} /> Sign in to post a problem
          </Link>
        )}
      </div>

      <ArabicVerseCard
        compact
        arabic={SCRIPTURE.h_muslim_49.arabic}
        translation={SCRIPTURE.h_muslim_49.translation}
        source={SCRIPTURE.h_muslim_49.reference}
      />

      <div className="toolbar">
        <label className="search-field">
          <Search size={17} />
          <input
            aria-label="Search community problems"
            placeholder="Search AI help, zoning, immigration, zakat, mental health…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <div className="filter-pills">
          {(['all', 'open', 'in_progress', 'solved'] as const).map((st) => (
            <button
              key={st}
              className={`filter-pill ${statusFilter === st ? 'filter-selected' : ''}`}
              onClick={() => setStatusFilter(st)}
            >
              {st === 'all' ? 'All statuses' : st.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      <div className="category-chip-bar" role="group" aria-label="Problem categories">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            className={`filter-pill ${category === cat ? 'filter-selected' : ''}`}
            onClick={() => setCategory(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      {problems.isLoading ? (
        <div className="loading-block" role="status">
          <span className="skeleton-line w-28" />
          <span className="skeleton-line w-52" />
        </div>
      ) : (
        <div className="need-grid">
          {filtered.map((problem) => (
            <article className="need-card" key={problem.id}>
              <div className="need-card-top">
                <span className="category-label">{problem.category}</span>
                <span className={`urgency urgency-${problem.urgency}`}>{problem.urgency}</span>
              </div>
              <h2>{problem.title}</h2>
              <p className="need-org">
                {problem.organization} <span>·</span> by {problem.authorName}
              </p>
              <p className="need-description">{problem.summary}</p>
              <div className="skill-tags">
                {problem.skillsNeeded.slice(0, 4).map((skill) => (
                  <span key={skill}>{skill}</span>
                ))}
              </div>
              <div className="need-card-bottom">
                <span>
                  <UsersRound size={14} /> {problem.solvers.length}{' '}
                  {problem.solvers.length === 1 ? 'solver' : 'solvers'} · {problem.solutionPlan.length} steps
                </span>
                <span className={`status-pill status-${problem.status === 'solved' ? 'completed' : problem.status}`}>
                  {problem.status.replace('_', ' ')}
                </span>
              </div>
              <div className="project-actions" style={{ marginTop: 10 }}>
                <button
                  type="button"
                  className="button button-primary button-compact"
                  onClick={() => openProblemOffer(problem)}
                >
                  I can help solve this
                </button>
                <button
                  type="button"
                  className="button button-outline button-compact"
                  onClick={() => setSelected(problem)}
                >
                  Inspect AI plan <ArrowRight size={14} />
                </button>
              </div>
              <ShareRow title={problem.title} />
            </article>
          ))}
        </div>
      )}

      {/* Problem Detail + AI Breakdown Modal */}
      {liveSelected && (
        <div
          className="modal-scrim"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSelected(null);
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
                <span className="eyebrow">
                  {liveSelected.category} · {liveSelected.organization}
                </span>
                <h2>{liveSelected.title}</h2>
              </div>
              <button className="icon-button" aria-label="Close" onClick={() => setSelected(null)}>
                <X size={19} />
              </button>
            </div>

            <div className="problem-detail-stack">
              <div className="problem-status-bar">
                <span className={`status-pill status-${liveSelected.status === 'solved' ? 'completed' : liveSelected.status}`}>
                  Status: {liveSelected.status.replace('_', ' ')}
                </span>
                {isSignedIn && (
                  <div className="status-switcher">
                    {(['open', 'in_progress', 'solved'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        disabled={updateStatus.isPending || liveSelected.status === st}
                        className={`filter-pill ${liveSelected.status === st ? 'filter-selected' : ''}`}
                        onClick={() => updateStatus.mutate({ id: liveSelected.id, status: st })}
                      >
                        Mark {st.replace('_', ' ')}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="detail-panel">
                <span className="overline">Problem in plain words</span>
                <p>{liveSelected.description}</p>
                <div style={{ marginTop: 12 }}>
                  <ShareRow title={liveSelected.title} />
                </div>
              </div>

              <div className="detail-two-col">
                <div className="detail-panel">
                  <span className="overline">
                    <Target size={13} /> Root causes identified by AI
                  </span>
                  <ul className="plan-list">
                    {liveSelected.rootCauses.map((cause, idx) => (
                      <li key={idx}>{cause}</li>
                    ))}
                  </ul>
                </div>

                <div className="detail-panel">
                  <span className="overline overline-cyan">
                    <ListChecks size={13} /> Step-by-step solution plan
                  </span>
                  <ol className="plan-list ordered">
                    {liveSelected.solutionPlan.map((step, idx) => (
                      <li key={idx}>{step}</li>
                    ))}
                  </ol>
                </div>
              </div>

              <div className="detail-panel">
                <span className="overline overline-cyan">AI-recommended experts & mentors</span>
                <div className="match-list">
                  {liveSelected.recommendedExperts.map((exp) => (
                    <div className="match-card" key={exp.expertId}>
                      <div className="match-avatar">
                        {exp.name
                          .split(' ')
                          .map((n) => n[0])
                          .slice(0, 2)
                          .join('')}
                      </div>
                      <div className="match-content">
                        <b>{exp.name}</b>
                        <small>{exp.profession}</small>
                        <div className="why-match-box">
                          <Sparkles size={13} />
                          <p>{exp.reason}</p>
                        </div>
                      </div>
                      <div className="match-side">
                        <MatchScoreRing score={exp.score} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="detail-panel">
                <span className="overline">
                  Active solvers ({liveSelected.solvers.length})
                </span>
                {liveSelected.solvers.length > 0 ? (
                  <div className="solver-list">
                    {liveSelected.solvers.map((s) => (
                      <div className="solver-chip" key={s.id}>
                        <CheckCircle2 size={14} />
                        <b>{s.solverName}</b>
                        <span>{s.note}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="muted-copy">No one has claimed this problem yet—be the first solver.</p>
                )}

                <div className="take-on-form">
                  <button
                    type="button"
                    className="button button-primary"
                    onClick={() => openProblemOffer(liveSelected)}
                  >
                    <Check size={15} /> I can help solve this
                  </button>
                </div>
              </div>
            </div>
          </motion.section>
        </div>
      )}

      {offerTarget && (
        <OfferHelpModal target={offerTarget} onClose={() => setOfferTarget(null)} />
      )}

      {/* 4-Step Problem Brief Wizard Modal */}
      {showCreate && (
        <ProjectBriefWizard
          mode="create-problem"
          isPending={create.isPending}
          onClose={() => setShowCreate(false)}
          onSubmit={(values) => {
            create.mutate(values, {
              onSuccess: (created) => {
                setShowCreate(false);
                setSelected(created);
                toast({ title: 'Problem brief posted', description: `${created.title} is now live.` });
              },
              onError: (err) => {
                toast({ title: 'Could not post problem', description: err.message, variant: 'destructive' });
              },
            });
          }}
        />
      )}
    </div>
  );
}
