import { useState, type FormEvent } from 'react';
import { useUser } from '@clerk/react';
import { Link } from 'wouter';
import { motion } from 'framer-motion';
import {
  Check,
  Cpu,
  Heart,
  LoaderCircle,
  Milestone,
  Plus,
  Search,
  Send,
  Sparkles,
  UserPlus,
  UsersRound,
  X,
} from 'lucide-react';
import {
  useCreateProject,
  useEngageProject,
  useProjectMentors,
  useProjects,
  type ProjectItem,
} from '@/lib/platform-api';
import { SCRIPTURE } from '@/data/scripture';
import { ArabicVerseCard, editorialEase } from '@/components/MotionPrimitives';
import { MatchScoreRing } from '@/components/AiMatchingExperience';
import { ShareRow } from '@/components/ShareRow';
import { EditorialImageCard } from '@/components/EditorialImageCard';

const PROJECT_CATEGORIES = [
  'All',
  'Education & Mentorship',
  'Legal & Advocacy',
  'Environment & Stewardship',
  'Finance & Zakat',
  'Faith & Community',
  'Design & Technology',
];

export function ProjectsPage() {
  const { isSignedIn } = useUser();
  const projects = useProjects();
  const create = useCreateProject();
  const engage = useEngageProject();

  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [mentorProject, setMentorProject] = useState<ProjectItem | null>(null);
  const mentors = useProjectMentors(mentorProject?.id ?? null);
  const [showCreate, setShowCreate] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Create form state
  const [title, setTitle] = useState('');
  const [tagline, setTagline] = useState('');
  const [problemSolved, setProblemSolved] = useState('');
  const [teamName, setTeamName] = useState('');
  const [currentMilestone, setCurrentMilestone] = useState('');
  const [techStack, setTechStack] = useState('');
  const [needs, setNeeds] = useState('');
  const [formCategory, setFormCategory] = useState('Education & Mentorship');
  const [progress, setProgress] = useState('25');

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    create.mutate(
      {
        title: title.trim(),
        tagline: tagline.trim(),
        problemSolved: problemSolved.trim(),
        teamName: teamName.trim(),
        currentMilestone: currentMilestone.trim(),
        techStack: techStack
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        needs: needs
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        category: formCategory,
        progress: Number(progress),
      },
      {
        onSuccess: () => {
          setShowCreate(false);
          setTitle('');
          setTagline('');
          setProblemSolved('');
          setTeamName('');
          setCurrentMilestone('');
          setTechStack('');
          setNeeds('');
        },
      },
    );
  };

  const handleEngage = (project: ProjectItem, role: 'follower' | 'helper' | 'member') => {
    if (!isSignedIn) return;
    engage.mutate(
      {
        id: project.id,
        role,
        note:
          role === 'helper'
            ? 'Offering skills & advisory support'
            : role === 'member'
              ? 'Requesting to join the builder team'
              : 'Following project milestones',
      },
      {
        onSuccess: () => {
          setFeedback(
            role === 'follower'
              ? `Following ${project.title}`
              : role === 'helper'
                ? `Offer of help sent to ${project.teamName}`
                : `Join request sent to ${project.teamName}`,
          );
          setTimeout(() => setFeedback(null), 3500);
        },
      },
    );
  };

  const filtered = (projects.data ?? []).filter((p) => {
    const catOk = category === 'All' || p.category === category;
    const text = `${p.title} ${p.tagline} ${p.problemSolved} ${p.techStack.join(' ')} ${p.needs.join(' ')}`.toLowerCase();
    return catOk && text.includes(search.toLowerCase());
  });

  return (
    <div className="platform-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">Muslim Builders · AI & Community Impact</span>
          <h1>Projects Showcase</h1>
          <p>
            Discover active Muslim AI and community initiatives—see their current milestones, what
            support they need, and who AI recommends to mentor and train each team.
          </p>
        </div>
        {isSignedIn ? (
          <button className="button button-primary" onClick={() => setShowCreate(true)}>
            <Plus size={16} /> Launch a project
          </button>
        ) : (
          <Link href="/sign-in?demo=1" className="button button-primary">
            <Plus size={16} /> Sign in to launch a project
          </Link>
        )}
      </div>

      <ArabicVerseCard
        compact
        arabic={SCRIPTURE.q5_2.arabic}
        translation={SCRIPTURE.q5_2.translation}
        source={SCRIPTURE.q5_2.reference}
      />

      <EditorialImageCard
        src="/images/builders-studio.jpg"
        alt="Diverse Muslim software builders prototyping ethical AI tools together in a navy and cyan innovation studio"
        eyebrow="Muslim AI Builders Studio"
        caption="Teams across the Ummah turning community needs into open-source AI tools, legal-aid platforms, and masjid stewardship systems."
        aspect="21 / 8"
      />

      {feedback && (
        <div className="ai-brief-stream" role="status">
          <div className="ai-brief-stream-top">
            <Check size={15} /> <b>{feedback}</b>
          </div>
        </div>
      )}

      <div className="toolbar">
        <label className="search-field">
          <Search size={17} />
          <input
            aria-label="Search Muslim AI projects"
            placeholder="Search Quran tutor, zakat, legal aid, masjid energy, ML…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <div className="filter-pills">
          {PROJECT_CATEGORIES.map((cat) => (
            <button
              key={cat}
              className={`filter-pill ${category === cat ? 'filter-selected' : ''}`}
              onClick={() => setCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {projects.isLoading ? (
        <div className="loading-block" role="status">
          <span className="skeleton-line w-28" />
          <span className="skeleton-line w-52" />
        </div>
      ) : (
        <div className="projects-grid">
          {filtered.map((project) => (
            <article className="project-card" key={project.id}>
              <div className="need-card-top">
                <span className="category-label">{project.category}</span>
                <span className="status-pill status-in_progress">
                  <Heart size={11} /> {project.followersCount} following
                </span>
              </div>

              <h2>{project.title}</h2>
              <p className="project-tagline">{project.tagline}</p>

              <div className="project-block">
                <span className="overline">Problem it solves</span>
                <p>{project.problemSolved}</p>
              </div>

              <div className="project-block">
                <span className="overline overline-cyan">
                  <Milestone size={12} /> Working on now
                </span>
                <p>{project.currentMilestone}</p>
              </div>

              <div className="project-progress">
                <div className="project-progress-head">
                  <span>Milestone progress</span>
                  <b>{project.progress}%</b>
                </div>
                <div className="bar-track">
                  <i style={{ width: `${project.progress}%` }} />
                </div>
              </div>

              <div className="project-meta-block">
                <span className="overline">
                  <Cpu size={12} /> Tech & AI stack
                </span>
                <div className="skill-tags">
                  {project.techStack.map((t) => (
                    <span key={t}>{t}</span>
                  ))}
                </div>
              </div>

              <div className="project-meta-block">
                <span className="overline overline-cyan">Needs from the Ummah</span>
                <div className="needs-tags">
                  {project.needs.map((need) => (
                    <span key={need}>{need}</span>
                  ))}
                </div>
              </div>

              <div className="project-team-line">
                <UsersRound size={14} />
                <span>
                  <b>{project.teamName}</b> · {project.teamMembers.join(', ')}
                </span>
              </div>

              <div className="project-actions">
                <button
                  type="button"
                  className="button button-primary button-compact"
                  onClick={() => setMentorProject(project)}
                >
                  <Sparkles size={14} /> AI Mentors
                </button>
                {isSignedIn ? (
                  <>
                    <button
                      type="button"
                      className="button button-outline button-compact"
                      disabled={engage.isPending}
                      onClick={() => handleEngage(project, 'follower')}
                    >
                      <Heart size={13} /> Follow
                    </button>
                    <button
                      type="button"
                      className="button button-outline button-compact"
                      disabled={engage.isPending}
                      onClick={() => handleEngage(project, 'helper')}
                    >
                      Offer help
                    </button>
                    <button
                      type="button"
                      className="button button-quiet button-compact"
                      disabled={engage.isPending}
                      onClick={() => handleEngage(project, 'member')}
                    >
                      <UserPlus size={13} /> Join
                    </button>
                  </>
                ) : (
                  <Link href="/sign-in?demo=1" className="button button-outline button-compact">
                    Sign in to join / follow
                  </Link>
                )}
              </div>
              <ShareRow title={project.title} />
            </article>
          ))}
        </div>
      )}

      {/* AI Recommended Mentors & Trainers Modal */}
      {mentorProject && (
        <div
          className="modal-scrim"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setMentorProject(null);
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
                <span className="eyebrow">AI Mentor & Trainer Recommendations</span>
                <h2>Best mentors for {mentorProject.title}</h2>
              </div>
              <button className="icon-button" aria-label="Close" onClick={() => setMentorProject(null)}>
                <X size={19} />
              </button>
            </div>

            <div className="detail-panel" style={{ marginBottom: 14 }}>
              <span className="overline">Project needs matched</span>
              <div className="needs-tags" style={{ marginTop: 8 }}>
                {mentorProject.needs.map((n) => (
                  <span key={n}>{n}</span>
                ))}
              </div>
            </div>

            {mentors.isLoading ? (
              <div className="loading-block" role="status">
                <span className="skeleton-line w-28" />
                <span className="skeleton-line w-52" />
              </div>
            ) : (
              <div className="match-list">
                {(mentors.data ?? []).map((m) => (
                  <div className="match-card" key={m.expertId}>
                    <div className="match-avatar">
                      {m.name
                        .split(' ')
                        .map((n) => n[0])
                        .slice(0, 2)
                        .join('')}
                    </div>
                    <div className="match-content">
                      <b>{m.name}</b>
                      <small>
                        {m.profession} {m.location ? `· ${m.location}` : ''}
                      </small>
                      <div className="why-match-box">
                        <Sparkles size={13} />
                        <p>{m.reason}</p>
                      </div>
                      <div className="skill-tags">
                        {m.skills.slice(0, 4).map((s) => (
                          <span key={s}>{s}</span>
                        ))}
                      </div>
                    </div>
                    <div className="match-side">
                      <MatchScoreRing score={m.score} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.section>
        </div>
      )}

      {/* Create Project Modal */}
      {showCreate && (
        <div
          className="modal-scrim"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowCreate(false);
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
                <span className="eyebrow">Build for the Ummah</span>
                <h2>Showcase a Muslim AI or community project</h2>
              </div>
              <button className="icon-button" aria-label="Close" onClick={() => setShowCreate(false)}>
                <X size={19} />
              </button>
            </div>

            <form className="form-stack" onSubmit={handleCreate}>
              <div className="form-grid">
                <label className="form-label">
                  Project title
                  <input required className="field" placeholder="e.g. IqraAI Quran Tutor" value={title} onChange={(e) => setTitle(e.target.value)} />
                </label>
                <label className="form-label">
                  Team name
                  <input required className="field" placeholder="e.g. Noor Builders" value={teamName} onChange={(e) => setTeamName(e.target.value)} />
                </label>
              </div>
              <label className="form-label">
                Short tagline
                <input required className="field" placeholder="One sentence describing what you are building" value={tagline} onChange={(e) => setTagline(e.target.value)} />
              </label>
              <label className="form-label">
                Problem it solves
                <textarea required rows={3} className="field" placeholder="Who does this serve and what injustice or gap does it solve?" value={problemSolved} onChange={(e) => setProblemSolved(e.target.value)} />
              </label>
              <label className="form-label">
                Current milestone (what you are working on now)
                <input required className="field" placeholder="e.g. Piloting with 3 local masjids" value={currentMilestone} onChange={(e) => setCurrentMilestone(e.target.value)} />
              </label>
              <div className="form-grid">
                <label className="form-label">
                  Tech & AI stack (comma-separated)
                  <input required className="field" placeholder="React, Python, RAG, Postgres" value={techStack} onChange={(e) => setTechStack(e.target.value)} />
                </label>
                <label className="form-label">
                  What you need (comma-separated)
                  <input required className="field" placeholder="ML mentor, Legal advisor, Volunteers" value={needs} onChange={(e) => setNeeds(e.target.value)} />
                </label>
              </div>
              <div className="form-grid">
                <label className="form-label">
                  Category
                  <select className="field" value={formCategory} onChange={(e) => setFormCategory(e.target.value)}>
                    {PROJECT_CATEGORIES.filter((c) => c !== 'All').map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
                <label className="form-label">
                  Progress ({progress}%)
                  <input type="range" min="5" max="100" value={progress} onChange={(e) => setProgress(e.target.value)} />
                </label>
              </div>
              <div className="modal-actions">
                <button type="button" className="button button-quiet" onClick={() => setShowCreate(false)}>
                  Cancel
                </button>
                <button type="submit" className="button button-primary" disabled={create.isPending}>
                  {create.isPending ? <LoaderCircle className="spin" size={15} /> : <Send size={15} />}
                  Publish project
                </button>
              </div>
            </form>
          </motion.section>
        </div>
      )}
    </div>
  );
}
