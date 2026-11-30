import { useEffect, useMemo, useRef, useState } from 'react';
import ForceGraph2D, { type ForceGraphMethods, type LinkObject, type NodeObject } from 'react-force-graph-2d';
import { forceCollide, forceRadial } from 'd3-force';
import type { ArtEdge } from '../types';
import { REL_STYLES, primaryColor } from '../lib/theme';
import { nodeThumb } from '../lib/placeholder';
import { graphApi, type GNB } from '../lib/graphApi';
import { actions, filtersActive, getState, nodeMatches, useGraph, useStore } from '../lib/store';

type GLB = { edge: ArtEdge };
type GN = NodeObject<GNB>;
type GL = LinkObject<GNB, GLB>;
type FG = ForceGraphMethods<GNB, GLB>;

// Zoom thresholds for level of detail (globalScale).
const DOT_BELOW = 0.6;
const TITLE_ABOVE = 1.8;
const BG = '#ffffff';
/** The node the map opens on, and the center of the round layout. */
const HOME_ID = 'cactus-jack';
/** Distance between rings in the round layout (world units). */
const RING = 110;
const EMPTY = { nodes: [], links: [] };
const FONT = "'Helvetica Neue', Helvetica, Arial, sans-serif";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

// ---------------------------------------------------------------- image cache (lazy, viewport-driven)

