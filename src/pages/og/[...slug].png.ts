import type { APIContext } from "astro";

import { SITE } from "../../config";
import { getEntries, getExcerpt, formatDate } from "../../utils/posts";
import { renderOg } from "../../utils/og";

export async function getStaticPaths() {
  if (!SITE.features.ogImages) return [];

  const posts = await getEntries();

  const pages = posts.map((post) => ({
    params: { slug: post.id },
    props: {
      title: post.data.title,
      subtitle: getExcerpt(post, 130),
      footer: formatDate(post.data.date),
    },
  }));

  pages.push({
    params: { slug: "default" },
    props: { title: SITE.title, subtitle: SITE.description, footer: "" },
  });

  return pages;
}

export async function GET({ props }: APIContext) {
  const png = await renderOg(
    props as { title: string; subtitle?: string; footer?: string },
  );
  return new Response(png as unknown as BodyInit, {
    headers: { "Content-Type": "image/png" },
  });
}
