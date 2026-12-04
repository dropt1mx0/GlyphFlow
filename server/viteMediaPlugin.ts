import type { Plugin, PreviewServer, ViteDevServer } from "vite";
import { handleResolveApi, handleStreamApi } from "./mediaResolver.ts";

function attachMediaMiddleware(
  middlewares: ViteDevServer["middlewares"] | PreviewServer["middlewares"]
): void {
  middlewares.use(async (req, res, next) => {
    const reqUrl = req.url || "";
    if (reqUrl === "/api/resolve" && req.method === "POST") {
      await handleResolveApi(req, res);
      return;
    }
    if (reqUrl.startsWith("/api/stream/")) {
      const tokenId = reqUrl.slice("/api/stream/".length).split("?")[0];
      if (tokenId) {
        await handleStreamApi(req, res, tokenId);
        return;
      }
    }
    next();
  });
}

export function glyphFlowMediaPlugin(): Plugin {
  return {
    name: "glyphflow-social-media-proxy",
    configureServer(server) {
      attachMediaMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachMediaMiddleware(server.middlewares);
    },
  };
}
