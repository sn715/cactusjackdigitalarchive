import { useEffect, useRef } from 'react';
import { graphApi } from '../lib/graphApi';
import { primaryColor } from '../lib/theme';
import { actions } from '../lib/store';

const W = 168;
const H = 112;

export function Minimap() {
  const ref = useRef<HTMLCanvasElement>(null);
  const bounds = useRef({ x0: 0, y0: 0, s: 1 });

  useEffect(() => {
    const cv = ref.current!;
    const dpr = window.devicePixelRatio || 1;
    cv.width = W * dpr;
    cv.height = H * dpr;
    const ctx = cv.getContext('2d')!;
    const id = setInterval(() => {
      const fg = graphApi.fg;
      const nodes = graphApi.nodes().filter((n) => n.x != null);
      if (!fg || !nodes.length) return;
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const n of nodes) {
        x0 = Math.min(x0, n.x!); y0 = Math.min(y0, n.y!);
        x1 = Math.max(x1, n.x!); y1 = Math.max(y1, n.y!);
      }
      const pad = 40;
      x0 -= pad; y0 -= pad; x1 += pad; y1 += pad;
      const s = Math.min(W / (x1 - x0), H / (y1 - y0));
      const ox = (W - (x1 - x0) * s) / 2;
      const oy = (H - (y1 - y0) * s) / 2;
      bounds.current = { x0: x0 - ox / s, y0: y0 - oy / s, s };
      const b = bounds.current;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      for (const n of nodes) {
        ctx.fillStyle = primaryColor(n.node.categories);
        ctx.globalAlpha = n.node.visibility === 'public' ? 0.9 : 0.5;
        ctx.beginPath();
        ctx.arc((n.x! - b.x0) * s, (n.y! - b.y0) * s, Math.max(1.4, Math.min(4, n.r * s)), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      // viewport rectangle
      const c = fg.centerAt();
      const k = fg.zoom();
      const vw = graphApi.size.w / k;
      const vh = graphApi.size.h / k;
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 1;
      ctx.fillStyle = 'rgba(0,0,0,0.04)';
      const rx = (c.x - vw / 2 - b.x0) * s;
      const ry = (c.y - vh / 2 - b.y0) * s;
      ctx.fillRect(rx, ry, vw * s, vh * s);
      ctx.strokeRect(rx, ry, vw * s, vh * s);
    }, 120);
    return () => clearInterval(id);
  }, []);

  const jump = (e: React.MouseEvent) => {
    const r = ref.current!.getBoundingClientRect();
    const b = bounds.current;
    graphApi.fg?.centerAt(b.x0 + (e.clientX - r.left) / b.s, b.y0 + (e.clientY - r.top) / b.s, 600);
  };

  return (
    <canvas
      ref={ref}
      className="minimap glass"
      style={{ width: W, height: H }}
      onClick={jump}
      role="img"
      aria-label="Minimap of the whole graph. Click to jump there."
    />
  );
}

export function ZoomControls() {
  const zoomBy = (f: number) => {
    const fg = graphApi.fg;
    if (fg) fg.zoom(fg.zoom() * f, 300);
  };
  return (
    <div className="zoom-controls glass">
      <button onClick={() => zoomBy(1.5)} aria-label="Zoom in">+</button>
      <button onClick={() => zoomBy(1 / 1.5)} aria-label="Zoom out">−</button>
      <button onClick={() => actions.fit()} aria-label="Fit graph to screen" title="Fit to screen">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M1 5V1h4M11 1h4v4M15 11v4h-4M5 15H1v-4" />
        </svg>
      </button>
    </div>
  );
}
