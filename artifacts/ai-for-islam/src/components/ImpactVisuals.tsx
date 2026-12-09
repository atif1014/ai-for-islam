import { motion } from 'framer-motion';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CheckCircle2, Clock3, HeartHandshake, Sparkles } from 'lucide-react';
import type { CategoryImpact, Expert, Need } from '@workspace/api-client-react';
import { editorialEase } from './MotionPrimitives';

const barPalette = ['#7feff2', '#00d9f5', '#1e9bff', '#3557ff', '#4ce0f5', '#5d86ff'];

export function ImpactCategoryChart({ categories }: { categories: CategoryImpact[] }) {
  const data = categories.slice(0, 7).map((item) => ({
    name: item.category.replace(' & ', ' / '),
    shortName:
      item.category.length > 18 ? `${item.category.slice(0, 17)}…` : item.category,
    count: item.count,
  }));

  if (!data.length) {
    return (
      <div className="category-empty">
        <span className="category-star">✳</span>
        <p>Every skill carries its own kind of possibility.</p>
      </div>
    );
  }

  return (
    <div className="impact-chart-wrap" aria-label="Community needs by category chart">
      <ResponsiveContainer width="100%" height={240}>
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 4, right: 18, left: 4, bottom: 4 }}
        >
          <CartesianGrid
            strokeDasharray="3 4"
            horizontal={false}
            stroke="rgba(0, 217, 245, 0.14)"
          />
          <XAxis
            type="number"
            allowDecimals={false}
            tick={{ fill: '#9FB0D0', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="shortName"
            width={132}
            tick={{ fill: '#F2F7FF', fontSize: 11, fontFamily: 'Plus Jakarta Sans' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: 'rgba(0, 217, 245, 0.08)' }}
            contentStyle={{
              backgroundColor: 'rgba(11, 20, 51, 0.96)',
              border: '1px solid rgba(0, 217, 245, 0.38)',
              borderRadius: '12px',
              color: '#F2F7FF',
              fontSize: '12px',
              boxShadow: '0 14px 36px rgba(0,0,0,0.45)',
            }}
            formatter={(value: number) => [`${value} ${value === 1 ? 'need' : 'needs'}`, 'Active']}
          />
          <Bar dataKey="count" radius={[0, 8, 8, 0]} barSize={16}>
            {data.map((entry, idx) => (
              <Cell key={entry.name} fill={barPalette[idx % barPalette.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

interface FeedItem {
  id: string;
  kind: 'pledge' | 'matched' | 'completed' | 'need';
  headline: string;
  meta: string;
}

export function LiveActivityFeed({
  experts,
  needs,
  limit = 6,
}: {
  experts: Expert[];
  needs: Need[];
  limit?: number;
}) {
  const items: FeedItem[] = [];

  needs.slice(0, 4).forEach((need) => {
    if (need.status === 'completed') {
      items.push({
        id: `need-done-${need.id}`,
        kind: 'completed',
        headline: `${need.organization} completed “${need.title}”`,
        meta: `${need.category} · ${need.estimatedHours} hrs`,
      });
    } else if (need.status === 'matched' || need.status === 'in_progress') {
      items.push({
        id: `need-match-${need.id}`,
        kind: 'matched',
        headline: `${need.organization} need matched via AI`,
        meta: `${need.title} · ${need.category}`,
      });
    } else {
      items.push({
        id: `need-open-${need.id}`,
        kind: 'need',
        headline: `${need.organization} posted a new need`,
        meta: `${need.title} · ${need.urgency}`,
      });
    }
  });

  experts.slice(0, 4).forEach((expert) => {
    items.push({
      id: `expert-${expert.id}`,
      kind: 'pledge',
      headline: `${expert.name} pledged ${expert.pledgedHours} hours as sadaqah`,
      meta: `${expert.profession} · ${expert.location || 'Remote'}`,
    });
  });

  // Interleave needs and pledges so the feed feels dynamic and balanced
  const interleaved: FeedItem[] = [];
  const needEvents = items.filter((i) => i.kind !== 'pledge');
  const pledgeEvents = items.filter((i) => i.kind === 'pledge');
  const maxLen = Math.max(needEvents.length, pledgeEvents.length);
  for (let i = 0; i < maxLen; i++) {
    if (pledgeEvents[i]) interleaved.push(pledgeEvents[i]);
    if (needEvents[i]) interleaved.push(needEvents[i]);
  }

  const visible = interleaved.slice(0, limit);

  return (
    <div className="activity-feed" aria-label="Live community activity feed">
      {visible.map((entry, idx) => (
        <motion.div
          key={entry.id}
          className="activity-row"
          initial={{ opacity: 0.98, x: -6 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.38, delay: idx * 0.04, ease: editorialEase }}
        >
          <span className={`activity-icon activity-${entry.kind}`} aria-hidden="true">
            {entry.kind === 'completed' ? (
              <CheckCircle2 size={14} />
            ) : entry.kind === 'matched' ? (
              <HeartHandshake size={14} />
            ) : entry.kind === 'pledge' ? (
              <Clock3 size={14} />
            ) : (
              <Sparkles size={14} />
            )}
          </span>
          <div className="activity-body">
            <b>{entry.headline}</b>
            <small>{entry.meta}</small>
          </div>
        </motion.div>
      ))}
    </div>
  );
}
