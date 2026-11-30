import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { seedDB } from '../data/seed';
import type { ArtEdge, ArtNode, DB, Journey, Notification, ReviewItem, Role, User } from '../types';

/**
 * Persistence boundary. The app talks only to this interface, so the local
 * demo backend and Supabase are interchangeable.
 */
export interface Backend {
  mode: 'local' | 'supabase';
  load(): Promise<DB>;
  currentUser(): Promise<User | null>;
  signInEmail(email: string): Promise<{ user?: User; message?: string }>;
  signInGoogle(): Promise<{ user?: User; message?: string }>;
  signOut(): Promise<void>;
  setRole?(userId: string, role: Role): Promise<void>; // local demo only
  saveNode(n: ArtNode): Promise<void>;
  saveEdge(e: ArtEdge): Promise<void>;
  deleteEdge(id: string): Promise<void>;
  saveJourney(j: Journey): Promise<void>;
  saveReview(r: ReviewItem): Promise<void>;
  saveNotification(n: Notification): Promise<void>;
  uploadImage(dataUrl: string, path: string): Promise<string>;
}

export const uid = (p = '') => p + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

// ---------------------------------------------------------------- local demo

const DB_KEY = 'aid:db:v1';
const USERS_KEY = 'aid:users';
const SESSION_KEY = 'aid:session';

const read = <T,>(k: string, fallback: T): T => {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
};
const write = (k: string, v: unknown) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch (err) {
    console.warn('localStorage write failed', err);
  }
};

class LocalBackend implements Backend {
  mode = 'local' as const;
  private db: DB = seedDB();

  async load() {
    const saved = read<Partial<DB> | null>(DB_KEY, null);
    const seed = seedDB();
    if (saved) {
      // Saved rows are only the ones changed from the seed, so overlay them by id.
      const merge = <T extends { id: string }>(s: T[], u: T[] = []) => {
        const map = new Map(s.map((x) => [x.id, x]));
        for (const x of u) map.set(x.id, x);
        return [...map.values()];
      };
      this.db = {
        nodes: merge(seed.nodes, saved.nodes),
        edges: merge(seed.edges, saved.edges),
        journeys: merge(seed.journeys, saved.journeys),
        review: saved.review ?? [],
        notifications: saved.notifications ?? [],
      };
    } else this.db = seed;
    return structuredClone(this.db);
  }

  private persist() {
    // Only store rows that differ from the seed to keep localStorage small.
    const seed = seedDB();
    const changed = <T extends { id: string }>(rows: T[], base: T[]) => {
      const b = new Map(base.map((x) => [x.id, JSON.stringify(x)]));
      return rows.filter((r) => b.get(r.id) !== JSON.stringify(r));
    };
    write(DB_KEY, {
      nodes: changed(this.db.nodes, seed.nodes),
      edges: changed(this.db.edges, seed.edges),
      journeys: changed(this.db.journeys, seed.journeys),
      review: this.db.review,
      notifications: this.db.notifications,
    });
  }

  private upsert<K extends keyof DB>(table: K, row: DB[K][number]) {
    const rows = this.db[table] as { id: string }[];
    const i = rows.findIndex((r) => r.id === (row as { id: string }).id);
    if (i >= 0) rows[i] = row as { id: string };
    else rows.push(row as { id: string });
    this.persist();
  }

  async currentUser() {
    const id = read<string | null>(SESSION_KEY, null);
    return read<User[]>(USERS_KEY, []).find((u) => u.id === id) ?? null;
  }
  private signIn(email: string) {
    const users = read<User[]>(USERS_KEY, []);
    let user = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (!user) {
      user = { id: uid('u_'), email, name: email.split('@')[0], role: 'contributor' };
      users.push(user);
      write(USERS_KEY, users);
    }
    write(SESSION_KEY, user.id);
    return user;
  }
  async signInEmail(email: string) {
    return { user: this.signIn(email) };
  }
  async signInGoogle() {
    return { user: this.signIn('google.user@gmail.com') };
  }
  async signOut() {
    try { localStorage.removeItem(SESSION_KEY); } catch { /* storage blocked */ }
  }
  async setRole(userId: string, role: Role) {
    const users = read<User[]>(USERS_KEY, []);
    const u = users.find((x) => x.id === userId);
    if (u) u.role = role;
    write(USERS_KEY, users);
  }
  async saveNode(n: ArtNode) {
    this.upsert('nodes', n);
  }
  async saveEdge(e: ArtEdge) {
    this.upsert('edges', e);
  }
  async deleteEdge(id: string) {
    this.db.edges = this.db.edges.filter((e) => e.id !== id);
    this.persist();
  }
  async saveJourney(j: Journey) {
    this.upsert('journeys', j);
  }
  async saveReview(r: ReviewItem) {
    this.upsert('review', r);
  }
  async saveNotification(n: Notification) {
    this.upsert('notifications', n);
  }
  async uploadImage(dataUrl: string) {
    return dataUrl; // kept inline (already downscaled) in demo mode
  }
}

