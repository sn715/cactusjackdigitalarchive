// POST /api/auth — checks the editor password before the editor opens.
import { errorResponse, json, passwordFrom, requireEditor } from "./_shared.js";

export async function POST(request: Request) {
  try {
    requireEditor(passwordFrom(request));
    return json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
