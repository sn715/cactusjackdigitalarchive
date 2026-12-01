// Browser side of the editor API (see /api). Case studies added on the site
// live in Vercel Blob; reads are public, writes need the editor password.
import type { CaseStudy } from "../data/caseStudies";

const PASSWORD_KEY = "archive-editor-password";

export const storedPassword = () => sessionStorage.getItem(PASSWORD_KEY);
export const forgetPassword = () => sessionStorage.removeItem(PASSWORD_KEY);

async function request<T>(
  path: string,
  init: RequestInit & { password?: string } = {},
): Promise<T> {
  const { password, headers, ...rest } = init;
  let response: Response;
  try {
    response = await fetch(path, {
      ...rest,
      headers: {
        ...(rest.body ? { "Content-Type": "application/json" } : {}),
        ...(password ? { "x-editor-password": password } : {}),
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
          ? "The editor service isn't available here. It runs on the deployed site (or `vercel dev`)."
          : `Request failed (${response.status}).`),
    );
  }
  return data as T;
}

/** Case studies added through the editor. Resolves to [] when unavailable. */
export async function fetchRemoteStudies(): Promise<CaseStudy[]> {
  try {
    return await request<CaseStudy[]>("/api/case-studies");
  } catch {
    return [];
  }
}

/** Checks a password (or, with "", whether editing is open to everyone). */
export async function unlockEditor(password: string) {
  await request("/api/auth", { method: "POST", password });
  if (password) sessionStorage.setItem(PASSWORD_KEY, password);
}

export const saveStudy = (study: Partial<CaseStudy>, password: string) =>
  request<CaseStudy>("/api/case-studies", {
    method: "POST",
    password,
    body: JSON.stringify(study),
  });

export const deleteStudy = (id: string, password: string) =>
  request(`/api/case-studies?id=${encodeURIComponent(id)}`, {
    method: "DELETE",
    password,
  });

export async function uploadImage(file: File, password: string) {
  const name = file.name.toLowerCase().replace(/[^a-z0-9.]+/g, "-");
  try {
    // Loaded on first upload, so visitors who never edit don't download it.
    const { upload } = await import("@vercel/blob/client");
    const blob = await upload(`case-study-images/${name}`, file, {
      access: "public",
      handleUploadUrl: "/api/upload",
      clientPayload: password,
    });
    return blob.url;
  } catch (error) {
    throw new Error(
      `Couldn't upload ${file.name}: ${error instanceof Error ? error.message : "unknown error"}`,
    );
  }
}
