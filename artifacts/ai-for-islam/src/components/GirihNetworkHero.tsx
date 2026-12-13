import { useEffect, useRef } from 'react';

interface NodePoint {
  angle: number;
  radius: number;
  speed: number;
  kind: 'need' | 'expert';
  phase: number;
  size: number;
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

    // Calm, restrained node constellation (6 inner + 8 outer)
    const nodes: NodePoint[] = [
      ...Array.from({ length: 6 }, (_, i) => ({
        angle: (i * Math.PI) / 3,
        radius: 0.25,
        speed: 0.000045,
        kind: 'need' as const,
        phase: i * 1.05,
        size: 2.5,
      })),
      ...Array.from({ length: 8 }, (_, i) => ({
        angle: (i * Math.PI) / 4 + 0.18,
        radius: 0.41,
        speed: -0.000032,
        kind: 'expert' as const,
        phase: i * 0.78,
        size: 2.2,
      })),
    ];

    const edges: Array<[number, number]> = [
      [0, 6], [0, 7], [1, 7], [1, 8], [2, 9], [2, 10],
      [3, 10], [3, 11], [4, 12], [4, 13], [5, 13], [5, 6],
      [0, 2], [2, 4], [4, 0],
      [1, 3], [3, 5], [5, 1],
    ];

    const drawOctagram = (cx: number, cy: number, r: number, rot: number, alpha: number) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      ctx.strokeStyle = `rgba(127, 239, 242, ${alpha})`;
      ctx.lineWidth = 0.75;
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

      // Single soft radial atmosphere
      const bgGrad = ctx.createRadialGradient(cx, cy, scale * 0.05, cx, cy, scale * 0.48);
      bgGrad.addColorStop(0, 'rgba(0, 217, 245, 0.08)');
      bgGrad.addColorStop(0.55, 'rgba(30, 155, 255, 0.05)');
      bgGrad.addColorStop(1, 'rgba(5, 10, 31, 0)');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Slowly rotating subtle Islamic geometric lines
      const slowRot = prefersReduced ? 0.12 : time * 0.000014;
      drawOctagram(cx, cy, scale * 0.3, slowRot, 0.1);
      drawOctagram(cx, cy, scale * 0.2, -slowRot * 1.1 + Math.PI / 8, 0.14);

      // Two quiet concentric rings
      [0.25, 0.41].forEach((r, idx) => {
        ctx.beginPath();
        ctx.arc(cx, cy, scale * r, 0, Math.PI * 2);
        ctx.strokeStyle = idx === 0 ? 'rgba(0, 217, 245, 0.14)' : 'rgba(159, 176, 208, 0.12)';
        ctx.lineWidth = 0.75;
        ctx.stroke();
      });

      const coords = nodes.map((n) => {
        const a = n.angle + (prefersReduced ? 0 : time * n.speed);
        const r = scale * n.radius;
        return {
          x: cx + Math.cos(a) * r,
          y: cy + Math.sin(a) * r,
          kind: n.kind,
          size: n.size,
        };
      });

      edges.forEach(([aIdx, bIdx]) => {
        const a = coords[aIdx];
        const b = coords[bIdx];
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = 'rgba(159, 176, 208, 0.14)';
        ctx.lineWidth = 0.75;
        ctx.stroke();
      });

      coords.forEach((pt) => {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fillStyle = pt.kind === 'need' ? 'rgba(127, 239, 242, 0.72)' : 'rgba(30, 155, 255, 0.68)';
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
    <div
      className="hero-art"
      aria-label="Subtle geometric network illustrating Muslim professionals, scholars, and youth collaborating"
    >
      <canvas ref={canvasRef} className="girih-canvas" aria-hidden="true" />
      <div className="art-center">
        <img className="hero-logo-aperture" src="/brand/ai-for-islam-icon.png" alt="AI for Islam emblem" />
        <span>Knowledge · Service · AI</span>
      </div>
    </div>
  );
}
