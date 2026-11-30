import type { APIContext } from "astro";

export function GET({ site }: APIContext) {
  const base = site ?? new URL("https://example.com");
  return new Response(
    `User-agent: *\nAllow: /\n\nSitemap: ${new URL("sitemap-index.xml", base).href}\n`,
  );
}
