import { createRouteHandler } from "uploadthing/next";

import { ourFileRouter } from "./core";

// Exposes GET + POST at /api/uploadthing for the client SDK.
export const { GET, POST } = createRouteHandler({
  router: ourFileRouter,
});
