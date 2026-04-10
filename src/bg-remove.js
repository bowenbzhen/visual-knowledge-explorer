#!/usr/bin/env node
/**
 * bg-remove.js — strip backgrounds from image URLs using @imgly/background-removal-node
 *
 * Usage:
 *   node src/bg-remove.js /tmp/vke-data.json            # overwrites images[] in-place
 *   node src/bg-remove.js /tmp/vke-data.json out.json   # writes to a new file
 *
 * Reads the "images" array from the data file, fetches each non-null URL,
 * removes the background, and replaces the URL with a base64 PNG data URI.
 * Null entries are left as null.
 */

import { removeBackground } from "@imgly/background-removal-node";
import { readFileSync, writeFileSync } from "node:fs";

const [,, src, dest] = process.argv;

if (!src) {
  console.error("Usage: node src/bg-remove.js <data.json> [out.json]");
  process.exit(1);
}

const data = JSON.parse(readFileSync(src, "utf-8"));
const images = data.images ?? [];
const total = images.filter(img => img.url !== null).length;

console.error(`Processing ${total} image(s)…`);

let done = 0;
const updated = await Promise.all(
  images.map(async (img) => {
    if (img.url === null) return img;

    try {
      const blob = await removeBackground(img.url);
      const buffer = Buffer.from(await blob.arrayBuffer());
      const dataUri = `data:image/png;base64,${buffer.toString("base64")}`;
      done++;
      console.error(`  [${done}/${total}] ✓ index ${img.index}`);
      return { ...img, url: dataUri };
    } catch (err) {
      console.error(`  [${img.index}] ✗ failed — ${err.message}`);
      return img; // keep original URL on failure
    }
  })
);

const out = { ...data, images: updated };
const outPath = dest ?? src;
writeFileSync(outPath, JSON.stringify(out, null, 2), "utf-8");
console.error(`Written → ${outPath}`);
console.log(outPath);
