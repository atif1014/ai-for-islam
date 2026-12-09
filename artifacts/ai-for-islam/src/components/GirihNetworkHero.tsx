import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { HeartHandshake, Sparkles, WandSparkles } from 'lucide-react';
import { editorialEase } from './MotionPrimitives';

interface NodePoint {
  angle: number;
  radius: number;
  speed: number;
  kind: 'need' | 'expert';
  phase: number;
  size: number;
}

interface PulsePacket {
  from: number;
  to: number;
  t: number;
  speed: number;
}

export function GirihNetworkHero() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const nodes: NodePoint[] = [
      // Inner octagram ring (needs — luminous gold)
      ...Array.from({ length: 8 }, (_, i) => ({
        angle: (i * Math.PI) / 4,
        radius: 0.27,
        speed: 0.00018,
        kind: 'need' as const,
        phase: i * 0.85,
        size: 3.1,
      })),
      // Outer girih ring (experts — emerald-cyan)
      ...Array.from({ length: 12 }, (_, i) => ({
        angle: (i * Math.PI) / 6 + 0.2,
        radius: 0.42,
        speed: -0.00012,
        kind: 'expert' as const,
        phase: i * 0.6,
        size: 2.7,
      })),
    ];

    const edges: Array<[number, number]> = [
      [0, 8], [0, 9], [1, 9], [1, 10], [2, 11], [2, 12],
      [3, 12], [3, 13], [4, 14], [4, 15], [5, 15], [5, 16],
      [6, 17], [6, 18], [7, 18], [7, 19], [7, 8],
      [0, 2], [2, 4], [4, 6], [6, 0],
      [1, 3], [3, 5], [5, 7], [7, 1],
    ];

    const packets: PulsePacket[] = [
      { from: 0, to: 8, t: 0.1, speed: 0.0045 },
      { from: 2, to: 11, t: 0.45, speed: 0.0038 },
      { from: 4, to: 14, t: 0.72, speed: 0.0042 },
      { from: 6, to: 17, t: 0.25, speed: 0.0036 },
      { from: 1, to: 10, t: 0.6, speed: 0.004 },
      { from: 5, to: 16, t: 0.85, speed: 0.0039 },
    ];

    const drawOctagram = (cx: number, cy: number, r: number, rot: number, alpha: number) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      ctx.strokeStyle = `rgba(0, 217, 245, ${alpha})`;
      ctx.lineWidth = 0.9;
      for (let sq = 0; sq < 2; sq++) {
        ctx.save();
        ctx.rotate((sq * Math.PI) / 4);
        ctx.strokeRect(-r, -r, r * 2, r * 2);
        ctx.restore();
      }
      ctx.restore();
    };

    const drawFrame = (time: number) => {
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;
      const cx = w / 2;
      const cy = h / 2;
      const scale = Math.min(w, h);

      ctx.clearRect(0, 0, w, h);

      // Luminous cyan + indigo radial atmosphere
      const bgGrad = ctx.createRadialGradient(cx, cy, scale * 0.04, cx, cy, scale * 0.5);
      bgGrad.addColorStop(0, 'rgba(0, 217, 245, 0.16)');
      bgGrad.addColorStop(0.42, 'rgba(30, 155, 255, 0.16)');
      bgGrad.addColorStop(0.75, 'rgba(53, 87, 255, 0.09)');
      bgGrad.addColorStop(1, 'rgba(5, 10, 31, 0)');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Rotating Islamic 8-point girih stars
      const slowRot = prefersReduced ? 0.12 : time * 0.000045;
      drawOctagram(cx, cy, scale * 0.31, slowRot, 0.22);
      drawOctagram(cx, cy, scale * 0.21, -slowRot * 1.35 + Math.PI / 8, 0.3);
      drawOctagram(cx, cy, scale * 0.41, slowRot * 0.5, 0.12);

      // Concentric astrolabe rings
      [0.16, 0.27, 0.42].forEach((r, idx) => {
        ctx.beginPath();
        ctx.arc(cx, cy, scale * r, 0, Math.PI * 2);
        ctx.strokeStyle =
          idx === 1
            ? 'rgba(0, 217, 245, 0.28)'
            : idx === 0
              ? 'rgba(127, 239, 242, 0.25)'
              : 'rgba(53, 87, 255, 0.22)';
        ctx.lineWidth = idx === 1 ? 1 : 0.75;
        ctx.stroke();
      });

      // Compute node coordinates
      const coords = nodes.map((n) => {
        const a = n.angle + (prefersReduced ? 0 : time * n.speed);
        const wobble = prefersReduced ? 0 : Math.sin(time * 0.0012 + n.phase) * 0.008;
        const r = scale * (n.radius + wobble);
        return {
          x: cx + Math.cos(a) * r,
          y: cy + Math.sin(a) * r,
          kind: n.kind,
          size: n.size,
          phase: n.phase,
        };
      });

      // Draw connecting AI filaments
      edges.forEach(([aIdx, bIdx]) => {
        const a = coords[aIdx];
        const b = coords[bIdx];
        const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
        grad.addColorStop(0, a.kind === 'need' ? 'rgba(127, 239, 242, 0.28)' : 'rgba(30, 155, 255, 0.24)');
        grad.addColorStop(1, b.kind === 'need' ? 'rgba(127, 239, 242, 0.28)' : 'rgba(53, 87, 255, 0.24)');
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 0.85;
        ctx.stroke();
      });

      // Draw traveling match light pulses
      if (!prefersReduced) {
        packets.forEach((p) => {
          p.t = (p.t + p.speed) % 1;
          const a = coords[p.from];
          const b = coords[p.to];
          const px = a.x + (b.x - a.x) * p.t;
          const py = a.y + (b.y - a.y) * p.t;

          const glow = ctx.createRadialGradient(px, py, 0.5, px, py, 9);
          glow.addColorStop(0, 'rgba(220, 252, 255, 0.96)');
          glow.addColorStop(0.45, 'rgba(0, 217, 245, 0.5)');
          glow.addColorStop(1, 'rgba(0, 217, 245, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(px, py, 9, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      // Draw nodes
      coords.forEach((pt) => {
        const pulse = prefersReduced ? 1 : 0.85 + 0.35 * Math.sin(time * 0.0024 + pt.phase);
        const glowR = pt.size * 4.2 * pulse;
        const glow = ctx.createRadialGradient(pt.x, pt.y, 0.5, pt.x, pt.y, glowR);
        if (pt.kind === 'need') {
          glow.addColorStop(0, 'rgba(127, 239, 242, 0.96)');
          glow.addColorStop(0.45, 'rgba(0, 217, 245, 0.35)');
          glow.addColorStop(1, 'rgba(0, 217, 245, 0)');
        } else {
          glow.addColorStop(0, 'rgba(147, 197, 253, 0.95)');
          glow.addColorStop(0.45, 'rgba(53, 87, 255, 0.32)');
          glow.addColorStop(1, 'rgba(53, 87, 255, 0)');
        }
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, glowR, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fillStyle = pt.kind === 'need' ? '#7feff2' : '#58a6ff';
        ctx.fill();
      });
    };

    let rafId = 0;
    const loop = (t: number) => {
      drawFrame(t);
      if (!prefersReduced) {
        rafId = requestAnimationFrame(loop);
      }
    };

    rafId = requestAnimationFrame(loop);
    window.addEventListener('resize', resize);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <motion.div
      className="hero-art"
      aria-label="Animated Islamic geometric network linking community needs with Muslim experts"
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.85, ease: editorialEase }}
    >
      <div className="hero-art-pattern islamic-pattern" aria-hidden="true" />
      <canvas ref={canvasRef} className="girih-canvas" aria-hidden="true" />

      <div className="art-center">
        <div className="aperture-halo" aria-hidden="true" />
        <img className="hero-logo-aperture" src="/brand/ai-for-islam-icon.png" alt="" />
        <span>
          KNOWLEDGE
          <br />
          IN SERVICE
        </span>
      </div>

      <motion.div
        className="floating-note note-one"
        initial={{ opacity: 0, x: -14 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.7, delay: 0.35, ease: editorialEase }}
      >
        <span className="note-icon">
          <WandSparkles size={16} />
        </span>
        <div>
          <b>AI Match Engine</b>
          <small>96% · Masjid Al-Noor → UX</small>
        </div>
      </motion.div>

      <motion.div
        className="floating-note note-two"
        initial={{ opacity: 0, x: 14 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.7, delay: 0.5, ease: editorialEase }}
      >
        <span className="note-icon note-cyan">
          <HeartHandshake size={16} />
        </span>
        <div>
          <b>Verified Experts</b>
          <small>Skills pledged as sadaqah</small>
        </div>
      </motion.div>

      <div className="art-caption">
        <span className="live-pill">
          <Sparkles size={11} /> Girih AI Graph
        </span>
        <b>Needs linked to builders</b>
        <span>Ramadan · 2026</span>
      </div>
    </motion.div>
  );
}
