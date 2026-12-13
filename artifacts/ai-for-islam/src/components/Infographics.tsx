import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  BookOpen,
  Code2,
  Compass,
  HandHeart,
  Lightbulb,
  Scale,
  Sparkles,
  UsersRound,
  WandSparkles,
} from 'lucide-react';
import { editorialEase } from './MotionPrimitives';

const howItWorksNodes = [
  {
    step: '01',
    title: 'Problem posted',
    caption: 'A masjid, charity, or member shares a real challenge in plain language.',
    icon: Lightbulb,
  },
  {
    step: '02',
    title: 'AI breaks it down',
    caption: 'AI maps root causes, a clear step-by-step plan, and required skills.',
    icon: WandSparkles,
  },
  {
    step: '03',
    title: 'Matched with experts & mentors',
    caption: 'Verified Muslim engineers, lawyers, doctors, and scholars are ranked with reasons.',
    icon: Sparkles,
  },
  {
    step: '04',
    title: 'Team builds',
    caption: 'Solvers claim the problem, mentor youth, and ship ethical tools together.',
    icon: Code2,
  },
  {
    step: '05',
    title: 'Impact measured',
    caption: 'Hours given, problems solved, and active projects update live for the Ummah.',
    icon: Activity,
  },
];

export function HowItWorksFlow() {
  return (
    <div className="flow-infographic" role="list" aria-label="How AI for Islam works">
      <div className="flow-track-line" aria-hidden="true">
        <motion.span
          className="flow-track-pulse"
          initial={{ x: '-20%' }}
          animate={{ x: '120%' }}
          transition={{ duration: 3.6, repeat: Infinity, ease: 'linear' }}
        />
      </div>
      {howItWorksNodes.map((node, index) => {
        const Icon = node.icon;
        return (
          <motion.article
            key={node.step}
            role="listitem"
            className="flow-node"
            initial={{ opacity: 0.96, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 'some' }}
            transition={{ duration: 0.45, delay: index * 0.07, ease: editorialEase }}
          >
            <div className="flow-node-top">
              <span className="flow-node-icon">
                <Icon size={18} />
              </span>
              <span className="flow-node-step">{node.step}</span>
            </div>
            <h3>{node.title}</h3>
            <p>{node.caption}</p>
          </motion.article>
        );
      })}
    </div>
  );
}

const builderStages = [
  {
    step: '01',
    title: 'Consume',
    caption: 'Start by seeing where current technology fails our values and communities.',
    icon: Compass,
  },
  {
    step: '02',
    title: 'Learn',
    caption: 'Join mentorship circles to master AI, law, medicine, and Islamic ethics.',
    icon: BookOpen,
  },
  {
    step: '03',
    title: 'Contribute',
    caption: 'Pledge skills sadaqah and step into open community problems as a solver.',
    icon: HandHeart,
  },
  {
    step: '04',
    title: 'Build',
    caption: 'Co-create open Muslim AI tools, civic platforms, and neighborhood initiatives.',
    icon: UsersRound,
  },
  {
    step: '05',
    title: 'Lead & Establish Justice',
    caption: 'Mentor the next cohort and uphold ‘Adl and Khilafah across the earth.',
    icon: Scale,
  },
];

export function ConsumersToBuildersJourney() {
  return (
    <section className="journey-infographic-wrap" aria-label="From consumers to builders journey">
      <div className="section-header-inline">
        <div>
          <span className="eyebrow">The Ummah Builder Pathway</span>
          <h2>
            From consumers to <em>builders &amp; leaders.</em>
          </h2>
        </div>
        <p>Every member moves along an intentional path from passive tech user to active builder, mentor, and steward.</p>
      </div>

      <div className="journey-track" role="list">
        <div className="journey-progress-rail" aria-hidden="true">
          <motion.div
            className="journey-progress-fill"
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true, amount: 'some' }}
            transition={{ duration: 1.1, ease: editorialEase }}
          />
        </div>

        {builderStages.map((stage, idx) => {
          const Icon = stage.icon;
          return (
            <motion.article
              key={stage.step}
              role="listitem"
              className="journey-stage"
              initial={{ opacity: 0.96, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{ duration: 0.45, delay: idx * 0.08, ease: editorialEase }}
            >
              <span className="journey-badge">
                <Icon size={17} />
              </span>
              <span className="journey-step-num">STAGE {stage.step}</span>
              <h3>{stage.title}</h3>
              <p>{stage.caption}</p>
            </motion.article>
          );
        })}
      </div>
    </section>
  );
}

const DONUT_PALETTE = [
  '#7FEFF2',
  '#00D9F5',
  '#1E9BFF',
  '#3557FF',
  '#5AC8FF',
  '#38BDF8',
  '#6366F1',
  '#93C5FD',
  '#0EA5E9',
];

export function SkillsByFieldChart({
  data,
}: {
  data: Array<{ category: string; count: number }>;
}) {
  const [hovered, setHovered] = useState<string | null>(null);
  const total = data.reduce((sum, item) => sum + item.count, 0);

  if (total === 0) {
    return (
      <div className="empty-state" style={{ padding: 24 }}>
        <p>Skills distribution will appear as experts join.</p>
      </div>
    );
  }

  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  let offsetAcc = 0;

  const slices = data.slice(0, 8).map((item, idx) => {
    const pct = item.count / total;
    const length = pct * circumference;
    const dashOffset = -offsetAcc;
    offsetAcc += length;
    return {
      ...item,
      pct: Math.round(pct * 100),
      color: DONUT_PALETTE[idx % DONUT_PALETTE.length],
      length,
      dashOffset,
    };
  });

  const activeSlice = slices.find((s) => s.category === hovered) ?? slices[0];

  return (
    <div className="donut-chart-layout">
      <div className="donut-svg-wrap">
        <svg viewBox="0 0 180 180" width="180" height="180" role="img" aria-label="Skills by field donut chart">
          <circle
            cx="90"
            cy="90"
            r={radius}
            fill="none"
            stroke="rgba(30, 155, 255, 0.14)"
            strokeWidth="18"
          />
          {slices.map((slice, idx) => (
            <motion.circle
              key={slice.category}
              cx="90"
              cy="90"
              r={radius}
              fill="none"
              stroke={slice.color}
              strokeWidth={hovered === slice.category ? 22 : 18}
              strokeDasharray={`${Math.max(0, slice.length - 2)} ${circumference}`}
              strokeDashoffset={slice.dashOffset}
              transform="rotate(-90 90 90)"
              initial={{ opacity: 0.25 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{ duration: 0.65, delay: idx * 0.06, ease: editorialEase }}
              style={{ cursor: 'pointer', transition: 'stroke-width 0.2s ease' }}
              onMouseEnter={() => setHovered(slice.category)}
              onMouseLeave={() => setHovered(null)}
            />
          ))}
        </svg>
        <div className="donut-center-readout">
          <strong>{activeSlice.pct}%</strong>
          <span>{activeSlice.category.split(' ')[0]}</span>
          <small>{activeSlice.count} experts</small>
        </div>
      </div>

      <ul className="donut-legend">
        {slices.map((slice) => (
          <li
            key={slice.category}
            className={hovered === slice.category ? 'is-active' : ''}
            onMouseEnter={() => setHovered(slice.category)}
            onMouseLeave={() => setHovered(null)}
          >
            <span className="donut-swatch" style={{ backgroundColor: slice.color }} />
            <span className="donut-label">{slice.category}</span>
            <span className="donut-value">
              {slice.count} ({slice.pct}%)
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
