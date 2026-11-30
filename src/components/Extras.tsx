import { useMemo, useState } from 'react';
import { CATEGORIES } from '../types';
import { yearLabel } from '../lib/theme';
import { actions, nodeMatches, setState, useGraph, useStore } from '../lib/store';
import { CatChip, Icon, Thumb } from './ui';

const ONBOARD_KEY = 'aid:onboarded';
const STEPS = [
  { title: 'Drag, scroll, pinch', body: 'Drag the background to pan. Scroll or pinch to zoom — zoom out for the shape of the graph, zoom in for images and titles.' },
  { title: 'Click a node', body: 'Every node is a person, work, brand, place or moment. Click one to see what it came from and what came from it.' },
  { title: 'Try a journey', body: 'Journeys are guided walks through the graph. Start with “Astroworld” to see how a Roman awning ended up in a Travis Scott album.' },
];

export function Onboarding() {
  const [step, setStep] = useState(() => {
    try { return localStorage.getItem(ONBOARD_KEY) ? -1 : 0; } catch { return 0; }
  });
  if (step < 0) return null;
  const done = () => {
    try { localStorage.setItem(ONBOARD_KEY, '1'); } catch { /* private mode */ }
    setStep(-1);
  };
  const s = STEPS[step];
  return (
    <div className="onboard-backdrop">
      <div className="onboard glass" role="dialog" aria-label="Welcome">
        <small>{step + 1} / {STEPS.length}</small>
        <h2>{s.title}</h2>
        <p>{s.body}</p>
        <div className="dots">{STEPS.map((_, i) => <i key={i} className={i === step ? 'on' : ''} />)}</div>
        <footer>
          <button className="btn ghost" onClick={done}>Skip</button>
          <span className="grow" />
          {step < STEPS.length - 1 ? (
            <button className="btn primary" onClick={() => setStep(step + 1)}>Next</button>
          ) : (
            <>
              <button className="btn" onClick={done}>Explore</button>
              <button className="btn primary" onClick={() => (done(), actions.open({ kind: 'journeys' }))}>See journeys</button>
            </>
          )}
        </footer>
      </div>
    </div>
  );
}

/** Screen-reader-friendly alternative to the canvas. */
export function ListView() {
  const { nodes, edges, byId } = useGraph();
  const filters = useStore((s) => s.filters);
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return nodes
      .filter((n) => nodeMatches(n, filters))
      .filter((n) => !s || [n.title, n.short, ...n.tags].some((x) => x.toLowerCase().includes(s)))
      .sort((a, b) => a.title.localeCompare(b.title));
  }, [nodes, filters, q]);
  return (
    <main className="listview" aria-label="Graph as a list">
      <div className="lv-head">
        <h2>All nodes <small>({list.length})</small></h2>
        <input placeholder="Filter the list…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Filter the list" />
        <button className="btn" onClick={() => setState({ listView: false })}><Icon name="map" size={16} />Back to graph</button>
      </div>
      <ul>
        {list.map((n) => {
          const links = edges.filter((e) => e.source === n.id || e.target === n.id);
          return (
            <li key={n.id}>
              <button onClick={() => actions.select(n.id, { fly: false })} aria-label={`${n.title}, ${n.type}. Open details.`}>
                <Thumb node={n} size={56} />
                <span className="lv-text">
                  <b>{n.title}</b>
                  <small>{n.type}{n.yearStart != null ? ` · ${yearLabel(n.yearStart, n.yearEnd)}` : ''} · {links.length} connections</small>
                  <span>{n.short}</span>
                  <span className="sr-only">
                    Connections: {links.map((e) => (e.source === n.id ? `${e.type} ${byId.get(e.target)?.title}` : `${byId.get(e.source)?.title} ${e.type.toLowerCase()} this`)).join('; ')}
                  </span>
                </span>
                <span className="chips">{n.categories.map((c) => <CatChip key={c} c={c} />)}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="muted">Categories: {CATEGORIES.join(', ')}. Use the filter chips above to narrow the list.</p>
    </main>
  );
}

export function Lightbox({ src, alt }: { src: string; alt: string }) {
  return (
    <div className="lightbox" onClick={actions.close} role="dialog" aria-label="Full-screen image">
      <img src={src} alt={alt} />
      <button className="icon-btn" aria-label="Close"><Icon name="x" /></button>
    </div>
  );
}

export function ContextMenu({ id, x, y, onClose }: { id: string; x: number; y: number; onClose: () => void }) {
  const { byId } = useGraph();
  const n = byId.get(id);
  if (!n) return null;
  const item = (label: string, fn: () => void) => (
    <button role="menuitem" onClick={() => (onClose(), fn())}>{label}</button>
  );
  return (
    <div className="ctx-backdrop" onMouseDown={onClose} onContextMenu={(e) => (e.preventDefault(), onClose())}>
      <div className="ctx glass" role="menu" style={{ left: Math.min(x, innerWidth - 240), top: Math.min(y, innerHeight - 170) }} onMouseDown={(e) => e.stopPropagation()}>
        <header>{n.title}</header>
        {item('Open details', () => actions.select(id))}
        {item('Add a node connected to this', () => actions.open({ kind: 'nodeForm', connectTo: id }))}
        {item('Find a path from here…', () => (actions.select(id, { fly: false }), actions.open({ kind: 'search', mode: 'path' })))}
      </div>
    </div>
  );
}
