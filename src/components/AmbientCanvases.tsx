import { useEffect, useRef } from 'react';

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function HexCircuitBackdrop({
  opacity = 0.24,
  scoped = false,
}: {
  opacity?: number;
  scoped?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;
    if (prefersReducedMotion()) return;

    const LOOP_MS = 6500;
    const FRAME_INTERVAL_MS = 33; // ~30fps smooth ambient trails with minimal CPU
    let rafId = 0;
    let lastDrawTs = 0;

    const resize = () => {
      if (scoped) {
        const rect = canvas.getBoundingClientRect();
        const w = Math.max(1, Math.round(rect.width || 1024));
        const h = Math.max(1, Math.round(rect.height || 768));
        const scale = w > 1280 ? 1280 / w : 1;
        canvas.width = Math.max(1, Math.round(w * scale));
        canvas.height = Math.max(1, Math.round(h * scale));
      } else {
        const w = window.innerWidth || 1280;
        const h = window.innerHeight || 900;
        const scale = w > 1280 ? 1280 / w : 1;
        canvas.width = Math.max(1, Math.round(w * scale));
        canvas.height = Math.max(1, Math.round(h * scale));
      }
    };
    resize();
    window.addEventListener('resize', resize);
    const observer =
      scoped && typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => resize())
        : null;
    observer?.observe(canvas);

    const mapPt = (nx: number, ny: number, W: number, H: number) => {
      const size = Math.max(W, H);
      const ox = (W - size) * 0.5;
      const oy = (H - size) * 0.5;
      return { x: ox + nx * size, y: oy + ny * size };
    };

    const innerHex: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 3;
      innerHex.push({ x: 0.5 + 0.155 * Math.cos(a), y: 0.5 + 0.155 * Math.sin(a) });
    }

    const ringNodes: Array<{ x: number; y: number }> = [];
    const outerNodes: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < 8; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 4;
      const rMid = i % 2 === 0 ? 0.205 : 0.295;
      const rOut = i % 2 === 0 ? 0.345 : 0.435;
      ringNodes.push({ x: 0.5 + rMid * Math.cos(a), y: 0.5 + rMid * Math.sin(a) });
      outerNodes.push({ x: 0.5 + rOut * Math.cos(a), y: 0.5 + rOut * Math.sin(a) });
    }

    const circuitPaths = [
      [...innerHex, innerHex[0]],
      [...ringNodes, ringNodes[0]],
      [...outerNodes, outerNodes[0]],
      [innerHex[0], ringNodes[0], outerNodes[0]],
      [innerHex[3], ringNodes[4], outerNodes[4]],
      [{ x: 0.5 + 0.155, y: 0.5 }, ringNodes[2], outerNodes[2]],
      [{ x: 0.5 - 0.155, y: 0.5 }, ringNodes[6], outerNodes[6]],
    ];

    const samplePath = (
      pts: Array<{ x: number; y: number }>,
      t: number,
      W: number,
      H: number
    ) => {
      const segs = pts.length - 1;
      const isClosed = pts[0] === pts[pts.length - 1];
      const clamped = isClosed ? ((t % 1) + 1) % 1 : Math.max(0, Math.min(1, t));
      const scaled = clamped * segs;
      const idx = Math.min(segs - 1, Math.floor(scaled));
      const local = scaled - idx;
      const p0 = mapPt(pts[idx].x, pts[idx].y, W, H);
      const p1 = mapPt(pts[idx + 1].x, pts[idx + 1].y, W, H);
      return {
        x: p0.x + (p1.x - p0.x) * local,
        y: p0.y + (p1.y - p0.y) * local,
      };
    };

    // Dual-stroke glow avoids expensive per-segment shadowBlur Gaussian passes
    const drawTrail = (
      pts: Array<{ x: number; y: number }>,
      headT: number,
      tailLen: number,
      alphaScale: number,
      width: number,
      W: number,
      H: number
    ) => {
      const steps = 10;
      for (let s = 0; s < steps; s++) {
        const f0 = s / steps;
        const f1 = (s + 1) / steps;
        const a = samplePath(pts, headT - (1 - f0) * tailLen, W, H);
        const b = samplePath(pts, headT - (1 - f1) * tailLen, W, H);
        const alpha = Math.pow(f1, 1.8) * alphaScale;
        ctx.strokeStyle = `rgba(50, 214, 255, ${alpha * 0.28})`;
        ctx.lineWidth = width * (1.8 + 1.4 * f1);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();

        ctx.strokeStyle = `rgba(110, 232, 255, ${alpha})`;
        ctx.lineWidth = width * (0.4 + 0.6 * f1);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    };

    const render = (ts: number) => {
      if (document.hidden) {
        rafId = requestAnimationFrame(render);
        return;
      }
      if (ts - lastDrawTs < FRAME_INTERVAL_MS) {
        rafId = requestAnimationFrame(render);
        return;
      }
      lastDrawTs = ts;

      const W = canvas.width;
      const H = canvas.height;
      const norm = (ts % LOOP_MS) / LOOP_MS;
      ctx.clearRect(0, 0, W, H);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.globalCompositeOperation = 'screen';

      drawTrail(circuitPaths[0], norm, 0.22, 0.45, 2.2, W, H);
      drawTrail(circuitPaths[1], 1 - norm, 0.18, 0.36, 2.0, W, H);
      drawTrail(circuitPaths[2], norm, 0.16, 0.32, 1.8, W, H);

      for (let i = 3; i < circuitPaths.length; i++) {
        const t = (norm + (i - 3) / 4) % 1;
        drawTrail(circuitPaths[i], t, 0.24, 0.38 * Math.sin(t * Math.PI), 1.8, W, H);
      }

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      observer?.disconnect();
    };
  }, [scoped]);

  const posClass = scoped ? 'absolute inset-0' : 'fixed inset-0';

  return (
    <>
      <img
        src="/assets/aistudio/screen_475936c0.png"
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        style={{ opacity }}
        className={`${posClass} w-full h-full object-cover pointer-events-none select-none z-0`}
      />
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`${posClass} w-full h-full pointer-events-none z-0`}
      />
    </>
  );
}

