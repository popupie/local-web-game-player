import { fileURLToPath } from "node:url";

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The Kirikiri/KAG3 export boots only in a cross-origin isolated document
// (SharedArrayBuffer + OPFS). The game is served inside an iframe, so the
// top-level app page must carry the same isolation headers for the iframe’s
// document to be cross-origin isolated. All app assets are same-origin, so
// COEP require-corp does not block anything. The player service worker also
// supplies these on application navigations for static hosts.
const crossOriginIsolationHeaders = {
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Embedder-Policy": "require-corp",
};

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL(".", import.meta.url)),
    },
  },
  build: {
    target: "es2022",
  },
  server: {
    headers: {
      "Service-Worker-Allowed": "/",
      ...crossOriginIsolationHeaders,
    },
  },
  preview: {
    headers: {
      ...crossOriginIsolationHeaders,
    },
  },
});
