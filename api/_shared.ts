// Shared helpers for the editor API. Files starting with "_" are not routes.
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

export const STUDY_PREFIX = "case-studies/";
export const IMAGE_PREFIX = "case-study-images/";

// Must match the archive index in src/App.tsx so filters work.
const YEARS = { min: 2017, max: 2026 };
const DISCIPLINES = [
  "MUSIC",
  "FASHION",
  "LIVE",
  "VISUALS",
  "COLLABORATIONS",
  "EDITORIAL",
  "LECTURES",
];
const ARTISTS = ["TRAVIS SCOTT", "DON TOLIVER", "JACKBOYS"];

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export const json = (data: unknown, status = 200) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });

export const errorResponse = (error: unknown) => {
  if (error instanceof HttpError) {
    return json({ error: error.message }, error.status);
  }
  console.error(error);
  return json({ error: "Something went wrong." }, 500);
};

const digest = (value: string) => createHash("sha256").update(value).digest();

/**
 * Removing entries (and editing anyone's) needs ADMIN_PASSWORD, set on
 * Vercel. Until it's set, nobody can remove anything through the site.
 */
export function requireAdmin(password: string | null | undefined) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) {
    throw new HttpError(
      503,
      "The admin password isn't set up yet. Add ADMIN_PASSWORD in Vercel.",
    );
  }
  if (!password || !timingSafeEqual(digest(password), digest(expected))) {
    throw new HttpError(401, "Wrong admin password.");
  }
}

export const adminPasswordFrom = (request: Request) =>
  request.headers.get("x-admin-password");

export const isAdmin = (request: Request) => {
  try {
    requireAdmin(adminPasswordFrom(request));
    return true;
  } catch {
    return false;
  }
};

// Whoever adds an entry gets a secret edit key (kept in their browser). Only
// its hash is stored, so the public data never reveals it.
export const newEditKey = () => randomBytes(24).toString("base64url");
export const hashEditKey = (key: string) => digest(key).toString("hex");

export function ownsStudy(request: Request, study: StoredCaseStudy) {
  const key = request.headers.get("x-edit-key");
  if (!key || !study.editKeyHash) return false;
  const expected = Buffer.from(study.editKeyHash, "hex");
  const given = digest(key);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

/** What the public API returns: everything except the edit-key hash. */
export const publicStudy = ({ editKeyHash: _hidden, ...study }: StoredCaseStudy) =>
  study;

// ---------------------------------------------------------------- validation

type Link = { label: string; url?: string; note?: string };

export type StoredCaseStudy = {
  id: string;
  tileId: string;
  title: string;
  kind: string;
  years: number[];
  discipline: string;
  /** "" when the entry isn't tied to one of the index's artists. */
  artist: string;
  /** Who added it, shown as "By …" on the entry. */
  contributor: { name: string; url?: string };
  cover: string;
  coverAspect: number;
  steps: {
    title: string;
    lesson: string;
    paragraphs: string[];
    cite: string[];
    learn: Link[];
    images: string[];
  }[];
  sources: Record<string, Link>;
  sourceList: string[];
  updatedAt: string;
  /** sha256 of the contributor's edit key (never sent to browsers). */
  editKeyHash?: string;
};

const fail = (message: string): never => {
  throw new HttpError(400, message);
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function text(value: unknown, field: string, max: number, required = true) {
  if (value === undefined || value === null || value === "") {
    if (required) fail(`${field} is required.`);
    return "";
  }
  if (typeof value !== "string") fail(`${field} must be text.`);
  const trimmed = (value as string).trim();
  if (required && !trimmed) fail(`${field} is required.`);
  if (trimmed.length > max) fail(`${field} is too long (max ${max} characters).`);
  return trimmed;
}

function webUrl(value: unknown, field: string) {
  const raw = text(value, field, 2000);
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return fail(`${field} isn't a valid URL.`);
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    fail(`${field} must start with http:// or https://.`);
  }
  return url.toString();
}

/** Images must live in this project's Blob store. */
function imageUrl(value: unknown, field: string) {
  const url = new URL(webUrl(value, field));
  if (
    url.protocol !== "https:" ||
    !url.hostname.endsWith(".public.blob.vercel-storage.com") ||
    !url.pathname.startsWith(`/${IMAGE_PREFIX}`)
  ) {
    fail(`${field} must be an image uploaded through the editor.`);
  }
  return url.toString();
}

function link(value: unknown, field: string): Link {
  if (!isRecord(value)) return fail(`${field} is malformed.`);
  const result: Link = { label: text(value.label, `${field} label`, 200) };
  if (value.url) result.url = webUrl(value.url, `${field} URL`);
  const note = text(value.note, `${field} note`, 600, false);
  if (note) result.note = note;
  return result;
}

function number(value: unknown, field: string, min: number, max: number) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    fail(`${field} must be a number.`);
  }
  return Math.min(max, Math.max(min, value as number));
}