export function SidebarPantherCanvas({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const LOOP_MS = 6000;
    const FRAME_INTERVAL_MS = 33;
    const reduced = prefersReducedMotion();
    let rafId = 0;
    let lastDrawTs = 0;

    const syncSize = () => {
      const rect = canvas.getBoundingClientRect();
      const targetW = Math.max(1, Math.round(rect.width || 248));
      const targetH = Math.max(1, Math.round(rect.height || 720));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
    };

    syncSize();
    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => syncSize())
        : null;
    observer?.observe(canvas);

    const img = new Image();
    img.src = '/assets/aistudio/screen_729d4da9.png';

    const EYE = { cx: 0.618, cy: 0.342, rx: 0.056, ry: 0.025, tilt: -0.22 };

    const FACE_BLUE_PATHS = [
      [{ x: 0.40, y: 0.20 }, { x: 0.52, y: 0.23 }, { x: 0.64, y: 0.27 }, { x: 0.74, y: 0.32 }],
      [{ x: 0.36, y: 0.27 }, { x: 0.48, y: 0.29 }, { x: 0.58, y: 0.32 }, { x: 0.67, y: 0.35 }],
      [{ x: 0.26, y: 0.30 }, { x: 0.39, y: 0.37 }, { x: 0.50, y: 0.42 }, { x: 0.64, y: 0.46 }],
      [{ x: 0.32, y: 0.44 }, { x: 0.46, y: 0.48 }, { x: 0.62, y: 0.51 }, { x: 0.78, y: 0.53 }],
      [{ x: 0.44, y: 0.54 }, { x: 0.58, y: 0.56 }, { x: 0.72, y: 0.57 }, { x: 0.84, y: 0.56 }],
      [{ x: 0.42, y: 0.62 }, { x: 0.38, y: 0.72 }, { x: 0.36, y: 0.82 }, { x: 0.40, y: 0.90 }],
    ];

    const WHISKERS = [
      { ax: 0.76, ay: 0.535, tx: 0.44, ty: 0.505, amp: 4.5, offset: 0.0 },
      { ax: 0.78, ay: 0.555, tx: 0.40, ty: 0.545, amp: 5.5, offset: 0.7 },
      { ax: 0.77, ay: 0.575, tx: 0.43, ty: 0.588, amp: 5.0, offset: 1.4 },
      { ax: 0.80, ay: 0.592, tx: 0.49, ty: 0.625, amp: 4.2, offset: 2.1 },
    ];

    const FUR_STRANDS = [
      { x: 0.18, y: 0.12, dx: -0.06, dy: -0.03, color: 'rgba(130, 175, 255, 0.42)', amp: 5.5, offset: 0.2 },
      { x: 0.30, y: 0.10, dx: -0.07, dy: -0.03, color: 'rgba(50, 214, 255, 0.45)', amp: 6.0, offset: 0.9 },
      { x: 0.44, y: 0.09, dx: -0.06, dy: -0.025, color: 'rgba(80, 225, 255, 0.48)', amp: 5.5, offset: 1.5 },
      { x: 0.14, y: 0.24, dx: -0.07, dy: 0.015, color: 'rgba(165, 115, 255, 0.38)', amp: 6.5, offset: 2.1 },
      { x: 0.12, y: 0.35, dx: -0.08, dy: 0.025, color: 'rgba(150, 110, 255, 0.40)', amp: 7.0, offset: 2.7 },
      { x: 0.16, y: 0.47, dx: -0.07, dy: 0.03, color: 'rgba(90, 190, 255, 0.36)', amp: 6.5, offset: 3.3 },
      { x: 0.22, y: 0.60, dx: -0.08, dy: 0.04, color: 'rgba(140, 110, 255, 0.38)', amp: 7.5, offset: 3.9 },
      { x: 0.30, y: 0.72, dx: -0.07, dy: 0.05, color: 'rgba(50, 214, 255, 0.40)', amp: 7.0, offset: 4.5 },
      { x: 0.56, y: 0.76, dx: -0.05, dy: 0.055, color: 'rgba(155, 105, 255, 0.36)', amp: 6.0, offset: 5.1 },
      { x: 0.66, y: 0.68, dx: -0.045, dy: 0.045, color: 'rgba(80, 215, 255, 0.36)', amp: 5.5, offset: 5.7 },
    ];

    const render = (ts: number) => {
      if (!reduced && (document.hidden || ts - lastDrawTs < FRAME_INTERVAL_MS)) {
        rafId = requestAnimationFrame(render);
        return;
      }
      lastDrawTs = ts;

      const W = canvas.width;
      const H = canvas.height;
      const norm = reduced ? 0 : (ts % LOOP_MS) / LOOP_MS;
      const phase = norm * Math.PI * 2;

      ctx.fillStyle = '#0B1220';
      ctx.fillRect(0, 0, W, H);

      if (img.complete && img.naturalWidth > 0) {
        const imgAspect = img.naturalWidth / img.naturalHeight;
        const boxAspect = W / H;
        let drawW = W;
        let drawH = H;
        let offsetX = 0;
        let offsetY = 0;

        if (boxAspect > imgAspect) {
          drawW = W;
          drawH = W / imgAspect;
          offsetY = (H - drawH) * 0.35;
        } else {
          drawH = H;
          drawW = H * imgAspect;
          offsetX = (W - drawW) * 0.5;
        }

        const mapPt = (nx: number, ny: number) => ({
          x: offsetX + nx * drawW,
          y: offsetY + ny * drawH,
        });

        const samplePath = (pts: Array<{ x: number; y: number }>, t: number) => {
          const segs = pts.length - 1;
          const scaled = Math.max(0, Math.min(1, t)) * segs;
          const idx = Math.min(segs - 1, Math.floor(scaled));
          const local = scaled - idx;
          return mapPt(
            pts[idx].x + (pts[idx + 1].x - pts[idx].x) * local,
            pts[idx].y + (pts[idx + 1].y - pts[idx].y) * local
          );
        };

        const breathScale = reduced ? 1 : 1.0 + 0.005 * Math.sin(phase);
        const breathY = reduced ? 0 : Math.sin(phase) * 1.5;

        ctx.save();
        ctx.translate(W * 0.5, H * 0.5 + breathY);
        ctx.scale(breathScale, breathScale);
        ctx.translate(-W * 0.5, -H * 0.5);
        ctx.drawImage(img, offsetX, offsetY, drawW, drawH);

        if (!reduced) {
          // 1. Moving animal hair / fur ripple strips on neck & mane
          const furWave = Math.sin(phase * 2) * (drawW * 0.006);
          const furSliceY = Math.floor(0.64 * img.naturalHeight);
          const furSliceH = Math.floor(0.32 * img.naturalHeight);
          ctx.save();
          ctx.globalAlpha = 0.28;
          ctx.drawImage(
            img,
            0,
            furSliceY,
            img.naturalWidth,
            furSliceH,
            offsetX + furWave,
            offsetY + 0.64 * drawH,
            drawW,
            0.32 * drawH
          );
          ctx.restore();

          // 2. Wind-swept fur wisps & whiskers moving continuously (no expensive shadowBlur)
          ctx.save();
          ctx.globalCompositeOperation = 'screen';
          ctx.lineCap = 'round';

          FUR_STRANDS.forEach((f) => {
            const sway = Math.sin(phase * 2.4 + f.offset) * f.amp;
            const start = mapPt(f.x, f.y);
            const end = mapPt(f.x + f.dx, f.y + f.dy);
            const mx = (start.x + end.x) * 0.5;
            const my = (start.y + end.y) * 0.5 + sway * 0.55;
            const ex = end.x;
            const ey = end.y + sway;

            ctx.strokeStyle = 'rgba(50, 214, 255, 0.14)';
            ctx.lineWidth = 4.8;
            ctx.beginPath();
            ctx.moveTo(start.x, start.y);
            ctx.quadraticCurveTo(mx, my, ex, ey);
            ctx.stroke();

            ctx.strokeStyle = f.color;
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(start.x, start.y);
            ctx.quadraticCurveTo(mx, my, ex, ey);
            ctx.stroke();
          });

          WHISKERS.forEach((w) => {
            const sway = Math.sin(phase * 2.2 + w.offset) * w.amp;
            const a = mapPt(w.ax, w.ay);
            const t = mapPt(w.tx, w.ty);
            ctx.strokeStyle = 'rgba(130, 232, 255, 0.36)';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.quadraticCurveTo(
              (a.x + t.x) * 0.5,
              (a.y + t.y) * 0.5 - 5 + sway * 0.5,
              t.x,
              t.y + sway
            );
            ctx.stroke();
          });

          // 3. Moving blue light trails across the panther's face
          FACE_BLUE_PATHS.forEach((pts, idx) => {
            const tHead = (norm * 1.4 + idx * 0.17) % 1;
            const tailLen = 0.34;
            const env = Math.sin(Math.max(0, Math.min(1, tHead)) * Math.PI);
            for (let s = 0; s < 10; s++) {
              const f0 = s / 10;
              const f1 = (s + 1) / 10;
              const t0 = tHead - (1 - f0) * tailLen;
              const t1 = tHead - (1 - f1) * tailLen;
              if (t1 < 0 || t0 > 1) continue;
              const p0 = samplePath(pts, t0);
              const p1 = samplePath(pts, t1);
              const alpha = Math.pow(f1, 1.6) * 0.72 * env;

              ctx.strokeStyle = `rgba(50, 214, 255, ${alpha * 0.28})`;
              ctx.lineWidth = 6.0 * f1;
              ctx.beginPath();
              ctx.moveTo(p0.x, p0.y);
              ctx.lineTo(p1.x, p1.y);
              ctx.stroke();

              ctx.strokeStyle = `rgba(110, 235, 255, ${alpha})`;
              ctx.lineWidth = 2.2 * f1;
              ctx.beginPath();
              ctx.moveTo(p0.x, p0.y);
              ctx.lineTo(p1.x, p1.y);
              ctx.stroke();
            }
          });

          // 4. Sweeping facing blue light wave across the front profile
          const sweepY = 0.20 + ((norm * 1.1) % 1) * 0.44;
          const sweepCenter = mapPt(0.68, sweepY);
          const sweepRadius = drawW * 0.42;
          const faceGlow = ctx.createRadialGradient(
            sweepCenter.x,
            sweepCenter.y,
            4,
            sweepCenter.x,
            sweepCenter.y,
            sweepRadius
          );
          faceGlow.addColorStop(0, 'rgba(90, 232, 255, 0.28)');
          faceGlow.addColorStop(0.5, 'rgba(50, 214, 255, 0.12)');
          faceGlow.addColorStop(1, 'rgba(50, 214, 255, 0)');
          ctx.fillStyle = faceGlow;
          ctx.beginPath();
          ctx.arc(sweepCenter.x, sweepCenter.y, sweepRadius, 0, Math.PI * 2);
          ctx.fill();

          // 5. Steady non-blinking cyan eye aura
          const eyeCenter = mapPt(EYE.cx, EYE.cy);
          const eyeGlowRadius = EYE.rx * drawW * 1.85;
          const eyeGlowAlpha = 0.34 + 0.1 * Math.sin(phase * 2);
          const eyeGrad = ctx.createRadialGradient(
            eyeCenter.x,
            eyeCenter.y,
            2,
            eyeCenter.x,
            eyeCenter.y,
            eyeGlowRadius
          );
          eyeGrad.addColorStop(0, `rgba(200, 252, 255, ${eyeGlowAlpha})`);
          eyeGrad.addColorStop(0.45, `rgba(50, 214, 255, ${eyeGlowAlpha * 0.65})`);
          eyeGrad.addColorStop(1, 'rgba(50, 214, 255, 0)');
          ctx.fillStyle = eyeGrad;
          ctx.beginPath();
          ctx.ellipse(
            eyeCenter.x,
            eyeCenter.y,
            eyeGlowRadius,
            EYE.ry * drawH * 2.1,
            EYE.tilt,
            0,
            Math.PI * 2
          );
          ctx.fill();

          ctx.restore();
        }

        ctx.restore();
      }

      if (!reduced) {
        rafId = requestAnimationFrame(render);
      }
    };

    img.onload = () => {
      if (reduced) render(0);
    };
    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      observer?.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={className}
    />
  );
}

