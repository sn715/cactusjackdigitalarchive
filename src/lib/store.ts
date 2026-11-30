import { useSyncExternalStore } from 'react';
import type {
  ArtEdge, ArtNode, Category, DB, Journey, Notification, RelType, ReviewItem, ReviewKind, Role, User,
} from '../types';
import { REL_TYPES } from '../types';
import { backend, uid } from './backend';

export const YEAR_MIN = 0;
export const YEAR_MAX = new Date().getFullYear();

export interface Filters {
  cats: Category[];
  years: [number, number];
  rels: RelType[]; // enabled relationship types
}
export const DEFAULT_FILTERS: Filters = { cats: [], years: [YEAR_MIN, YEAR_MAX], rels: [...REL_TYPES] };

export type Modal =
  | { kind: 'search'; mode: 'search' | 'path' }
  | { kind: 'auth'; reason?: string }
  | { kind: 'nodeForm'; editId?: string; connectTo?: string; approveReviewId?: string }
  | { kind: 'addEdge'; fromId: string }
  | { kind: 'suggest'; nodeId: string }
  | { kind: 'review' }
  | { kind: 'journeys' }
  | { kind: 'journeyBuilder'; editId?: string }
  | { kind: 'lightbox'; src: string; alt: string }
  | { kind: 'notifications' };

export interface State {
  ready: boolean;
  error?: string;
  db: DB;
  user: User | null;
  selectedId: string | null;
  history: string[];
  histIdx: number;
  filters: Filters;
  myNodes: boolean;
  path: string[] | null;
  journey: { id: string; index: number } | null;
  modal: Modal | null;
  listView: boolean;
  toast: string | null;
  /** Bumped to ask the canvas to animate to a node (or fit when id is null). */
  fly: { id: string | null; nonce: number; ids?: string[] };
}

let state: State = {
  ready: false,
  db: { nodes: [], edges: [], journeys: [], review: [], notifications: [] },
  user: null,
  selectedId: null,
  history: [],
  histIdx: -1,
  filters: DEFAULT_FILTERS,
  myNodes: false,
  path: null,
  journey: null,
  modal: null,
  listView: false,
  toast: null,
  fly: { id: null, nonce: 0 },
};

const listeners = new Set<() => void>();
export const getState = () => state;
export const setState = (patch: Partial<State> | ((s: State) => Partial<State>)) => {
  state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) };
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export function useStore<T>(sel: (s: State) => T): T {
  return useSyncExternalStore(subscribe, () => sel(state));
}

// ---------------------------------------------------------------- selectors

/** Author for contributions made without signing in (connections and edit suggestions). */
export const GUEST = { id: 'guest', name: 'Guest' } as const;
const author = () => getState().user ?? GUEST;
export const canDraft = (u: User | null) => !!u && u.role !== 'viewer';

export const canSee =(s: Pick<State, 'user'>, x: { visibility: string; ownerId: string }) =>
  x.visibility === 'public' || (!!s.user && (x.ownerId === s.user.id || s.user.role === 'admin'));

const memo = <A extends unknown[], R>(fn: (...a: A) => R) => {
  let last: A | null = null;
  let res: R;
  return (...a: A) => {
    if (!last || a.some((v, i) => v !== last![i])) {
      last = a;
      res = fn(...a);
    }
    return res;
  };
};

export const visibleGraph = memo((db: DB, user: User | null) => {
  const nodes = db.nodes.filter((n) => canSee({ user }, n));
  const ids = new Set(nodes.map((n) => n.id));
  const edges = db.edges.filter((e) => canSee({ user }, e) && ids.has(e.source) && ids.has(e.target));
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const degree = new Map<string, number>();
  const adj = new Map<string, Set<string>>();
  for (const n of nodes) adj.set(n.id, new Set());
  for (const e of edges) {
    degree.set(e.source, (degree.get(e.source) ?? 0) + 1);
    degree.set(e.target, (degree.get(e.target) ?? 0) + 1);
    adj.get(e.source)!.add(e.target);
    adj.get(e.target)!.add(e.source);
  }
  return { nodes, edges, byId, degree, adj };
});
export const useGraph = () => {
  const db = useStore((s) => s.db);
  const user = useStore((s) => s.user);
  return visibleGraph(db, user);
};

export const filtersActive = (f: Filters) =>
  f.cats.length > 0 || f.years[0] !== YEAR_MIN || f.years[1] !== YEAR_MAX || f.rels.length !== REL_TYPES.length;