const images = new Map<string, HTMLImageElement | null>();
function getImage(src: string): HTMLImageElement | null {
  const cached = images.get(src);
  if (cached !== undefined) return cached && cached.complete && cached.naturalWidth ? cached : null;
  const img = new Image();
  img.decoding = 'async';
  img.src = src;
  images.set(src, img);
  return null;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

const halfSize = (n: GN, k: number) => (k < DOT_BELOW ? n.r : k < TITLE_ABOVE ? n.r * 1.35 : n.r * 1.7);

export default function GraphCanvas({ onNodeContext }: { onNodeContext: (id: string, x: number, y: number) => void }) {
  const fgRef = useRef<FG>();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: window.innerWidth, h: window.innerHeight });
  const { nodes, edges, degree, adj } = useGraph();
  const selectedId = useStore((s) => s.selectedId);
  const filters = useStore((s) => s.filters);
  const path = useStore((s) => s.path);
  const journeyState = useStore((s) => s.journey);
  const journeys = useStore((s) => s.db.journeys);
  const myNodes = useStore((s) => s.myNodes);
  const user = useStore((s) => s.user);
  const fly = useStore((s) => s.fly);
  const [hover, setHover] = useState<{ node?: string; link?: GL } | null>(null);

  // Keep simulation node objects stable across data changes so positions persist.
  const simNodes = useRef(new Map<string, GN>());
  // The graph gets its data only once the custom forces are set, so the first layout already uses them.
  const [forcesReady, setForcesReady] = useState(false);
  const data = useMemo(() => {
    // Steps from the home node (breadth-first). Unconnected nodes go one ring past the furthest.
    const hops = new Map<string, number>([[HOME_ID, 0]]);
    for (let queue = [HOME_ID]; queue.length; ) {
      const id = queue.shift()!;
      for (const nb of adj.get(id) ?? []) if (!hops.has(nb)) (hops.set(nb, hops.get(id)! + 1), queue.push(nb));
    }
    const outer = Math.max(0, ...hops.values()) + 1;
    const keep = new Map<string, GN>();
    for (const n of nodes) {
      const deg = degree.get(n.id) ?? 0;
      const prev = simNodes.current.get(n.id);
      const g: GN = prev ?? ({ id: n.id } as GN);
      g.node = n;
      g.deg = deg;
      g.r = 5 + Math.sqrt(deg) * 2.6;
      g.hop = hops.get(n.id) ?? outer;
      if (!prev) {
        // New nodes spawn next to a neighbor instead of at the origin.
        const nb = [...(adj.get(n.id) ?? [])].map((id) => simNodes.current.get(id)).find((x) => x?.x != null);
        if (nb) Object.assign(g, { x: nb.x! + (Math.random() - 0.5) * 40, y: nb.y! + (Math.random() - 0.5) * 40 });
      }
      keep.set(n.id, g);
    }
    simNodes.current = keep;
    return {
      nodes: [...keep.values()],
      links: edges.map((e) => ({ source: e.source, target: e.target, edge: e }) as GL),
    };
  }, [nodes, edges, degree, adj]);

  const hubs = useMemo(
    () => new Set([...data.nodes].sort((a, b) => b.deg - a.deg).slice(0, 7).map((n) => n.id)),
    [data],
  );

  // Everything the per-frame draw functions read, kept in a ref so they never go stale.
  const journey = journeyState ? journeys.find((j) => j.id === journeyState.id) : undefined;
  const vis = useRef({} as {
    hoverSet: Set<string> | null; hoverLinks: Set<ArtEdge> | null; pathSet: Set<string> | null; pathLinks: Set<string>;
    journeyIds: string[] | null; journeyCur: string | null; filtering: boolean; myNodes: boolean; userId: string | null;
    selectedId: string | null; scale: number;
  });
  const hoverNode = hover?.node;
  vis.current = {
    ...vis.current,
    hoverSet: hoverNode ? new Set([hoverNode, ...(adj.get(hoverNode) ?? [])]) : null,
    hoverLinks: hoverNode ? new Set(edges.filter((e) => e.source === hoverNode || e.target === hoverNode)) : null,
    pathSet: path ? new Set(path) : null,
    pathLinks: new Set(path ? path.slice(1).flatMap((id, i) => [`${path[i]}|${id}`, `${id}|${path[i]}`]) : []),
    journeyIds: journey ? journey.stops.map((s) => s.nodeId) : null,
    journeyCur: journey && journeyState ? journey.stops[journeyState.index]?.nodeId ?? null : null,
    filtering: filtersActive(filters),
    myNodes,
    userId: user?.id ?? null,
    selectedId,
  };

  const nodeAlpha = (n: GN) => {
    const v = vis.current;
    if (v.hoverSet) return v.hoverSet.has(n.id) ? 1 : 0.12;
    let a = 1;
    if (v.filtering && !nodeMatches(n.node, getState().filters)) a = 0.1;
    if (v.pathSet) a = v.pathSet.has(n.id) ? 1 : 0.1;
    if (v.journeyIds) a = v.journeyIds.includes(n.id) ? (n.id === v.journeyCur ? 1 : 0.8) : 0.07;
    if (v.myNodes) a = n.node.ownerId === v.userId ? 1 : Math.min(a, 0.22);
    return a;
  };
  const linkAlpha = (l: GL) => {
    const v = vis.current;
    const s = (l.source as GN).id ?? (l.source as unknown as string);
    const t = (l.target as GN).id ?? (l.target as unknown as string);
    if (v.hoverLinks) return v.hoverLinks.has(l.edge) ? 0.95 : 0.04;
    if (v.pathSet) return v.pathLinks.has(`${s}|${t}`) ? 1 : 0.04;
    if (v.journeyIds) return v.journeyIds.includes(s) && v.journeyIds.includes(t) ? 0.5 : 0.03;
    const ns = l.source as GN;
    const nt = l.target as GN;
    if (ns.node && nt.node) return Math.min(nodeAlpha(ns), nodeAlpha(nt)) * 0.7;
    return 0.7;
  };

  // ---- sizing & forces
  useEffect(() => {
    const el = wrapRef.current!;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    graphApi.size = size;
  }, [size]);

  useEffect(() => {
    const fg = fgRef.current;
    if (!fg) return;
    graphApi.fg = fg;
    graphApi.pos = (id) => {
      const n = simNodes.current.get(id);
      return n?.x != null ? { x: n.x, y: n.y! } : null;
    };
    graphApi.nodes = () => [...simNodes.current.values()];
    if (import.meta.env.DEV) (window as unknown as { graphApi: typeof graphApi }).graphApi = graphApi; // for debugging in the console
    // Round cloud around the home node: a radial pull puts each hop on its own ring, while charge and
    // collision spread nodes evenly around it. The default centering force is dropped; the home node is the center.
    fg.d3Force('charge')?.strength(-180).distanceMax(600);
    const link = fg.d3Force('link') as unknown as { distance(d: number): void; strength(s: number): void } | undefined;
    link?.distance(70);
    link?.strength(0.15);
    fg.d3Force('center', null);
    fg.d3Force('radial', forceRadial((n: GN) => n.hop * RING, 0, 0).strength((n: GN) => (n.hop === 0 ? 1 : 0.7)) as never);
    fg.d3Force('collide', forceCollide((n: GN) => n.r * 1.9) as never);
    setForcesReady(true);
  }, []);

  // ---- camera moves requested through the store
  // Nodes never move on load: the layout is computed before the first frame (warmupTicks, cooldownTicks 0). The camera
  // opens on the whole map and zooms into the home node; a deep link jumps straight to its node instead. After that the
  // simulation is live again, so dragging a node still pulls its neighbours. Double-clicking the background fits all.
  const firstFit = useRef(false);
  const userMoved = useRef(false);
  const instantFly = useRef(false);
  const [settled, setSettled] = useState(false);
  const featureHome = (ms: number) => {
    const fg = fgRef.current;
    if (!fg) return;
    const n = simNodes.current.get(HOME_ID);
    if (n?.x == null) return void fg.zoomToFit(ms, 70);
    // Make the tile roughly a third of the shorter screen side (tiles are 2 × 1.7 × r wide above TITLE_ABOVE).
    const k = Math.min(8, Math.max(TITLE_ABOVE, (0.33 * Math.min(window.innerWidth, window.innerHeight)) / (3.4 * n.r)));
    fg.centerAt(n.x, n.y!, ms);
    fg.zoom(k, ms);
  };
  useEffect(() => {
    const el = wrapRef.current!;
    const mark = () => (userMoved.current = true);
    el.addEventListener('pointerdown', mark);
    el.addEventListener('wheel', mark, { passive: true });
    return () => (el.removeEventListener('pointerdown', mark), el.removeEventListener('wheel', mark));
  }, []);
  useEffect(() => {
    if (!fly.nonce) return;
    const fg = fgRef.current;
    // Before the first layout is ready, onEngineStop does the (instant) initial aim instead.
    if (!fg || !firstFit.current) return;
    const ms = instantFly.current ? 0 : 900;
    instantFly.current = false;
    let tries = 0;
    const go = () => {
      if (fly.ids?.length) {
        const set = new Set(fly.ids);
        fg.zoomToFit(900, 90, (n) => set.has((n as GN).id));
        return;
      }
      if (!fly.id) {
        fg.zoomToFit(800, 70);
        return;
      }
      const n = simNodes.current.get(fly.id);
      if (n?.x == null) {
        if (tries++ < 20) setTimeout(go, 100);
        return;
      }
      const k = Math.max(fg.zoom(), 2.6);
      const mobile = window.innerWidth < 760;
      const panelW = mobile ? 0 : Math.min(window.innerWidth * 0.34, 520);
      const sheetH = mobile ? window.innerHeight * 0.5 : 0;
      fg.centerAt(n.x + panelW / 2 / k, n.y! + sheetH / 2 / k, ms);
      fg.zoom(k, ms);
    };
    go();
  }, [fly]);

  // ---- background interactions
  const lastBg = useRef(0);
  const onBackgroundClick = () => {
    const t = performance.now();
    if (t - lastBg.current < 320) actions.fit();
    lastBg.current = t;
    setHover(null);
  };

  // ---- drawing
  // Plain white ground, no grid. Only records the zoom level for the drawing code.
  const trackScale = (_ctx: CanvasRenderingContext2D, k: number) => {
    vis.current.scale = k;
  };

  const drawNode = (n: GN, ctx: CanvasRenderingContext2D, k: number) => {
    if (n.x == null || n.y == null) return;
    const v = vis.current;
    const a = nodeAlpha(n);
    const color = primaryColor(n.node.categories);
    const hs = halfSize(n, k);
    const priv = n.node.visibility !== 'public';
    const selected = n.id === v.selectedId || n.id === v.journeyCur;
    const t = ctx.getTransform();
    const sx = t.a * n.x + t.e;
    const sy = t.d * n.y + t.f;
    const margin = hs * t.a + 40;
    const onScreen = sx > -margin && sy > -margin && sx < ctx.canvas.width + margin && sy < ctx.canvas.height + margin;
    if (!onScreen) return;

    ctx.save();
    ctx.globalAlpha = a;

    if (k < DOT_BELOW) {
      // Zoomed out: category dots.
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      if (priv) {
        ctx.setLineDash([3 / k, 3 / k]);
        ctx.lineWidth = 1.5 / k;
        ctx.strokeStyle = '#000';
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r + 3 / k, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      if (selected) {
        ctx.lineWidth = 1.5 / k;
        ctx.strokeStyle = '#000';
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r + 5 / k, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (hubs.has(n.id) || v.hoverSet?.has(n.id) || selected) drawLabel(ctx, n, k, n.r + 4 / k);
      ctx.restore();
      return;
    }

    // Mid / close: square image thumbnails.
    const s = hs * 2;
    const x = n.x - hs;
    const y = n.y - hs;
    const rad = 0;
    roundRect(ctx, x, y, s, s, rad);
    ctx.fillStyle = '#ececec';
    ctx.fill();
    const img = getImage(nodeThumb(n.node));
    if (img) {
      ctx.save();
      roundRect(ctx, x, y, s, s, rad);
      ctx.clip();
      const iw = img.naturalWidth;
      const ih = img.naturalHeight;
      const side = Math.min(iw, ih);
      ctx.drawImage(img, (iw - side) / 2, (ih - side) / 2, side, side, x, y, s, s);
      ctx.restore();
    } else {
    }
    // hairline frame so light images (logos, white backgrounds) still read as tiles
    if (!priv) {
      roundRect(ctx, x, y, s, s, rad);
      ctx.lineWidth = 1 / k;
      ctx.strokeStyle = 'rgba(0,0,0,0.18)';
      ctx.stroke();
    }
    // outline only where it carries meaning: private / pending (dashed) and selected
    if (priv) {
      roundRect(ctx, x, y, s, s, rad);
      ctx.setLineDash([4 / k, 3 / k]);
      ctx.lineWidth = 1.5 / k;
      ctx.strokeStyle = n.node.visibility === 'pending' ? '#6b6b6b' : '#000';
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (selected) {
      roundRect(ctx, x - 3 / k, y - 3 / k, s + 6 / k, s + 6 / k, rad);
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 1.5 / k;
      ctx.stroke();
    }
    if (k >= TITLE_ABOVE || v.hoverSet?.has(n.id) || (selected && k >= DOT_BELOW)) {
      drawLabel(ctx, n, k, hs + 4 / k);
      if (n.node.visibility === 'pending' && k >= TITLE_ABOVE) {
        ctx.font = `400 ${8 / k}px ${FONT}`;
        ctx.fillStyle = '#6b6b6b';
        ctx.textAlign = 'center';
        ctx.fillText('PENDING', n.x, n.y - hs - 5 / k);
      }
    }
    ctx.restore();
  };

  const drawLabel = (ctx: CanvasRenderingContext2D, n: GN, k: number, offset: number) => {
    const fs = 11.5 / k;
    ctx.font = `400 ${fs}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const text = n.node.title.length > 34 ? n.node.title.slice(0, 32) + '…' : n.node.title;
    const w = ctx.measureText(text).width;
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(n.x! - w / 2 - 4 / k, n.y! + offset - 1 / k, w + 8 / k, fs + 5 / k);
    ctx.fillStyle = '#000';
    ctx.fillText(text, n.x!, n.y! + offset + 1.5 / k);
  };

  const paintPointer = (n: GN, color: string, ctx: CanvasRenderingContext2D) => {
    if (n.x == null) return;
    const hs = halfSize(n, vis.current.scale ?? 1);
    ctx.fillStyle = color;
    ctx.fillRect(n.x - hs, n.y! - hs, hs * 2, hs * 2);
  };

  const drawOverlay = (ctx: CanvasRenderingContext2D, k: number) => {
    const v = vis.current;
    // Journey route: a glowing line through the stops in order, with a pulse on the current one.
    if (v.journeyIds) {
      const pts = v.journeyIds.map((id) => simNodes.current.get(id)).filter((n): n is GN => n?.x != null);
      ctx.save();
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 1 / k;
      ctx.setLineDash([6 / k, 6 / k]);
      ctx.lineDashOffset = -performance.now() / 60 / k;
      ctx.beginPath();
      pts.forEach((p, i) => (i ? ctx.lineTo(p.x!, p.y!) : ctx.moveTo(p.x!, p.y!)));
      ctx.stroke();
      ctx.setLineDash([]);
      pts.forEach((p, i) => {
        ctx.font = `700 ${10 / k}px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const hs = halfSize(p, k);
        ctx.beginPath();
        ctx.arc(p.x! - hs, p.y! - hs, 8 / k, 0, Math.PI * 2);
        ctx.fillStyle = p.id === v.journeyCur ? '#000' : '#fff';
        ctx.fill();
        ctx.fill();
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 1 / k;
        ctx.stroke();
        ctx.fillStyle = p.id === v.journeyCur ? '#fff' : '#000';
        ctx.fillText(String(i + 1), p.x! - hs, p.y! - hs + 0.5 / k);
      });
      const cur = pts.find((p) => p.id === v.journeyCur);
      if (cur) {
        const ph = (performance.now() % 1600) / 1600;
        const hs = halfSize(cur, k);
        ctx.strokeStyle = `rgba(0,0,0,${1 - ph})`;
        ctx.lineWidth = 2 / k;
        ctx.beginPath();
        ctx.arc(cur.x!, cur.y!, hs * 1.5 + ph * 22 / k, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  };

  const hoveredLink = hover?.link;

  return (
    <div ref={wrapRef} className="canvas-wrap" onContextMenu={(e) => e.preventDefault()}>
      <ForceGraph2D<GNB, GLB>
        ref={fgRef}
        width={size.w}
        height={size.h}
        graphData={(forcesReady ? data : EMPTY) as never}
        backgroundColor={BG}
        autoPauseRedraw={false}
        warmupTicks={400}
        cooldownTicks={settled ? Infinity : 0}
        cooldownTime={3500}
        d3VelocityDecay={0.32}
        minZoom={0.08}
        maxZoom={12}
        nodeRelSize={1}
        nodeVal={(n) => halfSize(n, vis.current.scale ?? 1) ** 2}
        nodeCanvasObject={drawNode}
        nodePointerAreaPaint={paintPointer}
        nodeLabel={(n) =>
          `<div class="tt"><b>${esc(n.node.title)}</b><span>${esc(n.node.short)}</span></div>`
        }
        linkVisibility={(l) => getState().filters.rels.includes(l.edge.type)}
        linkColor={(l) => {
          const c = REL_STYLES[l.edge.type].color;
          const a = linkAlpha(l);
          const hex = Math.round(Math.min(1, a) * 255).toString(16).padStart(2, '0');
          return c + hex;
        }}
        linkWidth={(l) => (l === hoveredLink ? 1.6 : vis.current.pathLinks.size && linkAlpha(l) > 0.5 ? 1.6 : 0.8)}
        linkLineDash={(l) => REL_STYLES[l.edge.type].dash}
        linkDirectionalArrowLength={3}
        linkDirectionalArrowRelPos={1}
        linkCurvature={0}
        linkHoverPrecision={6}
        linkLabel={(l) => {
          const t = (id: string) => esc(getState().db.nodes.find((n) => n.id === id)?.title ?? id);
          const s = (l.source as GN).id;
          const g = (l.target as GN).id;
          return `<div class="tt"><b>${t(s)} <em>${esc(l.edge.type.toLowerCase())}</em> ${t(g)}</b>${
            l.edge.note ? `<span>${esc(l.edge.note)}</span>` : ''
          }</div>`;
        }}
        onRenderFramePre={trackScale}
        onRenderFramePost={drawOverlay}
        onNodeHover={(n) => {
          setHover(n ? { node: n.id } : null);
          wrapRef.current!.style.cursor = n ? 'pointer' : '';
        }}
        onLinkHover={(l) => setHover((h) => (h?.node ? h : l ? { link: l } : null))}
        onNodeClick={(n) => actions.select(n.id)}
        onNodeRightClick={(n, e) => onNodeContext(n.id, e.clientX, e.clientY)}
        onBackgroundClick={onBackgroundClick}
        onEngineStop={() => {
          if (!firstFit.current && simNodes.current.get(HOME_ID)?.x != null) {
            firstFit.current = true;
            setSettled(true);
            // Layout is ready: jump (no animation) to whatever a deep link opened, or to the home node.
            const s = getState();
            if (s.selectedId) {
              instantFly.current = true;
              actions.select(s.selectedId, { push: false });
            } else if (!userMoved.current) {
              // Opening move: show the whole map, hold briefly, then zoom into the home node.
              // Skipped (straight to the home node) for reduced motion, or if the visitor grabs the map first.
              if (matchMedia('(prefers-reduced-motion: reduce)').matches) featureHome(0);
              else {
                fgRef.current?.zoomToFit(0, 60);
                setTimeout(() => !userMoved.current && featureHome(2200), 700);
              }
            }
          }
        }}
      />
    </div>
  );
}
