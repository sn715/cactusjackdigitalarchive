export const CATEGORIES = ['Music', 'Fashion', 'Architecture', 'Tech', 'Art', 'Film'] as const;
export type Category = (typeof CATEGORIES)[number];

export const NODE_TYPES = ['Person', 'Work', 'Brand', 'Place', 'Event'] as const;
export type NodeType = (typeof NODE_TYPES)[number];

export const REL_TYPES = [
  'Inspired by',
  'Sampled',
  'Collaborated with',
  'Designed for',
  'Referenced',
  'Founded',
  'Member of',
  'Created',
] as const;
export type RelType = (typeof REL_TYPES)[number];

export type Visibility = 'private' | 'pending' | 'public';
export type Role = 'viewer' | 'contributor' | 'admin';

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
}

export interface ArtNode {
  id: string;
  title: string;
  type: NodeType;
  categories: Category[];
  yearStart?: number;
  yearEnd?: number;
  image: string; // full image URL ('' = generated placeholder)
  thumb?: string; // square crop for canvas; falls back to image
  alt: string;
  short: string;
  long: string;
  sources: { label: string; url: string }[];
  tags: string[];
  visibility: Visibility;
  ownerId: string;
  createdAt: string;
}

export interface ArtEdge {
  id: string;
  source: string; // reads as: source <type> target
  target: string;
  type: RelType;
  note: string;
  visibility: Visibility;
  ownerId: string;
  createdAt: string;
}

export interface JourneyStop {
  nodeId: string;
  note: string;
}

export interface Journey {
  id: string;
  title: string;
  description: string;
  curator: string;
  cover?: string; // node id whose image is the cover
  stops: JourneyStop[];
  visibility: Visibility;
  ownerId: string;
  createdAt: string;
}

export type ReviewKind = 'node' | 'edge' | 'journey' | 'suggestion';
export interface ReviewItem {
  id: string;
  kind: ReviewKind;
  targetId: string; // node/edge/journey id (suggestion: node id)
  submittedBy: string;
  submitterName: string;
  message?: string; // suggestion text
  status: 'pending' | 'approved' | 'rejected';
  reason?: string;
  createdAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  text: string;
  read: boolean;
  createdAt: string;
}

export interface DB {
  nodes: ArtNode[];
  edges: ArtEdge[];
  journeys: Journey[];
  review: ReviewItem[];
  notifications: Notification[];
}