export const nodeMatches = (n: ArtNode, f: Filters) => {
  if (f.cats.length && !n.categories.some((c) => f.cats.includes(c))) return false;
  if (n.yearStart != null) {
    const end = Math.min(n.yearEnd ?? n.yearStart, YEAR_MAX);
    if (end < f.years[0] || n.yearStart > f.years[1]) return false;
  }
  return true;
};

/** Shortest undirected path over visible, filter-enabled links. */
export function shortestPath(from: string, to: string, edges: ArtEdge[], rels: RelType[]): string[] | null {
  const adj = new Map<string, string[]>();
  for (const e of edges) {
    if (!rels.includes(e.type)) continue;
    (adj.get(e.source) ?? adj.set(e.source, []).get(e.source)!).push(e.target);
    (adj.get(e.target) ?? adj.set(e.target, []).get(e.target)!).push(e.source);
  }
  const prev = new Map<string, string | null>([[from, null]]);
  const q = [from];
  while (q.length) {
    const cur = q.shift()!;
    if (cur === to) break;
    for (const nb of adj.get(cur) ?? []) if (!prev.has(nb)) (prev.set(nb, cur), q.push(nb));
  }
  if (!prev.has(to)) return null;
  const out: string[] = [];
  for (let c: string | null = to; c; c = prev.get(c) ?? null) out.unshift(c);
  return out;
}

// ---------------------------------------------------------------- actions

const now = () => new Date().toISOString();
export const toast = (msg: string) => {
  setState({ toast: msg });
  setTimeout(() => getState().toast === msg && setState({ toast: null }), 2600);
};
const fail = (err: unknown) => toast(`Something went wrong: ${(err as Error)?.message ?? err}`);

const putRow = <K extends 'nodes' | 'edges' | 'journeys' | 'review' | 'notifications'>(table: K, row: DB[K][number]) =>
  setState((s) => {
    const rows = s.db[table] as { id: string }[];
    const exists = rows.some((r) => r.id === (row as { id: string }).id);
    const next = exists ? rows.map((r) => (r.id === (row as { id: string }).id ? row : r)) : [...rows, row];
    return { db: { ...s.db, [table]: next } };
  });

