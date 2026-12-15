// Browser side of the entries API (see /api). Community entries live in
// Vercel Blob. Anyone can read and add; the browser that added an entry keeps
// its edit key, so it can edit that entry later.
import type { CaseStudy } from "../data/caseStudies";

const EDIT_KEYS = "archive-edit-keys";


function editKeys(): Record<string, string> {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(EDIT_KEYS) ?? "{}");
    return parsed && typeof parsed === "object"
      ? (parsed as Record<string, string>)
      : {};
  } catch {
    return {};
  }
}

/** Ids of the entries this browser added (and so can edit). */
export const ownEntryIds = () => new Set(Object.keys(editKeys()));

function rememberEditKey(id: string, key: string) {
  try {
    localStorage.setItem(EDIT_KEYS, JSON.stringify({ ...editKeys(), [id]: key }));
  } catch {
    // Private mode or full storage: the entry is saved, just not editable later.
  }
}

async function request<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const { headers, ...rest } = init;
  let response: Response;
  try {
    response = await fetch(path, {
      ...rest,
      headers: {
        ...(rest.body ? { "Content-Type": "application/json" } : {}),
        ...headers,
      },
    });
  } catch {
    throw new Error("Couldn't reach the server. Check your connection.");
  }
  const isJson = response.headers
    .get("content-type")
    ?.includes("application/json");
  const data = isJson ? await response.json() : null;
  if (!response.ok || !isJson) {
    throw new Error(
      (data as { error?: string } | null)?.error ??
        (response.status === 404
          ? "Saving only works on the live site."
          : `Request failed (${response.status}).`),
    );
  }
  return data as T;
}

/** Community entries. Resolves to [] when unavailable. */
export async function fetchRemoteStudies(): Promise<CaseStudy[]> {
  try {
    return await request<CaseStudy[]>("/api/case-studies");
  } catch {
    return [];
  }
}

/** Adds an entry, or updates one this browser added. */
export async function saveStudy(study: Partial<CaseStudy>) {
  const headers: Record<string, string> = {};
  const key = study.id ? editKeys()[study.id] : undefined;
  if (key) headers["x-edit-key"] = key;
  const { editKey, ...saved } = await request<CaseStudy & { editKey?: string }>(
    "/api/case-studies",
    { method: "POST", headers, body: JSON.stringify(study) },
  );
  if (editKey) rememberEditKey(saved.id, editKey);
  return saved as CaseStudy;
}

export async function uploadImage(file: File) {
  const name = file.name.toLowerCase().replace(/[^a-z0-9.]+/g, "-");
  try {
    // Loaded on first upload, so visitors who never edit don't download it.
    const { upload } = await import("@vercel/blob/client");
    const blob = await upload(`case-study-images/${name}`, file, {
      access: "public",
      handleUploadUrl: "/api/upload",
    });
    return blob.url;
  } catch (error) {
    throw new Error(
      `Couldn't upload ${file.name}: ${error instanceof Error ? error.message : "unknown error"}`,
    );
  }
}
