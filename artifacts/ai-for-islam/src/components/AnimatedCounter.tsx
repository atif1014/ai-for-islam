import { useEffect, useRef, useState } from 'react';

export function AnimatedCounter({
  value,
  duration = 900,
  suffix = '',
}: {
  value: number;
  duration?: number;
  suffix?: string;
}) {
  const [display, setDisplay] = useState(value);
  const previous = useRef(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || value === 0) {
      setDisplay(value);
      previous.current = value;
      return;
    }

    const from = previous.current;
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(from + (value - from) * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        previous.current = value;
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, duration]);

  return (
    <span>
      {display.toLocaleString()}
      {suffix ? <small>{suffix}</small> : null}
    </span>
  );
}