export const actions = {
  async init() {
    try {
      const [db, user] = await Promise.all([backend.load(), backend.currentUser()]);
      setState({ db, user, ready: true });
    } catch (err) {
      setState({ ready: true, error: (err as Error).message });
    }
  },

  select(id: string | null, opts: { fly?: boolean; push?: boolean } = {}) {
    const { fly = true, push = true } = opts;
    setState((s) => {
      if (!id) return { selectedId: null };
      let history = s.history;
      let histIdx = s.histIdx;
      if (push && s.history[s.histIdx] !== id) {
        history = [...s.history.slice(0, s.histIdx + 1), id];
        histIdx = history.length - 1;
      }
      return {
        selectedId: id,
        history,
        histIdx,
        fly: fly ? { id, nonce: s.fly.nonce + 1 } : s.fly,
      };
    });
  },
  historyGo(delta: number) {
    const s = getState();
    const i = s.histIdx + delta;
    if (i < 0 || i >= s.history.length) return;
    setState({ histIdx: i });
    actions.select(s.history[i], { push: false });
  },
  closePanel: () => setState({ selectedId: null }),
  fit: (ids?: string[]) => setState((s) => ({ fly: { id: null, ids, nonce: s.fly.nonce + 1 } })),

  setFilters: (f: Partial<Filters>) => setState((s) => ({ filters: { ...s.filters, ...f } })),
  clearFilters: () => setState({ filters: DEFAULT_FILTERS, path: null }),
  open: (modal: Modal) => setState({ modal }),
  close: () => setState({ modal: null }),

  requireUser(reason: string, role: Role = 'contributor'): User | null {
    const u = getState().user;
    if (!u) {
      setState({ modal: { kind: 'auth', reason } });
      return null;
    }
    if (role === 'contributor' && u.role === 'viewer') {
      toast('Your account is view-only. Ask an admin for contributor access.');
      return null;
    }
    return u;
  },

  // ---- auth
  async signInEmail(email: string) {
    const res = await backend.signInEmail(email);
    if (res.user) setState({ user: res.user, modal: null, db: await backend.load() });
    return res.message;
  },
  async signInGoogle() {
    const res = await backend.signInGoogle();
    if (res.user) setState({ user: res.user, modal: null, db: await backend.load() });
    return res.message;
  },
  async signOut() {
    await backend.signOut();
    setState({ user: null, myNodes: false });
    toast('Signed out');
  },
  async setRole(role: Role) {
    const u = getState().user;
    if (!u || !backend.setRole) return;
    await backend.setRole(u.id, role);
    setState({ user: { ...u, role } });
    toast(`Demo role set to ${role}`);
  },

  // ---- nodes & edges
  async saveNode(
    input: Omit<ArtNode, 'id' | 'ownerId' | 'createdAt' | 'visibility'> & { id?: string },
    links: { otherId: string; type: RelType; outgoing: boolean; note: string }[],
    submit: boolean,
  ) {
    const s = getState();
    const user = author();
    // Same rule as connections: without a contributor account, a new node goes straight to review.
    if (!canDraft(s.user)) submit = true;
    const existing = input.id ? s.db.nodes.find((n) => n.id === input.id) : undefined;
    const id = existing?.id ?? uid('n_');
    try {
      let { image, thumb } = input;
      if (image.startsWith('data:image/jpeg') && backend.mode === 'supabase') {
        image = await backend.uploadImage(image, `${id}/full.jpg`);
        if (thumb) thumb = await backend.uploadImage(thumb, `${id}/thumb.jpg`);
      }
      const node: ArtNode = {
        ...input,
        image,
        thumb,
        id,
        ownerId: existing?.ownerId ?? user.id,
        createdAt: existing?.createdAt ?? now(),
        visibility: existing?.visibility ?? 'private',
      };
      await backend.saveNode(node);
      putRow('nodes', node);
      for (const l of links) {
        const edge: ArtEdge = {
          id: uid('e_'),
          source: l.outgoing ? id : l.otherId,
          target: l.outgoing ? l.otherId : id,
          type: l.type,
          note: l.note,
          visibility: node.visibility === 'public' ? 'private' : node.visibility,
          ownerId: user.id,
          createdAt: now(),
        };
        await backend.saveEdge(edge);
        putRow('edges', edge);
      }
      if (submit && node.visibility === 'private') await actions.submit('node', id);
      return id;
    } catch (err) {
      fail(err);
      return null;
    }
  },

  async addEdge(e: Omit<ArtEdge, 'id' | 'ownerId' | 'createdAt' | 'visibility'>, submit: boolean) {
    const user = author();
    // Anyone can add a connection. Only contributors can keep a private draft; everyone else goes straight to review.
    if (!canDraft(getState().user)) submit = true;
    const edge: ArtEdge = { ...e, id: uid('e_'), ownerId: user.id, createdAt: now(), visibility: 'private' };
    try {
      await backend.saveEdge(edge);
      putRow('edges', edge);
      if (submit) await actions.submit('edge', edge.id);
      else toast('Connection saved privately');
    } catch (err) {
      fail(err);
    }
  },

  // ---- review flow
  async submit(kind: Exclude<ReviewKind, 'suggestion'>, id: string) {
    const s = getState();
    const user = author();
    const table = kind === 'node' ? 'nodes' : kind === 'edge' ? 'edges' : 'journeys';
    const row = (s.db[table] as (ArtNode | ArtEdge | Journey)[]).find((r) => r.id === id);
    if (!row) return;
    const updated = { ...row, visibility: 'pending' as const };
    const item: ReviewItem = {
      id: uid('r_'), kind, targetId: id, submittedBy: user.id, submitterName: user.name, status: 'pending', createdAt: now(),
    };
    try {
      if (kind === 'node') {
        await backend.saveNode(updated as ArtNode);
        // A node's own private links ride along with it.
        for (const e of s.db.edges.filter((e) => e.ownerId === user.id && e.visibility === 'private' && (e.source === id || e.target === id))) {
          const pe = { ...e, visibility: 'pending' as const };
          await backend.saveEdge(pe);
          putRow('edges', pe);
        }
      } else if (kind === 'edge') await backend.saveEdge(updated as ArtEdge);
      else await backend.saveJourney(updated as Journey);
      await backend.saveReview(item);
      putRow(table, updated as never);
      putRow('review', item);
      toast(s.user ? 'Submitted for review — status: Pending' : 'Thanks — sent to the review queue');
    } catch (err) {
      fail(err);
    }
  },

  async suggestEdit(nodeId: string, message: string) {
    const user = author();
    const item: ReviewItem = {
      id: uid('r_'), kind: 'suggestion', targetId: nodeId, submittedBy: user.id, submitterName: user.name,
      message, status: 'pending', createdAt: now(),
    };
    await backend.saveReview(item);
    putRow('review', item);
    toast('Thanks — your suggestion went to the review queue');
  },

  async resolve(reviewId: string, approve: boolean, reason?: string) {
    const s = getState();
    const r = s.db.review.find((x) => x.id === reviewId);
    if (!r) return;
    const vis = approve ? ('public' as const) : ('private' as const);
    try {
      let title = '';
      if (r.kind === 'node') {
        const n = s.db.nodes.find((x) => x.id === r.targetId);
        if (n) {
          title = n.title;
          const up = { ...getState().db.nodes.find((x) => x.id === n.id)!, visibility: vis };
          await backend.saveNode(up);
          putRow('nodes', up);
          for (const e of s.db.edges.filter((e) => e.visibility === 'pending' && e.ownerId === r.submittedBy && (e.source === n.id || e.target === n.id))) {
            const ue = { ...e, visibility: vis };
            await backend.saveEdge(ue);
            putRow('edges', ue);
          }
        }
      } else if (r.kind === 'edge') {
        const e = s.db.edges.find((x) => x.id === r.targetId);
        if (e) {
          title = `connection "${e.type}"`;
          const ue = { ...e, visibility: vis };
          await backend.saveEdge(ue);
          putRow('edges', ue);
        }
      } else if (r.kind === 'journey') {
        const j = s.db.journeys.find((x) => x.id === r.targetId);
        if (j) {
          title = `journey "${j.title}"`;
          const uj = { ...j, visibility: vis };
          await backend.saveJourney(uj);
          putRow('journeys', uj);
        }
      } else {
        title = `suggestion for "${s.db.nodes.find((n) => n.id === r.targetId)?.title ?? 'a node'}"`;
      }
      const done: ReviewItem = { ...r, status: approve ? 'approved' : 'rejected', reason };
      await backend.saveReview(done);
      putRow('review', done);
      const label = r.kind === 'node' ? `node "${title}"` : title;
      const note: Notification = {
        id: uid('m_'),
        userId: r.submittedBy,
        text: approve
          ? `Your ${label} was ${r.kind === 'suggestion' ? 'accepted' : 'approved and is now public'}.`
          : `Your ${label} was not approved${reason ? `: ${reason}` : '.'}`,
        read: false,
        createdAt: now(),
      };
      // Guests have no inbox.
      if (r.submittedBy !== GUEST.id) {
        await backend.saveNotification(note);
        putRow('notifications', note);
      }
      toast(approve ? 'Approved' : 'Rejected');
    } catch (err) {
      fail(err);
    }
  },

  async markRead() {
    const s = getState();
    for (const n of s.db.notifications.filter((n) => n.userId === s.user?.id && !n.read)) {
      const up = { ...n, read: true };
      await backend.saveNotification(up);
      putRow('notifications', up);
    }
  },

  // ---- journeys
  async saveJourney(j: Omit<Journey, 'id' | 'ownerId' | 'createdAt' | 'visibility'> & { id?: string }, submit: boolean) {
    const s = getState();
    const existing = j.id ? s.db.journeys.find((x) => x.id === j.id) : undefined;
    const journey: Journey = {
      ...j,
      id: existing?.id ?? uid('j_'),
      ownerId: existing?.ownerId ?? s.user!.id,
      createdAt: existing?.createdAt ?? now(),
      visibility: existing?.visibility ?? 'private',
    };
    try {
      await backend.saveJourney(journey);
      putRow('journeys', journey);
      if (submit && journey.visibility === 'private') await actions.submit('journey', journey.id);
      else toast('Journey saved');
      return journey.id;
    } catch (err) {
      fail(err);
      return null;
    }
  },
  startJourney(id: string, index = 0) {
    const j = getState().db.journeys.find((x) => x.id === id);
    if (!j || !j.stops.length) return;
    const i = Math.max(0, Math.min(index, j.stops.length - 1));
    setState({ journey: { id, index: i }, modal: null, path: null, listView: false });
    actions.select(j.stops[i].nodeId);
  },
  journeyStep(delta: number) {
    const s = getState();
    if (s.journey) actions.startJourney(s.journey.id, s.journey.index + delta);
  },
  exitJourney: () => setState({ journey: null }),
};
