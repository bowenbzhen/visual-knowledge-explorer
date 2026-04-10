#!/usr/bin/env node
/**
 * Visual Knowledge Explorer — HTML renderer
 * Zero dependencies. Reads JSON from a file path (argv[2]) or stdin.
 * Writes output/<slug>.html and prints the path.
 *
 * Input JSON shape:
 *   {
 *     concept: string,
 *     category: string,
 *     variants: Array<{ name: string, description: string }>,
 *     images: Array<{ index: number, url: string | null }>
 *   }
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

// ── Read input ────────────────────────────────────────────────────────────────

const src = process.argv[2];
const raw = src
  ? readFileSync(src, "utf-8")
  : readFileSync("/dev/stdin", "utf-8");

const data = JSON.parse(raw);
const { concept, category, variants, images = [] } = data;

// ── Helpers ──────────────────────────────────────────────────────────────────

function esc(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function slug(s) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

// Muted hues for placeholder tiles on a white background
const HUES = [220, 160, 30, 300, 10, 190, 45, 270, 0, 120, 200, 320];

function placeholderSvg(name, index) {
  const hue = HUES[index % HUES.length];
  const bg  = `hsl(${hue},18%,91%)`;
  const fg  = `hsl(${hue},22%,58%)`;
  const initials = name.split(/\s+/).map(w => w[0] ?? "").join("").slice(0, 2).toUpperCase();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">`
    + `<rect width="400" height="300" fill="${bg}"/>`
    + `<text x="200" y="160" font-family="system-ui,sans-serif" font-size="96" font-weight="500"`
    + ` fill="${fg}" text-anchor="middle" dominant-baseline="middle">${initials}</text>`
    + `</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

// ── Render ───────────────────────────────────────────────────────────────────

const imageMap = new Map(images.map(img => [img.index, img.url]));
const count = variants.length;
const cols = count <= 6 ? 3 : 4;
const date = new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });

const cards = variants.map((v, i) => {
  const url = imageMap.get(i);
  const imgSrc = url ?? placeholderSvg(v.name, i);
  const isExternal = url != null;

  return `
    <article class="card">
      <div class="card-img">
        <img src="${esc(imgSrc)}" alt="${esc(v.name)}" loading="lazy"${isExternal ? ' referrerpolicy="no-referrer"' : ""}>
      </div>
      <h3 class="card-name">${esc(v.name)}</h3>
      <p class="card-desc">${esc(v.description)}</p>
    </article>`;
}).join("\n");

const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(concept)}</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

    /* ── Gallery wall ── */
    body {
      background: #c8c4bb;
      color: #1a1a1a;
      font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 56px 40px 72px;
    }

    /* ── Frame ── */
    #frame {
      background: #fff;
      width: 100%;
      max-width: 1280px;
      position: relative;
      /* layered shadow simulates depth + glass */
      box-shadow:
        0 1px 1px rgba(0,0,0,0.08),
        0 3px 8px rgba(0,0,0,0.10),
        0 12px 32px rgba(0,0,0,0.13),
        0 32px 80px rgba(0,0,0,0.10);
    }

    /* ── Mat board — weighted bottom (museum standard) ── */
    .mat {
      padding: 64px 80px 96px;
      position: relative;
    }

    /* ── Poster title ── */
    .poster-head {
      text-align: center;
      margin-bottom: 56px;
    }

    .eyebrow {
      font-size: 10px;
      font-weight: 500;
      letter-spacing: 0.24em;
      text-transform: uppercase;
      color: #aaa;
      margin-bottom: 18px;
    }

    .poster-title {
      font-size: clamp(2.2rem, 5vw, 4rem);
      font-weight: 300;
      letter-spacing: -0.02em;
      line-height: 1.06;
      color: #1a1a1a;
      margin-bottom: 22px;
    }

    .poster-rule {
      width: 32px;
      height: 1px;
      background: #d0d0d0;
      margin: 0 auto;
    }

    /* ── Grid ── */
    .grid {
      display: grid;
      grid-template-columns: repeat(var(--cols, 4), 1fr);
      gap: 44px 28px;
    }

    /* ── Card ── */
    .card { display: flex; flex-direction: column; }

    .card-img {
      aspect-ratio: 4 / 3;
      overflow: hidden;
      background: #fff;
      margin-bottom: 13px;
      flex-shrink: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 12px;
    }

    .card-img img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      display: block;
      transition: transform 0.5s ease;
    }

    .card:hover .card-img img { transform: scale(1.04); }

    .card-name {
      font-size: 12.5px;
      font-weight: 600;
      letter-spacing: 0.005em;
      color: #1a1a1a;
      margin-bottom: 5px;
    }

    .card-desc {
      font-size: 11px;
      color: #999;
      line-height: 1.6;
      font-weight: 400;
    }

    /* ── Colophon ── */
    .colophon {
      text-align: center;
      margin-top: 64px;
      font-size: 9px;
      letter-spacing: 0.2em;
      text-transform: uppercase;
      color: #ccc;
    }

    /* ── Export button ── */
    .controls {
      margin-top: 28px;
      display: flex;
      justify-content: center;
    }

    .btn-export {
      appearance: none;
      background: transparent;
      border: 1px solid rgba(255,255,255,0.38);
      color: rgba(255,255,255,0.70);
      font-family: inherit;
      font-size: 10px;
      font-weight: 500;
      letter-spacing: 0.2em;
      text-transform: uppercase;
      padding: 10px 24px;
      cursor: pointer;
      transition: background 0.18s, color 0.18s, border-color 0.18s;
    }

    .btn-export:hover {
      background: rgba(255,255,255,0.13);
      color: #fff;
      border-color: rgba(255,255,255,0.60);
    }

    .btn-export:active { opacity: 0.65; }

    .btn-export[disabled] {
      opacity: 0.45;
      cursor: wait;
      pointer-events: none;
    }

    /* ── Responsive ── */
    @media (max-width: 1024px) {
      .grid { --cols: 3; }
      .mat { padding: 52px 60px 76px; }
    }
    @media (max-width: 680px) {
      .grid { --cols: 2; gap: 32px 20px; }
      .mat { padding: 36px 36px 52px; }
      body { padding: 36px 20px 52px; }
    }
    @media (max-width: 400px) { .grid { --cols: 1; } }

    /* ── Print ── */
    @media print {
      body { background: #fff; padding: 0; display: block; }
      #frame { box-shadow: none; max-width: none; }
      .controls { display: none; }
      .card { break-inside: avoid; }
      .card:hover .card-img img { transform: none; }
      @page { margin: 0; }
    }
  </style>
</head>
<body>

<div id="frame">
  <div class="mat">

    <div class="poster-head">
      <p class="eyebrow">${esc(category)}</p>
      <h1 class="poster-title">${esc(concept)}</h1>
      <div class="poster-rule"></div>
    </div>

    <div class="grid" style="--cols: ${cols}">
    ${cards}
    </div>

    <p class="colophon">${date}</p>

  </div>
</div>

<div class="controls">
  <button class="btn-export" id="btnExport" onclick="exportPNG()">Export as PNG</button>
</div>

<script>
  async function exportPNG() {
    const btn = document.getElementById('btnExport');
    btn.setAttribute('disabled', '');
    btn.textContent = 'Rendering\u2026';

    try {
      if (!window.html2canvas) {
        await new Promise((ok, fail) => {
          const s = document.createElement('script');
          s.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
          s.onload = ok;
          s.onerror = () => fail(new Error('Could not load html2canvas'));
          document.head.appendChild(s);
        });
      }

      const canvas = await html2canvas(document.getElementById('frame'), {
        scale: 2,
        backgroundColor: '#ffffff',
        useCORS: true,
        allowTaint: false,
        logging: false,
      });

      const a = document.createElement('a');
      a.download = '${slug(concept)}.png';
      a.href = canvas.toDataURL('image/png');
      a.click();
    } catch (err) {
      alert('Export failed: ' + err.message);
    } finally {
      btn.removeAttribute('disabled');
      btn.textContent = 'Export as PNG';
    }
  }
</script>

</body>
</html>`;

// ── Write output ──────────────────────────────────────────────────────────────

const outDir = join(process.cwd(), "output");
mkdirSync(outDir, { recursive: true });
const outPath = join(outDir, `${slug(concept)}.html`);
writeFileSync(outPath, html, "utf-8");
console.log(outPath);
