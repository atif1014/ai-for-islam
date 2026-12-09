import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, CheckCircle2, Sparkles, Terminal, WandSparkles } from 'lucide-react';
import type { ExpertMatch, NeedBrief } from '@workspace/api-client-react';
import { editorialEase } from './MotionPrimitives';

const sequenceSteps = [
  'INGEST // Parsing plain-language community need…',
  'EXTRACT // Mapping required skills, domain & urgency…',
  'PLAN // Synthesizing actionable first step…',
  'RANK // Scoring verified Muslim experts in network…',
];

export function TypewriterText({ text, speed = 14 }: { text: string; speed?: number }) {
  const [shown, setShown] = useState(text);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !text) {
      setShown(text);
      return;
    }
    setShown('');
    let i = 0;
    const id = window.setInterval(() => {
      i += 2;
      setShown(text.slice(0, i));
      if (i >= text.length) window.clearInterval(id);
    }, speed);
    return () => window.clearInterval(id);
  }, [text, speed]);

  return (
    <span className="typewriter-output">
      {shown}
      {shown.length < text.length && <span className="typewriter-cursor" aria-hidden="true">▋</span>}
    </span>
  );
}

export function AiBriefSequence({
  isPending,
  brief,
}: {
  isPending: boolean;
  brief: NeedBrief | null;
}) {
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    if (!isPending) {
      setStepIdx(0);
      return;
    }
    const timer = window.setInterval(() => {
      setStepIdx((prev) => Math.min(prev + 1, sequenceSteps.length - 1));
    }, 550);
    return () => window.clearInterval(timer);
  }, [isPending]);

  if (isPending) {
    const progressPct = Math.round(((stepIdx + 1) / sequenceSteps.length) * 100);
    return (
      <motion.div
        className="ai-live-sequence"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: editorialEase }}
        role="status"
        aria-live="polite"
      >
        <div className="ai-scan-bar" aria-hidden="true" />
        <div className="ai-live-header">
          <span className="ai-pulse-dot" />
          <Terminal size={14} />
          <b>AI CONSOLE // ANALYZING NEED</b>
          <span className="ai-live-tag">{progressPct}%</span>
        </div>
        <div className="bar-track" style={{ marginBottom: 12 }}>
          <i style={{ width: `${progressPct}%`, transition: 'width 0.4s ease' }} />
        </div>
        <div className="ai-steps-list">
          {sequenceSteps.map((label, idx) => {
            const done = idx < stepIdx;
            const active = idx === stepIdx;
            return (
              <div
                key={label}
                className={`ai-step-line ${done ? 'is-done' : active ? 'is-active' : ''}`}
              >
                <span className="ai-step-marker">
                  {done ? <Check size={11} /> : active ? <Sparkles size={11} /> : <i />}
                </span>
                <span>{label}</span>
              </div>
            );
          })}
        </div>
      </motion.div>
    );
  }

  if (!brief) return null;

  return (
    <motion.div
      className="ai-brief-stream"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: editorialEase }}
    >
      <div className="ai-brief-stream-top">
        <CheckCircle2 size={16} />
        <b>AI BRIEF SYNTHESIZED</b>
        <span>
          {brief.category} · ~{brief.estimatedHours} hrs · {brief.urgency}
        </span>
      </div>
      <p className="ai-brief-first-step">
        <WandSparkles size={13} />{' '}
        <span>
          <em>First step:</em> <TypewriterText text={brief.firstStep} />
        </span>
      </p>
    </motion.div>
  );
}

export function MatchScoreRing({ score }: { score: number }) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const radius = 24;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="score-ring" aria-label={`${clamped} percent match`}>
      <svg width="60" height="60" viewBox="0 0 60 60">
        <defs>
          <linearGradient id="cyanElectricRing" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#7FEFF2" />
            <stop offset="45%" stopColor="#00D9F5" />
            <stop offset="100%" stopColor="#3557FF" />
          </linearGradient>
        </defs>
        <circle
          cx="30"
          cy="30"
          r={radius}
          fill="none"
          stroke="rgba(0, 217, 245, 0.16)"
          strokeWidth="4"
        />
        <motion.circle
          cx="30"
          cy="30"
          r={radius}
          fill="none"
          stroke="url(#cyanElectricRing)"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ duration: 0.9, ease: editorialEase }}
          transform="rotate(-90 30 30)"
        />
      </svg>
      <div className="score-ring-value">
        <b>{clamped}%</b>
        <small>fit</small>
      </div>
    </div>
  );
}

export function RankedMatchCard({
  match,
  index,
  isPending,
  onInvite,
}: {
  match: ExpertMatch;
  index: number;
  isPending: boolean;
  onInvite: () => void;
}) {
  const invited =
    match.status === 'invited' ||
    match.status === 'accepted' ||
    match.status === 'in_progress' ||
    match.status === 'completed';

  return (
    <motion.div
      className="match-card"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: index * 0.08, ease: editorialEase }}
    >
      <div className="match-avatar">
        {match.expertName
          .split(' ')
          .map((n) => n[0])
          .slice(0, 2)
          .join('')}
      </div>
      <div className="match-content">
        <div className="match-title-row">
          <b>{match.expertName}</b>
          {index === 0 && <span className="top-match-badge">Top match</span>}
        </div>
        <small>
          {match.profession} · {match.location}
        </small>
        <div className="why-match-box">
          <Sparkles size={13} />
          <p>
            <strong>Why this match:</strong> {match.reason}
          </p>
        </div>
        <div className="skill-tags">
          {match.skills.slice(0, 4).map((skill) => (
            <span key={skill}>{skill}</span>
          ))}
        </div>
      </div>
      <div className="match-side">
        <MatchScoreRing score={match.score} />
        <button
          type="button"
          className={`button ${invited ? 'button-quiet' : 'button-primary'} button-compact`}
          disabled={invited || isPending}
          onClick={onInvite}
        >
          {invited ? (
            <>
              <Check size={14} />{' '}
              {match.status === 'invited' ? 'Invited' : match.status.replace('_', ' ')}
            </>
          ) : (
            'Invite'
          )}
        </button>
      </div>
    </motion.div>
  );
}
