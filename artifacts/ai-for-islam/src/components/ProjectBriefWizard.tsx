import { useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, LoaderCircle, Send, Sparkles, WandSparkles, X } from 'lucide-react';
import { editorialEase } from '@/components/MotionPrimitives';
import {
  SKILL_FAMILY_OPTIONS,
  useAnalyzeProblem,
  type ProjectBriefFields,
} from '@/lib/platform-api';

const PROJECT_CATEGORIES = [
  'Education & Mentorship',
  'Legal & Advocacy',
  'Environment & Stewardship',
  'Finance & Zakat',
  'Faith & Community',
  'Design & Technology',
];

const PROBLEM_CATEGORIES = [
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

export interface BriefWizardValues extends ProjectBriefFields {
  title: string;
  tagline?: string;
  teamName?: string;
  organization?: string;
  category: string;
  problemSolved: string;
  currentMilestone?: string;
  techStack?: string[];
  needs?: string[];
  progress?: number;
  summary?: string;
  rootCauses?: string[];
  solutionPlan?: string[];
  skillsNeeded?: string[];
  urgency?: 'urgent' | 'soon' | 'flexible';
}

export function ProjectBriefWizard({
  mode,
  initialValues,
  isPending,
  onSubmit,
  onClose,
}: {
  mode: 'create-project' | 'edit-project' | 'create-problem';
  initialValues?: Partial<BriefWizardValues>;
  isPending: boolean;
  onSubmit: (values: Record<string, unknown>) => void;
  onClose: () => void;
}) {
  const isProblem = mode === 'create-problem';
  const analyze = useAnalyzeProblem();
  const [step, setStep] = useState(0);
  const [stepError, setStepError] = useState<string | null>(null);

  // Step 1: Basics
  const [title, setTitle] = useState(initialValues?.title ?? '');
  const [tagline, setTagline] = useState(initialValues?.tagline ?? '');
  const [teamName, setTeamName] = useState(initialValues?.teamName ?? '');
  const [organization, setOrganization] = useState(initialValues?.organization ?? '');
  const [category, setCategory] = useState(
    initialValues?.category ?? (isProblem ? 'AI & Technology' : 'Education & Mentorship'),
  );
  const [problemSummary, setProblemSummary] = useState(
    initialValues?.problemSummary ?? initialValues?.problemSolved ?? '',
  );
  const [affectedCommunity, setAffectedCommunity] = useState(initialValues?.affectedCommunity ?? '');
  const [peopleAffectedEstimate, setPeopleAffectedEstimate] = useState(
    initialValues?.peopleAffectedEstimate ? String(initialValues.peopleAffectedEstimate) : '',
  );

  // Step 2: Situation
  const [currentStatus, setCurrentStatus] = useState<'idea' | 'started' | 'stuck' | 'needs_scaling'>(
    initialValues?.currentStatus ?? 'started',
  );
  const [triedBefore, setTriedBefore] = useState(initialValues?.triedBefore ?? '');
  const [currentMilestone, setCurrentMilestone] = useState(initialValues?.currentMilestone ?? '');
  const [techStackText, setTechStackText] = useState(initialValues?.techStack?.join(', ') ?? '');
  const [rootCausesText, setRootCausesText] = useState(initialValues?.rootCauses?.join('\n') ?? '');
  const [solutionPlanText, setSolutionPlanText] = useState(initialValues?.solutionPlan?.join('\n') ?? '');

  // Step 3: Help needed
  const [helpSkills, setHelpSkills] = useState<string[]>(initialValues?.helpSkills ?? []);
  const [needsText, setNeedsText] = useState(
    (isProblem ? initialValues?.skillsNeeded : initialValues?.needs)?.join(', ') ?? '',
  );
  const [hoursPerWeek, setHoursPerWeek] = useState(
    initialValues?.hoursPerWeek ? String(initialValues.hoursPerWeek) : '3',
  );
  const [communityBenefit, setCommunityBenefit] = useState(initialValues?.communityBenefit ?? '');

  // Step 4: Logistics
  const [city, setCity] = useState(initialValues?.city ?? '');
  const [region, setRegion] = useState(initialValues?.region ?? '');
  const [country, setCountry] = useState(initialValues?.country ?? '');
  const [meetingPreference, setMeetingPreference] = useState<'online' | 'in_person' | 'either'>(
    initialValues?.meetingPreference ?? 'either',
  );
  const [timelineUrgency, setTimelineUrgency] = useState(initialValues?.timelineUrgency ?? 'within 1 month');
  const [urgency, setUrgency] = useState<'urgent' | 'soon' | 'flexible'>(initialValues?.urgency ?? 'soon');

  const steps = ['Basics', 'Situation', 'Help needed', 'Logistics'];

  const toggleSkillFamily = (skill: string) => {
    setHelpSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill],
    );
  };

  const handleAnalyzeProblem = () => {
    if (problemSummary.trim().length < 10) return;
    analyze.mutate(
      { description: problemSummary.trim(), organization: organization.trim() },
      {
        onSuccess: (data) => {
          if (!title.trim()) setTitle(data.title);
          setCategory(data.category);
          setRootCausesText(data.rootCauses.join('\n'));
          setSolutionPlanText(data.solutionPlan.join('\n'));
          setNeedsText(data.skillsNeeded.join(', '));
          setUrgency(data.urgency);
        },
      },
    );
  };

  const validateStep = (idx: number): string | null => {
    if (idx === 0) {
      if (title.trim().length < 4) return 'Please enter a clear title (at least 4 characters).';
      if (isProblem && organization.trim().length < 2) return 'Please enter the masjid, school, or group name.';
      if (!isProblem && teamName.trim().length < 2) return 'Please enter your team or group name.';
      if (problemSummary.trim().length < 10) return 'Please describe the problem in plain words (at least 10 characters).';
      if (affectedCommunity.trim().length < 3) return 'Please note who is affected by this problem.';
    } else if (idx === 1) {
      if (triedBefore.trim().length < 5) return 'Please share what has been tried before (or write "Nothing tried yet").';
      if (!isProblem && currentMilestone.trim().length < 4) return 'Please describe your current milestone.';
    } else if (idx === 2) {
      if (helpSkills.length === 0) return 'Select at least one skill area you need help with.';
      if (communityBenefit.trim().length < 5) return 'Please describe how solving this will benefit the community.';
    } else if (idx === 3) {
      if (!city.trim() || !country.trim()) return 'Please provide at least city and country so we can find local and online matches.';
    }
    return null;
  };

  const handleNext = () => {
    const err = validateStep(step);
    if (err) {
      setStepError(err);
      return;
    }
    setStepError(null);
    setStep((s) => Math.min(steps.length - 1, s + 1));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const err = validateStep(step);
    if (err) {
      setStepError(err);
      return;
    }
    setStepError(null);

    const parsedNeeds = needsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const effectiveSkills = parsedNeeds.length > 0 ? parsedNeeds : helpSkills;

    const briefPayload = {
      problemSummary: problemSummary.trim(),
      affectedCommunity: affectedCommunity.trim(),
      peopleAffectedEstimate: peopleAffectedEstimate.trim() ? Number(peopleAffectedEstimate) : null,
      currentStatus,
      triedBefore: triedBefore.trim(),
      helpSkills,
      hoursPerWeek: hoursPerWeek.trim() ? Number(hoursPerWeek) : 3,
      communityBenefit: communityBenefit.trim(),
      city: city.trim(),
      region: region.trim() || null,
      country: country.trim(),
      meetingPreference,
      timelineUrgency: timelineUrgency.trim() || 'flexible',
    };

    if (isProblem) {
      const causes = rootCausesText.split('\n').map((s) => s.trim()).filter(Boolean);
      const plan = solutionPlanText.split('\n').map((s) => s.trim()).filter(Boolean);
      onSubmit({
        organization: organization.trim(),
        category,
        title: title.trim(),
        description: problemSummary.trim(),
        summary: problemSummary.trim().slice(0, 260),
        rootCauses: causes.length > 0 ? causes : ['Limited specialist capacity inside the organization'],
        solutionPlan: plan.length > 0 ? plan : ['Hold a 30-minute scoping call with matched Muslim experts'],
        skillsNeeded: effectiveSkills,
        urgency,
        ...briefPayload,
      });
    } else {
      const stack = techStackText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      onSubmit({
        title: title.trim(),
        tagline: tagline.trim() || problemSummary.trim().slice(0, 140),
        problemSolved: problemSummary.trim(),
        teamName: teamName.trim(),
        currentMilestone: currentMilestone.trim(),
        techStack: stack.length > 0 ? stack : ['AI Workflow', 'Web App'],
        needs: effectiveSkills,
        category,
        progress: initialValues?.progress ?? (currentStatus === 'idea' ? 15 : currentStatus === 'needs_scaling' ? 75 : 35),
        ...briefPayload,
      });
    }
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
            <span className="eyebrow">
              {mode === 'edit-project'
                ? 'Edit Project Brief'
                : isProblem
                  ? 'Community Problem Brief'
                  : 'New Project Brief'}
            </span>
            <h2>
              {mode === 'edit-project'
                ? 'Update your project brief'
                : isProblem
                  ? 'Bring a community problem'
                  : 'Launch a project with a clear brief'}
            </h2>
          </div>
          <button type="button" className="icon-button" aria-label="Close" onClick={onClose}>
            <X size={19} />
          </button>
        </div>

        {/* Progress dots */}
        <div className="wizard-progress" aria-label="Form progress">
          {steps.map((label, idx) => (
            <button
              type="button"
              key={label}
              className={`wizard-step-dot ${idx === step ? 'is-current' : idx < step ? 'is-done' : ''}`}
              onClick={() => {
                if (idx <= step) {
                  setStepError(null);
                  setStep(idx);
                }
              }}
            >
              <span className="wizard-dot-circle">
                {idx < step ? <Check size={12} /> : idx + 1}
              </span>
              <span className="wizard-dot-label">{label}</span>
            </button>
          ))}
        </div>

        <form className="form-stack" onSubmit={handleSubmit}>
          {step === 0 && (
            <>
              <div className="form-grid">
                <label className="form-label">
                  {isProblem ? 'Problem title *' : 'Project title *'}
                  <input
                    required
                    className="field"
                    placeholder={isProblem ? 'e.g. Multilingual tenancy intake for newcomers' : 'e.g. SalamDesk Masjid AI Helper'}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                  <small className="field-hint">A clear, plain title an expert can scan in 3 seconds.</small>
                </label>

                {isProblem ? (
                  <label className="form-label">
                    Masjid, school, or group *
                    <input
                      required
                      className="field"
                      placeholder="e.g. Al-Rahmah Community Center"
                      value={organization}
                      onChange={(e) => setOrganization(e.target.value)}
                    />
                    <small className="field-hint">Who is bringing this challenge forward?</small>
                  </label>
                ) : (
                  <label className="form-label">
                    Team or organization name *
                    <input
                      required
                      className="field"
                      placeholder="e.g. Noor Builders Collective"
                      value={teamName}
                      onChange={(e) => setTeamName(e.target.value)}
                    />
                    <small className="field-hint">The group or masjid leading this effort.</small>
                  </label>
                )}
              </div>

              {!isProblem && (
                <label className="form-label">
                  One-line summary (tagline)
                  <input
                    className="field"
                    placeholder="e.g. Multilingual AI welcome desk for newcomer families"
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                  />
                  <small className="field-hint">Shown on the project card beneath the title.</small>
                </label>
              )}

              <label className="form-label">
                The problem in plain words *
                <textarea
                  required
                  rows={3}
                  className="field"
                  placeholder="Describe what is happening today and why it matters — no jargon needed."
                  value={problemSummary}
                  onChange={(e) => setProblemSummary(e.target.value)}
                />
                <small className="field-hint">Helpers read this first to decide if their background fits.</small>
              </label>

              {isProblem && (
                <div className="ai-structure">
                  <div>
                    <WandSparkles size={16} />
                    <span>
                      <b>Optional: draft plan with AI</b>
                      <small>Fills in root causes, steps, and suggested skills from your description.</small>
                    </span>
                  </div>
                  <button
                    type="button"
                    className="button button-outline button-compact"
                    disabled={analyze.isPending || problemSummary.trim().length < 10}
                    onClick={handleAnalyzeProblem}
                  >
                    {analyze.isPending ? <LoaderCircle className="spin" size={14} /> : <Sparkles size={14} />}
                    Analyze with AI
                  </button>
                </div>
              )}

              <div className="form-grid">
                <label className="form-label">
                  Who is affected? *
                  <input
                    required
                    className="field"
                    placeholder="e.g. Newcomer families in Mississauga & Toronto"
                    value={affectedCommunity}
                    onChange={(e) => setAffectedCommunity(e.target.value)}
                  />
                  <small className="field-hint">The specific families, students, or staff served.</small>
                </label>
                <label className="form-label">
                  Estimated people affected
                  <input
                    type="number"
                    min="1"
                    className="field"
                    placeholder="e.g. 500"
                    value={peopleAffectedEstimate}
                    onChange={(e) => setPeopleAffectedEstimate(e.target.value)}
                  />
                  <small className="field-hint">A rough estimate helps scope the impact.</small>
                </label>
              </div>

              <label className="form-label">
                Category
                <select className="field" value={category} onChange={(e) => setCategory(e.target.value)}>
                  {(isProblem ? PROBLEM_CATEGORIES : PROJECT_CATEGORIES).map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <small className="field-hint">Used to match you with experts in the right discipline.</small>
              </label>
            </>
          )}

          {step === 1 && (
            <>
              <label className="form-label">
                Current situation *
                <div className="wizard-choice-grid">
                  {(
                    [
                      { value: 'idea', label: 'Idea', note: 'Early concept, scoping first step' },
                      { value: 'started', label: 'Started', note: 'Prototype or pilot underway' },
                      { value: 'stuck', label: 'Stuck', note: 'Hit a specific blocker' },
                      { value: 'needs_scaling', label: 'Needs scaling', note: 'Working locally, ready to grow' },
                    ] as const
                  ).map((opt) => (
                    <button
                      type="button"
                      key={opt.value}
                      className={`wizard-choice-card ${currentStatus === opt.value ? 'is-selected' : ''}`}
                      onClick={() => setCurrentStatus(opt.value)}
                    >
                      <b>{opt.label}</b>
                      <small>{opt.note}</small>
                    </button>
                  ))}
                </div>
                <small className="field-hint">Tells experts whether you need discovery advice or hands-on unblocking.</small>
              </label>

              <label className="form-label">
                What have you tried before, and what happened? *
                <textarea
                  required
                  rows={3}
                  className="field"
                  placeholder="e.g. We tried tracking volunteer shifts in WhatsApp and Excel, but messages got buried and 30% of shifts were missed."
                  value={triedBefore}
                  onChange={(e) => setTriedBefore(e.target.value)}
                />
                <small className="field-hint">Saves experts from suggesting things you already tested.</small>
              </label>

              {!isProblem ? (
                <div className="form-grid">
                  <label className="form-label">
                    Current milestone *
                    <input
                      required
                      className="field"
                      placeholder="e.g. Testing Arabic & Urdu flows with 2 local masjids"
                      value={currentMilestone}
                      onChange={(e) => setCurrentMilestone(e.target.value)}
                    />
                    <small className="field-hint">What you are working toward right now.</small>
                  </label>
                  <label className="form-label">
                    Tech &amp; AI tools used (comma-separated)
                    <input
                      className="field"
                      placeholder="e.g. TypeScript, RAG Pipeline, PostgreSQL"
                      value={techStackText}
                      onChange={(e) => setTechStackText(e.target.value)}
                    />
                    <small className="field-hint">Optional — leave blank if you are still deciding.</small>
                  </label>
                </div>
              ) : (
                <div className="form-grid">
                  <label className="form-label">
                    Key blockers / root causes (one per line)
                    <textarea
                      rows={3}
                      className="field"
                      placeholder="Limited specialist capacity&#10;Language barriers for families"
                      value={rootCausesText}
                      onChange={(e) => setRootCausesText(e.target.value)}
                    />
                    <small className="field-hint">Optional — auto-filled if you used AI analysis.</small>
                  </label>
                  <label className="form-label">
                    Initial steps you envision (one per line)
                    <textarea
                      rows={3}
                      className="field"
                      placeholder="Run 30-min discovery call&#10;Review draft templates with an expert"
                      value={solutionPlanText}
                      onChange={(e) => setSolutionPlanText(e.target.value)}
                    />
                    <small className="field-hint">Optional — helpers can refine this with you.</small>
                  </label>
                </div>
              )}
            </>
          )}

          {step === 2 && (
            <>
              <div className="form-label">
                Skills needed (select all that apply) *
                <div className="wizard-skill-pills">
                  {SKILL_FAMILY_OPTIONS.map((skill) => {
                    const selected = helpSkills.includes(skill);
                    return (
                      <button
                        type="button"
                        key={skill}
                        className={`filter-pill ${selected ? 'filter-selected' : ''}`}
                        onClick={() => toggleSkillFamily(skill)}
                      >
                        {selected && <Check size={12} style={{ marginRight: 4, display: 'inline' }} />}
                        {skill}
                      </button>
                    );
                  })}
                </div>
                <small className="field-hint">Drives Closest Matches and prefills the Offer Help modal for experts.</small>
              </div>

              <div className="form-grid">
                <label className="form-label">
                  Specific roles or skills (comma-separated)
                  <input
                    className="field"
                    placeholder="e.g. Tenancy lawyer, RAG engineer, Grant advisor"
                    value={needsText}
                    onChange={(e) => setNeedsText(e.target.value)}
                  />
                  <small className="field-hint">Optional finer detail beyond the skill areas above.</small>
                </label>
                <label className="form-label">
                  Estimated hours per week
                  <input
                    type="number"
                    min="1"
                    max="40"
                    className="field"
                    value={hoursPerWeek}
                    onChange={(e) => setHoursPerWeek(e.target.value)}
                  />
                  <small className="field-hint">Realistic weekly commitment from a volunteer expert.</small>
                </label>
              </div>

              <label className="form-label">
                How will this benefit the community? *
                <textarea
                  required
                  rows={3}
                  className="field"
                  placeholder="e.g. Families understand legal deadlines the same day in their home language and arrive prepared for pro-bono counsel."
                  value={communityBenefit}
                  onChange={(e) => setCommunityBenefit(e.target.value)}
                />
                <small className="field-hint">Concrete outcome once the problem is solved.</small>
              </label>
            </>
          )}

          {step === 3 && (
            <>
              <div className="form-grid">
                <label className="form-label">
                  City *
                  <input
                    required
                    className="field"
                    placeholder="e.g. Toronto"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  />
                  <small className="field-hint">Used to prioritize nearby experts who can meet locally.</small>
                </label>
                <label className="form-label">
                  Province / State / Region
                  <input
                    className="field"
                    placeholder="e.g. Ontario"
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                  />
                  <small className="field-hint">Optional regional context.</small>
                </label>
              </div>

              <div className="form-grid">
                <label className="form-label">
                  Country *
                  <input
                    required
                    className="field"
                    placeholder="e.g. Canada"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                  />
                  <small className="field-hint">Helps match country-specific legal, finance, or clinic expertise.</small>
                </label>
                <label className="form-label">
                  Meeting preference
                  <select
                    className="field"
                    value={meetingPreference}
                    onChange={(e) => setMeetingPreference(e.target.value as 'online' | 'in_person' | 'either')}
                  >
                    <option value="either">Either online or in person</option>
                    <option value="online">Online only (Zoom / Meet / Teams)</option>
                    <option value="in_person">In person preferred</option>
                  </select>
                  <small className="field-hint">Controls whether local matches show In person or Online.</small>
                </label>
              </div>

              <div className="form-grid">
                <label className="form-label">
                  Timeline / urgency
                  <select
                    className="field"
                    value={timelineUrgency}
                    onChange={(e) => {
                      setTimelineUrgency(e.target.value);
                      if (e.target.value === 'urgent') setUrgency('urgent');
                      else if (e.target.value === 'flexible') setUrgency('flexible');
                      else setUrgency('soon');
                    }}
                  >
                    <option value="urgent">Urgent (within 1–2 weeks)</option>
                    <option value="within 1 month">Within 1 month</option>
                    <option value="within 2 months">Within 2 months</option>
                    <option value="flexible">Flexible timeline</option>
                  </select>
                  <small className="field-hint">Sets expectations for how soon you want to meet.</small>
                </label>
              </div>
            </>
          )}

          {stepError && (
            <div className="form-error" role="alert">
              {stepError}
            </div>
          )}

          <div className="modal-actions">
            {step > 0 ? (
              <button
                type="button"
                className="button button-outline"
                onClick={() => {
                  setStepError(null);
                  setStep((s) => s - 1);
                }}
              >
                <ArrowLeft size={15} /> Back
              </button>
            ) : (
              <button type="button" className="button button-quiet" onClick={onClose}>
                Cancel
              </button>
            )}

            {step < steps.length - 1 ? (
              <button type="button" className="button button-primary" onClick={handleNext}>
                Next <ArrowRight size={15} />
              </button>
            ) : (
              <button type="submit" className="button button-primary" disabled={isPending}>
                {isPending ? <LoaderCircle className="spin" size={15} /> : <Send size={15} />}
                {mode === 'edit-project'
                  ? 'Save project brief'
                  : isProblem
                    ? 'Post problem brief'
                    : 'Publish project'}
              </button>
            )}
          </div>
        </form>
      </motion.section>
    </div>
  );
}
