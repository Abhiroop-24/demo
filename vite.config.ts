import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { nitro } from "nitro/vite";

// Never set ssr.external or resolve.external: the Worker has no runtime module resolution, so
// the build fails. Never add compression (compressPublicAssets, vite-plugin-compression):
// hosting already compresses at the edge.
// BASE_PATH is the URL prefix the site is served under: "/" locally, "/demo/" on
// GitHub Pages (set by .github/workflows/deploy.yml). The router basepath follows it.
const base = process.env["BASE_PATH"] ?? "/";

export default defineConfig(({ command, mode }) => {
  // `npm run build:pages` (mode "pages") prerenders the page to plain files in dist/client
  // instead of building a server, for static hosting such as GitHub Pages.
  const staticExport = mode === "pages";
  return {
    base,
    server: { host: "::", port: 8080 },
    resolve: {
      tsconfigPaths: true,
      // import.meta.glob only sees resolve.alias, not tsconfig paths (src/lib/polaroids.ts uses it).
      alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
      dedupe: [
        "react",
        "react-dom",
        "react/jsx-runtime",
        "react/jsx-dev-runtime",
        "@tanstack/react-query",
        "@tanstack/query-core",
      ],
    },
    plugins: [
      tailwindcss(),
      tanstackStart({
        // Use src/server.ts (our SSR error wrapper) as the server entry; nitro builds from it.
        server: { entry: "server" },
        ...(staticExport && { prerender: { enabled: true, crawlLinks: false } }),
        importProtection: {
          behavior: "error",
          client: { files: ["**/server/**"], specifiers: ["server-only"] },
        },
      }),
      // Build-only deploy target. Defaults to Cloudflare Workers; set NITRO_PRESET
      // (e.g. "node-server", "vercel", "netlify") for another host.
      command === "build" && !staticExport && nitro({ defaultPreset: "cloudflare-module" }),
      viteReact(),
    ],
  };
});
