import { motion } from 'framer-motion';
import type { ReactNode } from 'react';

export const editorialEase = [0.22, 1, 0.36, 1] as const;

export function ScrollReveal({
  children,
  delay = 0,
  y = 14,
  className = '',
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0.98, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{ duration: 0.55, delay, ease: editorialEase }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function PageTransition({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.42, ease: editorialEase }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function ArabicVerseCard({
  arabic,
  translation,
  source,
  compact = false,
}: {
  arabic: string;
  translation: string;
  source: string;
  compact?: boolean;
}) {
  return (
    <aside className={`arabic-verse ${compact ? 'arabic-verse-compact' : ''}`} aria-label={source}>
      <div className="arabic-ornament" aria-hidden="true">
        <span />
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <path
            d="M12 1.5L14.8 8.2L21.5 11L14.8 13.8L12 20.5L9.2 13.8L2.5 11L9.2 8.2L12 1.5Z"
            stroke="currentColor"
            strokeWidth="1.2"
          />
          <circle cx="12" cy="11" r="2.2" fill="currentColor" />
        </svg>
        <span />
      </div>
      <p className="arabic-script" lang="ar" dir="rtl">
        {arabic}
      </p>
      <p className="arabic-translation">“{translation}”</p>
      <span className="arabic-source">{source}</span>
    </aside>
  );
}