const slug = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "entry";

export const isValidId = (id: unknown): id is string =>
  typeof id === "string" && /^[a-z0-9-]{1,60}$/.test(id);

/** Validates an incoming entry and returns a clean copy (without its edit
 *  key hash, which the caller adds). */
export function sanitizeStudy(input: unknown, existingId?: string): StoredCaseStudy {
  if (!isRecord(input)) fail("Expected an entry.");
  const body = input as Record<string, unknown>;

  const title = text(body.title, "Title", 120);
  const id =
    existingId ?? `${slug(title)}-${randomBytes(3).toString("hex")}`;

  const yearsInput = Array.isArray(body.years) ? body.years : [];
  const years = [...new Set(yearsInput.map((year) => Number(year)))]
    .filter((year) => Number.isInteger(year))
    .sort((a, b) => a - b);
  if (years.length === 0 || years.length > 4) fail("Add one to four years.");
  if (years.some((year) => year < YEARS.min || year > YEARS.max)) {
    fail(`Years must be between ${YEARS.min} and ${YEARS.max}.`);
  }

  const discipline = text(body.discipline, "Category", 40);
  if (!DISCIPLINES.includes(discipline)) fail("Pick a category from the list.");
  const artist = text(body.artist, "Artist", 40, false);
  if (artist && !ARTISTS.includes(artist)) fail("Pick an artist from the list.");

  const contributorInput = isRecord(body.contributor) ? body.contributor : {};
  const contributor: StoredCaseStudy["contributor"] = {
    name: text(contributorInput.name, "Your name", 80),
  };
  if (contributorInput.url) {
    contributor.url = webUrl(contributorInput.url, "Your link");
  }

  const sourcesInput = isRecord(body.sources) ? body.sources : {};
  const sourceKeys = Object.keys(sourcesInput);
  if (sourceKeys.length > 60) fail("Too many sources (max 60).");
  const sources: Record<string, Link> = {};
  for (const key of sourceKeys) {
    if (!/^[a-zA-Z0-9_-]{1,40}$/.test(key)) fail("A source key is invalid.");
    sources[key] = link(sourcesInput[key], "Source");
  }

  const stepsInput = Array.isArray(body.steps) ? body.steps : [];
  if (stepsInput.length === 0) fail("Add at least one step.");
  if (stepsInput.length > 12) fail("Too many steps (max 12).");
  const steps = stepsInput.map((rawStep, index) => {
    const label = `Step ${index + 1}`;
    if (!isRecord(rawStep)) return fail(`${label} is malformed.`);
    const paragraphs = (Array.isArray(rawStep.paragraphs) ? rawStep.paragraphs : [])
      .map((paragraph, p) => text(paragraph, `${label} paragraph ${p + 1}`, 4000))
      .slice(0, 20);
    const cite = (Array.isArray(rawStep.cite) ? rawStep.cite : []).filter(
      (key): key is string => typeof key === "string" && key in sources,
    );
    const learn = (Array.isArray(rawStep.learn) ? rawStep.learn : [])
      .slice(0, 12)
      .map((item) => link(item, `${label} Resources link`));
    const images = (Array.isArray(rawStep.images) ? rawStep.images : [])
      .slice(0, 8)
      .map((image) => imageUrl(image, `${label} image`));
    if (images.length === 0) fail(`${label} needs at least one image.`);
    return {
      title: text(rawStep.title, `${label} title`, 120),
      lesson: text(rawStep.lesson, `${label} lesson`, 160),
      paragraphs,
      cite,
      learn,
      images,
    };
  });

  const sourceList = (Array.isArray(body.sourceList) ? body.sourceList : []).filter(
    (key): key is string => typeof key === "string" && key in sources,
  );

  return {
    id,
    tileId: `u-${id}`,
    title,
    kind: text(body.kind, "Kind", 60),
    years,
    discipline,
    artist,
    contributor,
    cover: imageUrl(body.cover, "Cover image"),
    coverAspect: number(body.coverAspect, "Cover aspect", 0.4, 2.5),
    steps,
    sources,
    sourceList: sourceList.length ? sourceList : Object.keys(sources),
    updatedAt: new Date().toISOString(),
  };
}
