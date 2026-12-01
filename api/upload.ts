// POST /api/upload — issues tokens so the editor uploads images straight to
// Vercel Blob (no function body-size limit). The editor password travels as
// the client payload and is checked before any token is issued.
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import {
  HttpError,
  IMAGE_PREFIX,
  errorResponse,
  json,
  requireEditor,
} from "./_shared.js";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as HandleUploadBody;
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        requireEditor(clientPayload);
        if (!pathname.startsWith(IMAGE_PREFIX)) {
          throw new HttpError(400, "Uploads must go to the image folder.");
        }
        return {
          allowedContentTypes: [
            "image/jpeg",
            "image/png",
            "image/webp",
            "image/gif",
            "image/avif",
          ],
          maximumSizeInBytes: 15 * 1024 * 1024,
          addRandomSuffix: true,
        };
      },
      // No onUploadCompleted: the editor saves image URLs with the study.
    });
    return json(result);
  } catch (error) {
    return errorResponse(error);
  }
}
