import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { ArtNode, Category } from '../types';
import { CATEGORY_COLORS } from '../lib/theme';
import { nodeThumb } from '../lib/placeholder';
import { actions, useGraph } from '../lib/store';

const paths: Record<string, string> = {
  search: 'M11 19a8 8 0 1 1 0-16 8 8 0 0 1 0 16Zm10 2-4.3-4.3',
  plus: 'M12 5v14M5 12h14',
  x: 'M18 6 6 18M6 6l12 12',
  back: 'M15 18l-6-6 6-6',
  fwd: 'M9 18l6-6-6-6',
  share: 'M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v13',
  link: 'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7',
  edit: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z',
  route: 'M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm12-10a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM6 15V9a4 4 0 0 1 4-4h4M18 9v6a4 4 0 0 1-4 4h-4',
  map: 'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Zm0 0v14m6-12v14',
  list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  bell: 'M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0',
  user: 'M20 21a8 8 0 1 0-16 0M12 13a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z',
  filter: 'M3 5h18l-7 9v5l-4 2v-7L3 5Z',
  inbox: 'M22 12h-6l-2 3h-4l-2-3H2M5.5 5h13L22 12v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6Z',
  layers: 'm12 2 10 6-10 6L2 8l10-6Zm-10 12 10 6 10-6',
  expand: 'M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7',
  up: 'M18 15l-6-6-6 6',
  down: 'M6 9l6 6 6-6',
  trash: 'M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14',
};

export function Icon({ name, size = 18 }: { name: keyof typeof paths | string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}

export function Modal({ title, children, onClose, wide, className = '' }: {
  title: string; children: ReactNode; onClose?: () => void; wide?: boolean; className?: string;
}) {
  const close = onClose ?? actions.close;
  // Close on a full click on the backdrop (not mousedown), so the release doesn't land on the canvas below.
  const downOnBackdrop = useRef(false);
  return (
    <div className="modal-backdrop"
      onMouseDown={(e) => (downOnBackdrop.current = e.target === e.currentTarget)}
      onClick={(e) => e.target === e.currentTarget && downOnBackdrop.current && close()}>
      <div className={`modal glass ${wide ? 'wide' : ''} ${className}`} role="dialog" aria-modal="true" aria-label={title}>
        <header className="modal-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={close} aria-label="Close"><Icon name="x" /></button>
        </header>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

export function CatChip({ c, active, onClick }: { c: Category; active?: boolean; onClick?: () => void }) {
  const style = { '--c': CATEGORY_COLORS[c] } as React.CSSProperties;
  return onClick ? (
    <button className={`chip ${active ? 'on' : ''}`} style={style} onClick={onClick} aria-pressed={active}>
      <i />{c}
    </button>
  ) : (
    <span className="chip on static" style={style}><i />{c}</span>
  );
}

export function Thumb({ node, size = 40 }: { node: ArtNode; size?: number }) {
  return (
    <img className={`thumb ${node.visibility !== 'public' ? 'private' : ''}`} src={nodeThumb(node)} alt={node.alt}
      width={size} height={size} loading="lazy" />
  );
}

export const searchNodes = (nodes: ArtNode[], q: string, limit = 12) => {
  const s = q.trim().toLowerCase();
  if (!s) return [];
  return nodes
    .map((n) => {
      const t = n.title.toLowerCase();
      const score = t.startsWith(s) ? 3 : t.includes(s) ? 2
        : n.tags.some((x) => x.toLowerCase().includes(s)) || n.short.toLowerCase().includes(s) ? 1 : 0;
      return { n, score };
    })
    .filter((x) => x.score)
    .sort((a, b) => b.score - a.score || a.n.title.localeCompare(b.n.title))
    .slice(0, limit)
    .map((x) => x.n);
};

/** Typeahead for choosing an existing node. */
export function NodePicker({ value, onChange, placeholder = 'Search nodes…', exclude = [], autoFocus }: {
  value: string | null; onChange: (id: string | null) => void; placeholder?: string; exclude?: string[]; autoFocus?: boolean;
}) {
  const { nodes, byId } = useGraph();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(0);
  const results = useMemo(() => searchNodes(nodes.filter((n) => !exclude.includes(n.id)), q, 8), [nodes, q, exclude]);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);
  const sel = value ? byId.get(value) : null;
  if (sel)
    return (
      <div className="picker-selected">
        <Thumb node={sel} size={28} />
        <span>{sel.title}</span>
        <button className="icon-btn sm" onClick={() => onChange(null)} aria-label={`Clear ${sel.title}`}><Icon name="x" size={14} /></button>
      </div>
    );
  return (
    <div className="picker" ref={ref}>
      <input
        value={q}
        autoFocus={autoFocus}
        placeholder={placeholder}
        onChange={(e) => (setQ(e.target.value), setOpen(true), setHi(0))}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') (e.preventDefault(), setHi((h) => Math.min(h + 1, results.length - 1)));
          if (e.key === 'ArrowUp') (e.preventDefault(), setHi((h) => Math.max(h - 1, 0)));
          if (e.key === 'Enter' && results[hi]) (e.preventDefault(), onChange(results[hi].id), setQ(''));
        }}
        aria-label={placeholder}
      />
      {open && results.length > 0 && (
        <ul className="picker-list glass" role="listbox">
          {results.map((n, i) => (
            <li key={n.id} role="option" aria-selected={i === hi} className={i === hi ? 'hi' : ''}
              onMouseDown={(e) => (e.preventDefault(), onChange(n.id), setQ(''), setOpen(false))}>
              <Thumb node={n} size={28} />
              <span>{n.title}</span>
              <small>{n.type}</small>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
