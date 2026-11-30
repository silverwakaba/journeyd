import rss from "@astrojs/rss";
import type { APIContext } from "astro";

import { SITE } from "../config";
import { getEntries, getExcerpt } from "../utils/posts";

export async function GET(context: APIContext) {
  const posts = await getEntries();
  const site = context.site ?? new URL(SITE.url);

  return rss({
    title: SITE.title,
    description: SITE.description,
    site,
    trailingSlash: false,
    items: posts.map((post) => ({
      title: post.data.title,
      description: getExcerpt(post, 300),
      pubDate: post.data.date,
      link: `/journal/${post.id}/`,
    })),
    customData: `<language>${SITE.lang}</language>`,
  });
}