export function PantherAvatarCanvas({
  size = 160,
  className = '',
  label = 'Neon cyber guardian avatar',
}: {
  size?: number;
  className?: string;
  label?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    const S = W / 640;
    const LOOP_MS = 6000;
    const FRAME_INTERVAL_MS = 40;
    const reduced = prefersReducedMotion();
    let rafId = 0;
    let lastDrawTs = 0;

    const img = new Image();
    img.src = '/assets/aistudio/screen_6a93f9a2.png';

    const render = (ts: number) => {
      if (!reduced && (document.hidden || ts - lastDrawTs < FRAME_INTERVAL_MS)) {
        rafId = requestAnimationFrame(render);
        return;
      }
      lastDrawTs = ts;

      const norm = reduced ? 0 : (ts % LOOP_MS) / LOOP_MS;
      const phase = norm * Math.PI * 2;
      ctx.fillStyle = '#030b14';
      ctx.fillRect(0, 0, W, H);

      if (img.complete && img.naturalWidth > 0) {
        const breathScale = reduced ? 1.04 : 1.04 + 0.01 * Math.sin(phase);
        const headX = reduced ? 0 : Math.sin(phase) * (1.4 * S);
        const headY = reduced ? 0 : Math.cos(phase) * (2.0 * S) - 1.0 * S;

        ctx.save();
        ctx.translate(W / 2 + headX, H / 2 + headY);
        ctx.scale(breathScale, breathScale);
        ctx.translate(-W / 2, -H / 2);
        ctx.drawImage(img, 0, 0, W, H);
        ctx.restore();
      }

      if (!reduced) {
        rafId = requestAnimationFrame(render);
      }
    };

    img.onload = () => {
      if (reduced) render(0);
    };
    rafId = requestAnimationFrame(render);

    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      aria-label={label}
      className={className}
    />
  );
}
