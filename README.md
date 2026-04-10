# Visual Knowledge Explorer

A CLI tool that turns any concept into a self-contained visual taxonomy poster — complete with background-removed product images and a museum-style framed layout you can export as PNG.

![example poster](docs/example.png)

## How it works

```
/explore <concept>
```

1. **Taxonomy** — generates 12 visually distinct variants of the concept
2. **Images** — finds a real photo for each variant via web search
3. **Background removal** — strips backgrounds locally using ONNX/RMBG-1.4 (no API key, no data leaves your machine)
4. **Poster** — renders a self-contained HTML file with a museum-style framed layout
5. **Export** — one-click PNG export from the browser

## Requirements

- Node.js 18+
- [Claude Code](https://claude.ai/code) (for the `/explore` slash command)

## Setup

```bash
git clone https://github.com/bowenbzhen/visual-knowledge-explorer.git
cd visual-knowledge-explorer
npm install
```

## Usage

Open the project in Claude Code, then run:

```
/explore types of pasta
/explore famous designer chairs since 1950
/explore freshwater fish of north america
```

The rendered poster opens automatically in your browser. Hit **Export as PNG** to save it.

### Manual pipeline

You can also run each step individually:

```bash
# 1. Write your own data file (see schema below)
# 2. Remove backgrounds
node src/bg-remove.js /tmp/vke-data.json /tmp/vke-data-nobg.json

# 3. Render
node src/render.js /tmp/vke-data-nobg.json
# → output/<concept-slug>.html
```

### Data file schema

```json
{
  "concept": "famous designer chairs since 1950",
  "category": "furniture",
  "variants": [
    { "name": "Eames Lounge Chair", "description": "One factual sentence, max 20 words." }
  ],
  "images": [
    { "index": 0, "url": "https://..." }
  ]
}
```

## Scripts

| Script | Description |
|--------|-------------|
| `node src/bg-remove.js <in.json> [out.json]` | Strip backgrounds from all image URLs, embed as base64 PNG |
| `node src/render.js <data.json>` | Render self-contained HTML poster to `output/` |

## Stack

- **Zero runtime dependencies** for the renderer — pure Node.js, single HTML file output
- **[`@imgly/background-removal-node`](https://github.com/imgly/background-removal-node)** — on-device background removal via ONNX Runtime + RMBG-1.4 model
- **[html2canvas](https://html2canvas.hertzen.com/)** — loaded on demand for PNG export
