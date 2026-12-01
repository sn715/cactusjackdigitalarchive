// /api/case-studies — case studies added through the site's editor.
//
// Each case study is a JSON blob at case-studies/<id>/<random>.json. Saving
// writes a new blob (so CDN caches never serve a stale copy) and removes the
// older ones; reading takes the newest blob in each folder.
//
//   GET                     → every added case study (public)
//   POST   { …caseStudy }   → create, or update when `id` is given (editor)
//   DELETE ?id=<id>         → remove a case study and its images (editor)
import { del, list, put, type ListBlobResultBlob } from "@vercel/blob";
import {
  HttpError,
  IMAGE_PREFIX,
  STUDY_PREFIX,
  errorResponse,
  isValidId,
  json,
  passwordFrom,
  requireEditor,
  sanitizeStudy,
  type StoredCaseStudy,
} from "./_shared.js";

// Guards against runaway additions while editing is open to everyone.
const MAX_STUDIES = 60;

async function listAll(prefix: string) {
  const blobs: ListBlobResultBlob[] = [];
  let cursor: string | undefined;
  do {
    const page = await list({ prefix, cursor, limit: 1000 });
    blobs.push(...page.blobs);
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return blobs;
}

/** Newest blob per case-study folder, keyed by id. */
async function latestBlobs() {
  const latest = new Map<string, ListBlobResultBlob>();
  for (const blob of await listAll(STUDY_PREFIX)) {
    const id = blob.pathname.slice(STUDY_PREFIX.length).split("/")[0];
    const current = latest.get(id);
    if (!current || blob.uploadedAt > current.uploadedAt) latest.set(id, blob);
  }
  return latest;
}

async function readStudy(blob: ListBlobResultBlob) {
  const response = await fetch(blob.url);
  if (!response.ok) throw new Error(`Couldn't read ${blob.pathname}`);
  return (await response.json()) as StoredCaseStudy;
}

const imagesOf = (study: StoredCaseStudy) => [
  study.cover,
  ...study.steps.flatMap((step) => step.images),
];

export async function GET() {
  try {
    const blobs = [...(await latestBlobs()).values()];
    const studies = await Promise.all(blobs.map(readStudy));
    studies.sort((a, b) => a.id.localeCompare(b.id));
    return json(studies);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    requireEditor(passwordFrom(request));
    const body = (await request.json()) as Record<string, unknown>;

    let previous: StoredCaseStudy | undefined;
    if (body.id !== undefined) {
      if (!isValidId(body.id)) throw new HttpError(400, "Invalid id.");
      const blob = (await latestBlobs()).get(body.id);
      if (!blob) throw new HttpError(404, "That case study no longer exists.");
      previous = await readStudy(blob);
    }

    if (!previous && (await latestBlobs()).size >= MAX_STUDIES) {
      throw new HttpError(429, `The archive is full (${MAX_STUDIES} added case studies).`);
    }

    const study = sanitizeStudy(body, previous?.id);
    await put(`${STUDY_PREFIX}${study.id}/data.json`, JSON.stringify(study), {
      access: "public",
      addRandomSuffix: true,
      contentType: "application/json",
    });

    // Drop older versions, and images the new version no longer uses.
    const folder = `${STUDY_PREFIX}${study.id}/`;
    const versions = await listAll(folder);
    const newest = versions.reduce((a, b) => (a.uploadedAt > b.uploadedAt ? a : b));
    const stale = versions.filter((blob) => blob !== newest).map((blob) => blob.url);
    if (previous) {
      const kept = new Set(imagesOf(study));
      stale.push(...imagesOf(previous).filter((url) => !kept.has(url)));
    }
    if (stale.length) await del(stale);

    return json(study, previous ? 200 : 201);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: Request) {
  try {
    requireEditor(passwordFrom(request));
    const id = new URL(request.url).searchParams.get("id");
    if (!isValidId(id)) throw new HttpError(400, "Invalid id.");

    const versions = await listAll(`${STUDY_PREFIX}${id}/`);
    if (versions.length === 0) throw new HttpError(404, "Not found.");
    const newest = versions.reduce((a, b) => (a.uploadedAt > b.uploadedAt ? a : b));
    const images = imagesOf(await readStudy(newest)).filter((url) =>
      new URL(url).pathname.startsWith(`/${IMAGE_PREFIX}`),
    );
    await del([...versions.map((blob) => blob.url), ...images]);
    return json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
