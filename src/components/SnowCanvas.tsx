import { useEffect, useRef } from 'react';

interface Flake {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  alpha: number;
  gold: boolean;
  twinklePhase: number;
}

export function SnowCanvas({ intensity = 52 }: { intensity?: number }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motionQuery.matches) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const flakes: Flake[] = Array.from({ length: intensity }, (_, idx) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.0 + Math.random() * 2.3,
      vy: 0.3 + Math.random() * 0.72,
      vx: (Math.random() - 0.5) * 0.38,
      alpha: 0.3 + Math.random() * 0.6,
      gold: idx % 3 === 0, // 1/3 warm golden stardust, 2/3 crisp winter snow
      twinklePhase: Math.random() * Math.PI * 2,
    }));

    let rafId = 0;
    let tickCount = 0;

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    const tick = () => {
      if (!document.hidden) {
        tickCount += 0.03;
        ctx.clearRect(0, 0, width, height);
        for (const f of flakes) {
          f.y += f.vy;
          f.x += f.vx + Math.sin(f.y * 0.012) * 0.25;
          if (f.y > height + 8) {
            f.y = -8;
            f.x = Math.random() * width;
          }
          if (f.x > width + 8) f.x = -8;
          if (f.x < -8) f.x = width + 8;

          const twinkle = f.gold ? 0.65 + 0.35 * Math.sin(tickCount + f.twinklePhase) : 1;
          const a = f.alpha * twinkle;

          if (f.gold) {
            ctx.fillStyle = `rgba(245, 208, 97, ${a.toFixed(3)})`;
            ctx.shadowColor = 'rgba(245, 208, 97, 0.65)';
            ctx.shadowBlur = 6;
          } else {
            ctx.fillStyle = `rgba(248, 245, 238, ${a.toFixed(3)})`;
            ctx.shadowBlur = 0;
          }

          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.shadowBlur = 0;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    window.addEventListener('resize', handleResize);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.cancelAnimationFrame(rafId);
    };
  }, [intensity]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0"
    />
  );
}
