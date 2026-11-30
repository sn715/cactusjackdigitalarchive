import type { ArtEdge, Category, RelType } from '../types';

// Monochrome until brand guidelines arrive; every category and link type is black.
export const CATEGORY_COLORS: Record<Category, string> = {
  Music: '#000000',
  Fashion: '#000000',
  Architecture: '#000000',
  Tech: '#000000',
  Art: '#000000',
  Film: '#000000',
};

export const REL_STYLES: Record<RelType, { dash: number[] | null; color: string; label: string; inverse: string }> = {
  'Inspired by': { dash: null, color: '#000000', label: 'Inspired by', inverse: 'Inspired' },
  Sampled: { dash: [6, 3], color: '#000000', label: 'Sampled', inverse: 'Sampled by' },
  'Collaborated with': { dash: null, color: '#000000', label: 'Collaborated with', inverse: 'Collaborated with' },
  'Designed for': { dash: [2, 2], color: '#000000', label: 'Designed for', inverse: 'Had designed for it' },
  Referenced: { dash: [1, 3], color: '#000000', label: 'Referenced', inverse: 'Referenced by' },
  Founded: { dash: [8, 2, 2, 2], color: '#000000', label: 'Founded', inverse: 'Founded by' },
  'Member of': { dash: [4, 4], color: '#000000', label: 'Member of', inverse: 'Members' },
  Created: { dash: null, color: '#000000', label: 'Created', inverse: 'Created by' },
};

export const primaryColor = (cats: Category[]) => CATEGORY_COLORS[cats[0] ?? 'Art'];

export const edgeSentence = (e: ArtEdge, title: (id: string) => string) =>
  `${title(e.source)} — ${e.type.toLowerCase()} → ${title(e.target)}`;

export const yearLabel = (a?: number, b?: number) => {
  if (a == null) return '';
  const fmt = (y: number) => (y < 0 ? `${-y} BC` : `${y}`);
  if (b == null || b === a) return fmt(a);
  return `${fmt(a)}–${b >= 9999 ? 'present' : fmt(b)}`;
};
