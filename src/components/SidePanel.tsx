import { useEffect, useRef } from 'react';
import type { ArtEdge, ArtNode } from '../types';
import { REL_STYLES, primaryColor, yearLabel } from '../lib/theme';
import { nodeImage } from '../lib/placeholder';
import { actions, getState, toast, useGraph, useStore } from '../lib/store';
import { CatChip, Icon, Thumb } from './ui';

/** When hosted as an artifact, share the artifact's own link with a plain `#node.<id>` anchor. */
const SHARE_BASE = import.meta.env.VITE_SHARE_BASE as string | undefined;
export const shareUrl = (hash: string) =>
  SHARE_BASE ? `${SHARE_BASE}#${hash.replace(/^#\//, '').split('/').join('.')}` : `${location.origin}${location.pathname}${hash}`;

export async function copyLink(url: string, done: string) {
  try {
    await navigator.clipboard.writeText(url);
    toast(done);
  } catch {
    toast(url);
  }
}

export function SidePanel() {
  const id = useStore((s) => s.selectedId);
  const user = useStore((s) => s.user);
  const histIdx = useStore((s) => s.histIdx);
  const histLen = useStore((s) => s.history.length);
  const journeyState = useStore((s) => s.journey);
  const journeys = useStore((s) => s.db.journeys);
  const rels = useStore((s) => s.filters.rels);
  const { byId, edges } = useGraph();
  const node = id ? byId.get(id) : undefined;
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
  }, [id]);

  if (!node) return null;
  const journey = journeyState ? journeys.find((j) => j.id === journeyState.id) : undefined;
  const stop = journey?.stops[journeyState!.index];
  const curatorNote = stop?.nodeId === node.id ? stop.note : null;

  const mine = !!user && node.ownerId === user.id;
  const isAdmin = user?.role === 'admin';

  // Group connections by relationship, phrased from this node's point of view.
  const groups = new Map<string, { edge: ArtEdge; other: ArtNode }[]>();
  for (const e of edges) {
    if (!rels.includes(e.type)) continue;
    const out = e.source === node.id;
    if (!out && e.target !== node.id) continue;
    const other = byId.get(out ? e.target : e.source);
    if (!other) continue;
    const label = out ? REL_STYLES[e.type].label : REL_STYLES[e.type].inverse;
    (groups.get(label) ?? groups.set(label, []).get(label)!).push({ edge: e, other });
  }
  const neighbors = [...new Map([...groups.values()].flat().map((x) => [x.other.id, x.other])).values()];

  const share = () => copyLink(shareUrl(`#/node/${node.id}`), 'Link copied');

  return (
    <aside className="panel glass" aria-label={`Details for ${node.title}`} style={{ '--accent': primaryColor(node.categories) } as React.CSSProperties}>
      <div className="panel-top">
        <button className="icon-btn" disabled={histIdx <= 0} onClick={() => actions.historyGo(-1)} aria-label="Back"><Icon name="back" /></button>
        <button className="icon-btn" disabled={histIdx >= histLen - 1} onClick={() => actions.historyGo(1)} aria-label="Forward"><Icon name="fwd" /></button>
        <span className="grow" />
        <button className="icon-btn" onClick={actions.closePanel} aria-label="Close panel (Esc)"><Icon name="x" /></button>
      </div>
      <div className="panel-scroll" ref={scroller}>
        {curatorNote && (
          <div className="curator-note">
            <small>Stop {journeyState!.index + 1} · {journey!.curator}</small>
            <p>{curatorNote}</p>
          </div>
        )}
        <button className="hero" onClick={() => actions.open({ kind: 'lightbox', src: nodeImage(node), alt: node.alt })} aria-label="View image full screen">
          <img src={nodeImage(node)} alt={node.alt} />
          <span className="hero-expand"><Icon name="expand" size={16} /></span>
        </button>

        <h1 className="panel-title">{node.title}</h1>
        <div className="meta">
          <span>{node.type}</span>
          {node.yearStart != null && <span>{yearLabel(node.yearStart, node.yearEnd)}</span>}
          {node.visibility !== 'public' && <span className={`status ${node.visibility}`}>{node.visibility === 'pending' ? 'Pending review' : 'Private'}</span>}
        </div>
        <div className="chips">{node.categories.map((c) => <CatChip key={c} c={c} />)}</div>

        {mine && node.visibility === 'private' && (
          <div className="owner-bar">
            <span>Only you can see this node.</span>
            <button className="btn sm" onClick={() => actions.open({ kind: 'nodeForm', editId: node.id })}>Edit</button>
            <button className="btn sm primary" onClick={() => actions.submit('node', node.id)}>Submit for public</button>
          </div>
        )}

        <div className="long">{node.long.split(/\n\s*\n/).map((p, i) => <p key={i}>{p}</p>)}</div>
        {node.tags.length > 0 && <div className="tags">{node.tags.map((t) => <span key={t}>#{t}</span>)}</div>}

        {groups.size > 0 && (
          <section>
            <h3>Connections</h3>
            {[...groups].map(([label, items]) => (
              <div key={label} className="rel-group">
                <h4>{label}</h4>
                {items.map(({ edge, other }) => (
                  <button key={edge.id} className="conn" onClick={() => actions.select(other.id)}>
                    <Thumb node={other} size={44} />
                    <span>
                      <b>{other.title}</b>
                      {edge.note && <small>{edge.note}</small>}
                      {edge.visibility !== 'public' && <em className={`status ${edge.visibility}`}>{edge.visibility}</em>}
                    </span>
                  </button>
                ))}
              </div>
            ))}
          </section>
        )}

        {neighbors.length > 0 && (
          <section>
            <h3>Other nodes</h3>
            <div className="hscroll">
              {neighbors.map((n) => (
                <button key={n.id} onClick={() => actions.select(n.id)} title={n.title}>
                  <Thumb node={n} size={76} />
                  <span>{n.title}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {node.sources.length > 0 && (
          <section>
            <h3>Sources</h3>
            <ul className="sources">
              {node.sources.map((s) => (
                <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer noopener">{s.label || s.url}</a></li>
              ))}
            </ul>
          </section>
        )}
      </div>
      <div className="panel-actions">
        <button className="btn" onClick={share}><Icon name="share" size={16} />Share</button>
        <button className="btn" onClick={() => actions.open({ kind: 'nodeForm', connectTo: node.id })}>
          <Icon name="plus" size={16} />Add a node
        </button>
        <button className="btn" onClick={() => {
          if (mine || isAdmin) actions.open({ kind: 'nodeForm', editId: node.id });
          else actions.open({ kind: 'suggest', nodeId: node.id });
        }}>
          <Icon name="edit" size={16} />{mine || isAdmin ? 'Edit' : 'Suggest an edit'}
        </button>
      </div>
    </aside>
  );
}

/** Keyboard: move to the connected node that lies most in the arrow's direction. */
export function neighborInDirection(id: string, dx: number, dy: number, pos: (id: string) => { x: number; y: number } | null) {
  const s = getState();
  const here = pos(id);
  if (!here) return null;
  const nbs = s.db.edges
    .filter((e) => e.source === id || e.target === id)
    .map((e) => (e.source === id ? e.target : e.source));
  let best: string | null = null;
  let bestScore = -Infinity;
  for (const nb of nbs) {
    const p = pos(nb);
    if (!p) continue;
    const vx = p.x - here.x;
    const vy = p.y - here.y;
    const len = Math.hypot(vx, vy) || 1;
    const cos = (vx * dx + vy * dy) / len;
    if (cos <= 0.2) continue;
    const score = cos * 2 - len / 600;
    if (score > bestScore) (bestScore = score), (best = nb);
  }
  return best;
}
