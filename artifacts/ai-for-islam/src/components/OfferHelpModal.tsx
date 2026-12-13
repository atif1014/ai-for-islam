import { useEffect, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { LoaderCircle, Send, X } from 'lucide-react';
import { editorialEase } from '@/components/MotionPrimitives';
import { useCreateHelpOffer } from '@/lib/platform-api';
import { useToast } from '@/hooks/use-toast';

export interface OfferTarget {
  targetType: 'project' | 'problem' | 'circle';
  targetId: number;
  title: string;
  subtitle?: string;
  suggestedSkills?: string[];
  defaultHoursPerWeek?: number | null;
  actionLabel?: string;
}

export function OfferHelpModal({
  target,
  onClose,
}: {
  target: OfferTarget;
  onClose: () => void;
}) {
  const createOffer = useCreateHelpOffer();
  const { toast } = useToast();
  const [message, setMessage] = useState('');
  const [skills, setSkills] = useState(target.suggestedSkills?.slice(0, 4).join(', ') ?? '');
  const [hoursPerWeek, setHoursPerWeek] = useState(
    target.defaultHoursPerWeek ? String(target.defaultHoursPerWeek) : '3',
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    createOffer.mutate(
      {
        targetType: target.targetType,
        targetId: target.targetId,
        message: message.trim(),
        skills: skills.trim(),
        hoursPerWeek: hoursPerWeek.trim() ? Number(hoursPerWeek) : null,
      },
      {
        onSuccess: () => {
          toast({
            title:
              target.targetType === 'circle'
                ? 'Request to join sent'
                : 'Offer of help sent',
            description: `Sent to the owner of ${target.title}. You can track it in My offers.`,
          });
          onClose();
        },
        onError: (err) => {
          toast({
            title: 'Could not send offer',
            description: err.message,
            variant: 'destructive',
          });
        },
      },
    );
  };

  const eyebrow =
    target.targetType === 'circle'
      ? 'Mentorship Circle · Request to join'
      : target.targetType === 'problem'
        ? 'Problems Board · Offer to help solve'
        : 'Projects Showcase · Offer help';

  return (
    <div
      className="modal-scrim"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.section
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="offer-help-title"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: editorialEase }}
      >
        <div className="modal-heading">
          <div>
            <span className="eyebrow">{eyebrow}</span>
            <h2 id="offer-help-title">{target.title}</h2>
            {target.subtitle && <p className="modal-explainer" style={{ marginTop: 4 }}>{target.subtitle}</p>}
          </div>
          <button
            type="button"
            className="icon-button"
            aria-label="Close dialog"
            onClick={onClose}
          >
            <X size={19} />
          </button>
        </div>

        <form className="form-stack" onSubmit={handleSubmit}>
          <label className="form-label">
            How can you help? (required)
            <textarea
              required
              minLength={5}
              rows={4}
              className="field"
              placeholder={
                target.targetType === 'circle'
                  ? 'Share your goals, background, and what you hope to build with this cohort…'
                  : 'Describe what you can take on or advise on so the project lead can accept and add you to the team…'
              }
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </label>

          <div className="form-grid">
            <label className="form-label">
              Skills you are offering
              <input
                className="field"
                placeholder="e.g. Legal review, React, RAG evaluation"
                value={skills}
                onChange={(e) => setSkills(e.target.value)}
              />
            </label>
            <label className="form-label">
              Hours per week (optional)
              <input
                type="number"
                min="1"
                max="40"
                className="field"
                placeholder="e.g. 3"
                value={hoursPerWeek}
                onChange={(e) => setHoursPerWeek(e.target.value)}
              />
            </label>
          </div>

          {createOffer.isError && (
            <div className="form-error" role="alert">
              {createOffer.error.message}
            </div>
          )}

          <div className="modal-actions">
            <button type="button" className="button button-quiet" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="button button-primary"
              disabled={createOffer.isPending || message.trim().length < 5}
            >
              {createOffer.isPending ? (
                <LoaderCircle className="spin" size={15} />
              ) : (
                <Send size={15} />
              )}
              {target.actionLabel ?? 'Send offer'}
            </button>
          </div>
        </form>
      </motion.section>
    </div>
  );
}