// ---------------------------------------------------------------- supabase

const toRow = (o: object) =>
  Object.fromEntries(Object.entries(o).map(([k, v]) => [k.replace(/[A-Z]/g, (m) => '_' + m.toLowerCase()), v]));
const fromRow = <T,>(o: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(o).map(([k, v]) => [k.replace(/_([a-z])/g, (_, c) => c.toUpperCase()), v])) as T;

class SupabaseBackend implements Backend {
  mode = 'supabase' as const;
  constructor(private sb: SupabaseClient) {}

  async load(): Promise<DB> {
    const q = async <T,>(table: string) => {
      const { data, error } = await this.sb.from(table).select('*');
      if (error) throw error;
      return (data ?? []).map((r) => fromRow<T>(r));
    };
    const [nodes, edges, journeys, stops, review, notifications] = await Promise.all([
      q<ArtNode>('nodes'),
      q<ArtEdge>('edges'),
      q<Journey>('journeys'),
      q<{ journeyId: string; position: number; nodeId: string; note: string }>('journey_stops'),
      q<ReviewItem>('review_queue'),
      q<Notification>('notifications'),
    ]);
    for (const j of journeys)
      j.stops = stops
        .filter((s) => s.journeyId === j.id)
        .sort((a, b) => a.position - b.position)
        .map(({ nodeId, note }) => ({ nodeId, note }));
    if (nodes.length === 0) return seedDB(); // empty project: show the seed until it's imported
    return { nodes, edges, journeys, review, notifications };
  }

  async currentUser(): Promise<User | null> {
    const { data } = await this.sb.auth.getUser();
    if (!data.user) return null;
    const { data: profile } = await this.sb.from('users').select('*').eq('id', data.user.id).maybeSingle();
    return {
      id: data.user.id,
      email: data.user.email ?? '',
      name: profile?.name ?? data.user.email?.split('@')[0] ?? 'you',
      role: (profile?.role as Role) ?? 'contributor',
    };
  }
  async signInEmail(email: string) {
    const { error } = await this.sb.auth.signInWithOtp({ email, options: { emailRedirectTo: location.href } });
    return { message: error ? error.message : 'Check your email for a sign-in link.' };
  }
  async signInGoogle() {
    const { error } = await this.sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.href } });
    return { message: error?.message };
  }
  async signOut() {
    await this.sb.auth.signOut();
  }
  private async up(table: string, row: object) {
    const { error } = await this.sb.from(table).upsert(toRow(row));
    if (error) throw error;
  }
  saveNode = (n: ArtNode) => this.up('nodes', n);
  saveEdge = (e: ArtEdge) => this.up('edges', e);
  async deleteEdge(id: string) {
    await this.sb.from('edges').delete().eq('id', id);
  }
  async saveJourney({ stops, ...j }: Journey) {
    await this.up('journeys', j);
    await this.sb.from('journey_stops').delete().eq('journey_id', j.id);
    if (stops.length)
      await this.sb
        .from('journey_stops')
        .insert(stops.map((s, position) => ({ journey_id: j.id, position, node_id: s.nodeId, note: s.note })));
  }
  saveReview = (r: ReviewItem) => this.up('review_queue', r);
  saveNotification = (n: Notification) => this.up('notifications', n);
  async uploadImage(dataUrl: string, path: string) {
    const blob = await (await fetch(dataUrl)).blob();
    const { error } = await this.sb.storage.from('node-images').upload(path, blob, { upsert: true, contentType: blob.type });
    if (error) throw error;
    return this.sb.storage.from('node-images').getPublicUrl(path).data.publicUrl;
  }
}

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const backend: Backend = url && key ? new SupabaseBackend(createClient(url, key)) : new LocalBackend();
