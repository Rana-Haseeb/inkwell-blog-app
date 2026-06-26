import { createUploadthing, type FileRouter } from "uploadthing/next";
import { UploadThingError } from "uploadthing/server";

import { getCurrentUser } from "@/lib/auth-helpers";

const f = createUploadthing();

/**
 * UploadThing file router. The single `imageUploader` endpoint accepts one
 * image up to 4MB and is gated to authenticated users via the middleware.
 */
export const ourFileRouter = {
  imageUploader: f({
    image: { maxFileSize: "4MB", maxFileCount: 1 },
  })
    // Runs on the server before the upload — reject guests.
    .middleware(async () => {
      const user = await getCurrentUser();
      if (!user) {
        throw new UploadThingError("You must be signed in to upload images.");
      }
      return { userId: user.id };
    })
    // Runs on the server after the upload completes. The returned object is
    // sent back to the client's `onClientUploadComplete` callback.
    .onUploadComplete(async ({ metadata, file }) => {
      return {
        uploadedBy: metadata.userId,
        url: file.ufsUrl,
        key: file.key,
        name: file.name,
      };
    }),
} satisfies FileRouter;

export type OurFileRouter = typeof ourFileRouter;
