#!/usr/bin/env node
/**
 * Clear the sample entries and leave a single draft entry behind.
 *
 * Run once, right after forking, so the journal starts empty:
 *
 *   npm run content:init
 *
 * `content/journal/` belongs to the fork owner. This script only touches that
 * directory; `content/pages/` and `public/images/journal/` are left alone.
 * It is intentionally not destructive elsewhere: no other path is removed.
 */
import { mkdir, readdir, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const journalDir = join(root, "content", "journal");

const firstEntry = `---
title: "Hello, journal"
description: "The first entry: a placeholder to replace."
date: "${new Date().toISOString().slice(0, 10)}"
draft: true
featured: false
tags: []
---

Write the first entry here. It is a draft, so it stays off the site until
\`draft\` is set to \`false\` in the frontmatter (or in Pages CMS).
`;

const entries = (await readdir(journalDir, { withFileTypes: true }).catch(
  () => [],
)).filter((entry) => entry.isFile() && /\.(md|mdx)$/i.test(entry.name));

if (entries.length === 0) {
  console.log("content/journal/ is already empty.");
}

for (const entry of entries) {
  await rm(join(journalDir, entry.name), { force: true });
  console.log(`removed content/journal/${entry.name}`);
}

await mkdir(journalDir, { recursive: true });
await writeFile(join(journalDir, "hello-journal.md"), firstEntry, "utf8");
console.log("wrote content/journal/hello-journal.md (draft)");
console.log(
  "\nNext: edit src/site.config.ts, then commit this reset as your own first commit.",
);
