import type { ForceGraphMethods, NodeObject } from 'react-force-graph-2d';
import type { ArtEdge, ArtNode } from '../types';

/** `hop` is the number of steps from the home node; the layout places each hop on a wider ring. */
export type GNB = { id: string; node: ArtNode; deg: number; r: number; hop: number };
type FG = ForceGraphMethods<GNB, { edge: ArtEdge }>;

/** Imperative handle to the live graph, used by the minimap, keyboard nav and zoom buttons. */
export const graphApi: {
  fg: FG | null;
  pos(id: string): { x: number; y: number } | null;
  nodes(): NodeObject<GNB>[];
  size: { w: number; h: number };
} = { fg: null, pos: () => null, nodes: () => [], size: { w: 0, h: 0 } };

