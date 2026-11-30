import { useEffect, useRef, useState } from 'react';
import { CATEGORIES, REL_TYPES } from '../types';
import { REL_STYLES } from '../lib/theme';
import { YEAR_MAX, YEAR_MIN, actions, filtersActive, useStore } from '../lib/store';
import { CatChip, Icon } from './ui';

// Non-linear slider: most of the track is spent on recent centuries, where most nodes live.
const toYear = (t: number) => Math.round(YEAR_MAX - (YEAR_MAX - YEAR_MIN) * Math.pow(1 - t / 1000, 3));
const toT = (y: number) => Math.round(1000 * (1 - Math.cbrt((YEAR_MAX - y) / (YEAR_MAX - YEAR_MIN))));

export function FilterBar() {
  const f = useStore((s) => s.filters);
  const path = useStore((s) => s.path);
  const [relOpen, setRelOpen] = useState(false);
  const relRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => !relRef.current?.contains(e.target as Node) && setRelOpen(false);
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);
  const active = filtersActive(f) || !!path;
  const [a, b] = f.years;

  return (
    <div className="filterbar" role="toolbar" aria-label="Filters">
      <div className="chips scroll-x">
        {CATEGORIES.map((c) => (
          <CatChip key={c} c={c} active={f.cats.includes(c)}
            onClick={() => actions.setFilters({ cats: f.cats.includes(c) ? f.cats.filter((x) => x !== c) : [...f.cats, c] })} />
        ))}
      </div>
      <div className="years glass" aria-label="Year range">
        <span>{a}</span>
        <div className="dual">
          <input type="range" min={0} max={1000} value={toT(a)} aria-label="From year"
            onChange={(e) => actions.setFilters({ years: [Math.min(toYear(+e.target.value), b), b] })} />
          <input type="range" min={0} max={1000} value={toT(b)} aria-label="To year"
            onChange={(e) => actions.setFilters({ years: [a, Math.max(toYear(+e.target.value), a)] })} />
        </div>
        <span>{b}</span>
      </div>
      <div className="rel-toggle" ref={relRef}>
        <button className={`chip ${f.rels.length !== REL_TYPES.length ? 'on' : ''}`} onClick={() => setRelOpen((o) => !o)} aria-expanded={relOpen}>
          <Icon name="filter" size={14} />Links {f.rels.length}/{REL_TYPES.length}
        </button>
        {relOpen && (
          <div className="popover glass">
            {REL_TYPES.map((t) => (
              <label key={t}>
                <input type="checkbox" checked={f.rels.includes(t)}
                  onChange={() => actions.setFilters({ rels: f.rels.includes(t) ? f.rels.filter((x) => x !== t) : [...f.rels, t] })} />
                <svg width="34" height="8" aria-hidden="true">
                  <line x1="1" y1="4" x2="33" y2="4" stroke={REL_STYLES[t].color} strokeWidth="2" strokeDasharray={REL_STYLES[t].dash?.join(' ')} />
                </svg>
                {t}
              </label>
            ))}
          </div>
        )}
      </div>
      {active && <button className="chip clear" onClick={actions.clearFilters}>Clear filters</button>}
    </div>
  );
}
