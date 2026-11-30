import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import { createReadStream, existsSync } from "node:fs";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { SITE } from "./src/config";

/**
 * Pagefind writes its index into `dist/pagefind` during `npm run build`, so the
 * dev server replies 404 for `/pagefind/*`. This integration serves the last
 * built index over `astro dev`, letting search run without a separate preview.
 * Nothing is served if no build has happened yet; the search page then explains
 * how to create the index.
 */
function serveBuiltPagefind() {
  let root = process.cwd();
  return {
    name: "serve-built-pagefind",
    hooks: {
      "astro:config:setup": ({ config }) => {
        root = fileURLToPath(config.root);
      },
      "astro:server:setup": ({ server }) => {
        const dir = join(root, "dist", "pagefind");
        const types = {
          ".js": "text/javascript",
          ".json": "application/json",
          ".css": "text/css",
          ".wasm": "application/wasm",
        };

        server.middlewares.use((req, res, next) => {
          const pathname = (req.url ?? "").split("?")[0];
          if (!pathname.startsWith("/pagefind/")) return next();

          // Pagefind nests fragment and index files one level deep. Anything
          // else is left to the dev server; segments may not start with a dot,
          // so `..` cannot walk out of the pagefind directory.
          const rel = pathname.slice("/pagefind/".length);
          if (
            !/^(?:[A-Za-z0-9_-][A-Za-z0-9._-]*\/)?[A-Za-z0-9_-][A-Za-z0-9._-]*$/.test(
              rel,
            )
          ) {
            return next();
          }

          const file = join(dir, rel);
          if (!existsSync(file)) return next();

          const type = types[extname(file)] ?? "application/octet-stream";
          res.setHeader("Content-Type", type);
          res.setHeader("Cache-Control", "no-store");
          createReadStream(file).pipe(res);
        });
      },
    },
  };
}

// SITE_URL (set in your host's environment) overrides `url` in src/site.config.ts.
const site = (process.env.SITE_URL ?? SITE.url).replace(/\/$/, "");
if (site.includes("example.com")) {
  console.warn(
    "\n[journeyd] Set your real address as `url` in src/site.config.ts (or the SITE_URL variable).\n" +
      "           RSS, the sitemap and social images use it.\n",
  );
}

export default defineConfig({
  site,
  output: "static",
  outDir: "./dist",
  trailingSlash: "never",
  build: {
    // Static hosts serve `/about/index.html` at `/about/` and redirect `/about`
    // to it, while the site links extensionless URLs with
    // `trailingSlash: "never"`. Writing `about.html` lets those hosts serve
    // `/about` directly, so every internal link resolves without a redirect.
    format: "file",
  },
  integrations: [
    mdx(),
    serveBuiltPagefind(),
    sitemap({
      filter: (page) =>
        !page.endsWith("/rss.xml") &&
        !page.endsWith("/404") &&
        !page.endsWith("/404/"),
      namespaces: { news: false, video: false, image: false },
      serialize(item) {
        if (item.url === `${site}/`) {
          item.priority = 1.0;
          item.changefreq = "daily";
        } else if (item.url.startsWith(`${site}/journal/`)) {
          item.priority = 0.8;
          item.changefreq = "monthly";
        } else {
          item.priority = 0.6;
          item.changefreq = "weekly";
        }
        return item;
      },
    }),
  ],
  markdown: {
    shikiConfig: {
      themes: { light: "github-light", dark: "github-dark" },
      wrap: true,
    },
  },
  vite: {
    resolve: {
      alias: {
        "@": fileURLToPath(new URL("./src", import.meta.url)),
      },
    },
  },
});
