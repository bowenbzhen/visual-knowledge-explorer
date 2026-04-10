---
description: Generate a visual taxonomy HTML page for a concept
allowed-tools: WebSearch, WebFetch, Write, Bash
---

Generate a visual taxonomy explorer for: **$ARGUMENTS**

Work through the following steps in order.

---

## Step 1 — Taxonomy

Using your knowledge, produce a taxonomy of **12 visually distinct variants** of "$ARGUMENTS". Prioritize well-known, iconic variants that look meaningfully different from each other.

Think carefully, then list each variant as you finalize it:

```
[ 1] Name — one-line description
[ 2] Name — one-line description
...
```

Then output this JSON block:

```json
{
  "concept": "<normalized concept name>",
  "category": "<broad category: food / animal / vehicle / plant / etc>",
  "variants": [
    {
      "name": "<canonical name, 1–4 words>",
      "description": "<one factual sentence, max 20 words>"
    }
  ]
}
```

---

## Step 2 — Images

For each variant, find a real photo using two requests:

**Request 1 — WebSearch**
Search for: `{variant name} {concept} photo`
Take the URL of the first result.

**Request 2 — WebFetch**
Fetch that URL with prompt: `Return only the og:image meta tag content URL, nothing else. If there is no og:image, return null.`

Use the returned URL as the image. If either request fails or returns null, record `null` for that variant.

Collect all results as an array: `[{ "index": 0, "url": "https://..." }, ...]`

---

## Step 3 — Write data file

Use the **Write tool** to write the collected data to `/tmp/vke-data.json`:

```json
{
  "concept": "...",
  "category": "...",
  "variants": [
    { "name": "...", "description": "..." }
  ],
  "images": [
    { "index": 0, "url": "https://..." },
    { "index": 1, "url": null }
  ]
}
```

---

## Step 4 — Remove backgrounds

Run the background remover with Bash:

```bash
node src/bg-remove.js /tmp/vke-data.json /tmp/vke-data-nobg.json
```

This strips backgrounds from all non-null images and writes the result (base64 PNG data URIs) to `/tmp/vke-data-nobg.json`. Images that fail are kept as-is.

---

## Step 5 — Render and open

Run the renderer with Bash:

```bash
node src/render.js /tmp/vke-data-nobg.json
```

It will print the output file path. Then open it:

```bash
open output/*.html
```

Report the output path to the user.
