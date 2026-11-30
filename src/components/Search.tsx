import { useMemo, useState } from 'react';
import { REL_STYLES } from '../lib/theme';
import { actions, getState, setState, shortestPath, useGraph, useStore } from '../lib/store';
import { CatChip, Icon, Modal, NodePicker, Thumb, searchNodes } from './ui';

export function SearchModal({ mode: initial }: { mode: 'search' | 'path' }) {
  const [mode, setMode] = useState(initial);
  return (
    <Modal title={mode === 'search' ? 'Search' : 'Path finder'} className="search-modal">
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={mode === 'search'} className={mode === 'search' ? 'on' : ''} onClick={() => setMode('search')}>
          <Icon name="search" size={15} />Search
        </button>
        <button role="tab" aria-selected={mode === 'path'} className={mode === 'path' ? 'on' : ''} onClick={() => setMode('path')}>
          <Icon name="route" size={15} />Path finder
        </button>
      </div>
      {mode === 'search' ? <SearchTab /> : <PathTab />}
    </Modal>
  );
}

function SearchTab() {
  const { nodes } = useGraph();
  const [q, setQ] = useState('');
  const [hi, setHi] = useState(0);
  const results = useMemo(() => searchNodes(nodes, q, 20), [nodes, q]);
  const pick = (id: string) => {
    actions.close();
    actions.select(id);
  };
  return (
    <>
      <input className="search-input" autoFocus placeholder="Search people, works, brands, places…" value={q}
        onChange={(e) => (setQ(e.target.value), setHi(0))}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') (e.preventDefault(), setHi((h) => Math.min(h + 1, results.length - 1)));
          if (e.key === 'ArrowUp') (e.preventDefault(), setHi((h) => Math.max(h - 1, 0)));
          if (e.key === 'Enter' && results[hi]) pick(results[hi].id);
        }}
        aria-label="Search nodes" aria-controls="search-results" />
      <ul id="search-results" className="results" role="listbox" aria-live="polite">
        {results.map((n, i) => (
          <li key={n.id} role="option" aria-selected={i === hi}>
            <button className={i === hi ? 'hi' : ''} onClick={() => pick(n.id)} onMouseEnter={() => setHi(i)}>
              <Thumb node={n} size={44} />
              <span><b>{n.title}</b><small>{n.short}</small></span>
              <span className="chips">{n.categories.map((c) => <CatChip key={c} c={c} />)}</span>
            </button>
          </li>
        ))}
        {q && !results.length && <li className="empty">No matches. Nodes you can't see yet may still be pending review.</li>}
        {!q && <li className="empty">Tip: try “Wright”, “sneakers” or “houston”.</li>}
      </ul>
    </>
  );
}

function PathTab() {
  const { byId, edges } = useGraph();
  const rels = useStore((s) => s.filters.rels);
  const [from, setFrom] = useState<string | null>(getState().selectedId ?? 'frank-lloyd-wright');
  const [to, setTo] = useState<string | null>('travis-scott');
  const path = useMemo(() => (from && to ? shortestPath(from, to, edges, rels) : null), [from, to, edges, rels]);
  const linkBetween = (a: string, b: string) => edges.find((e) => (e.source === a && e.target === b) || (e.source === b && e.target === a));

  const show = () => {
    if (!path) return;
    setState({ path, modal: null, journey: null, selectedId: null });
    actions.fit(path);
  };

  return (
    <div className="pathfinder">
      <div className="pf-row">
        <label>From</label>
        <NodePicker value={from} onChange={setFrom} placeholder="Start node…" />
      </div>
      <div className="pf-row">
        <label>To</label>
        <NodePicker value={to} onChange={setTo} placeholder="End node…" />
      </div>
      {from && to && (
        path ? (
          <>
            <p className="muted">{path.length - 1} step{path.length === 2 ? '' : 's'} apart</p>
            <ol className="chain">
              {path.map((id, i) => {
                const n = byId.get(id)!;
                const e = i < path.length - 1 ? linkBetween(id, path[i + 1]) : null;
                return (
                  <li key={id}>
                    <span className="chain-node"><Thumb node={n} size={34} />{n.title}</span>
                    {e && (
                      <span className="chain-link" style={{ color: REL_STYLES[e.type].color }}>
                        {e.source === id ? `${e.type.toLowerCase()} ↓` : `${REL_STYLES[e.type].inverse.toLowerCase()} ↓`}
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
            <button className="btn primary block" onClick={show}>Highlight on graph</button>
          </>
        ) : (
          <p className="muted">No chain of visible connections links these two.</p>
        )
      )}
    </div>
  );
}
