<div align="center">

# HTML PPT to PDF Skill

**AI Agent Skill for Exporting Local HTML Slide Decks to Crisp, Verified 16:9 PDFs**

[![CI](https://github.com/Euclid-Jie/html-ppt-to-pdf/actions/workflows/test.yml/badge.svg)](https://github.com/Euclid-Jie/html-ppt-to-pdf/actions/workflows/test.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org)
[![Python](https://img.shields.io/badge/Python-3.9%2B-3776AB?logo=python&logoColor=white)](https://www.python.org)
[![Agent Skill](https://img.shields.io/badge/Agent%20Skill-SKILL.md-blueviolet)](SKILL.md)

[简体中文](README.md) | **English**

</div>

---

Reliably export local HTML slide decks into accurately paginated **16:9 PDF** files and render page-by-page contact sheets (`contact-*.png`) for visual QA.

### Why This Exists

Chromium's built-in print-to-PDF frequently breaks on HTML presentation decks in three ways—this skill fixes all of them:

1. **Single-page truncation**: `.deck { height: 100vh; overflow: hidden }` collapses multi-slide decks into page 1 only.
2. **Right & bottom clipping**: Printing a `1920×1080` slide canvas directly to a `13.333333×7.5 in` PDF page causes CSS-pixel scaling mismatches that clip edges.
3. **Ghost / duplicate slide counts**: Editor or overview modes clone `.slide` nodes at runtime, causing wrong page counts.

---

## Scope

- Local `.html` slide decks structured as `.deck > .slide`.
- 16:9 aspect ratio, defaulting to a `1920×1080` canvas (configurable via `--width` / `--height`, e.g., `1280×720`).
- Not intended for `.pptx` conversion or generic long-scroll web pages.

---

## Installation

### Via Skills CLI (Recommended)

```bash
npx skills add https://github.com/Euclid-Jie/html-ppt-to-pdf
```

### Manual Clone

```bash
# Codex
git clone https://github.com/Euclid-Jie/html-ppt-to-pdf ~/.codex/skills/html-ppt-to-pdf

# WorkBuddy
git clone https://github.com/Euclid-Jie/html-ppt-to-pdf ~/.workbuddy/skills/html-ppt-to-pdf
```

---

## Prerequisites

- **Node.js 20+** and **Playwright** (auto-discovers an agent's bundled Playwright when available)
- **Chrome**, **Edge**, or Playwright Chromium
- **Python 3.9+** with `pypdf`, `Pillow`, and Poppler's `pdftoppm`

```bash
npm install
python -m pip install -r requirements.txt
npx playwright install chromium   # usually optional if Chrome or Edge is already installed
```

---

## Usage

### Invoke via an AI Agent

```text
Use $html-ppt-to-pdf to export this HTML slide deck to PDF and inspect every page for clipping.
```

### Run Standalone Scripts

```bash
# Export 1920x1080 deck
node scripts/export_html_ppt_to_pdf.mjs input.html output.pdf

# Verify page count, dimensions, extracted text & render visual QA contact sheets
python scripts/verify_pdf.py output.pdf --expected-pages 10 --render-dir tmp/pdf-qa

# Custom 1280x720 canvas
node scripts/export_html_ppt_to_pdf.mjs input.html output.pdf --width 1280 --height 720
```

Inspect the generated `contact-*.png` sheets before final delivery—structural checks complement, but do not replace, visual verification.

---

## Development & CI

```bash
node --check scripts/export_html_ppt_to_pdf.mjs
python -m py_compile scripts/verify_pdf.py
node scripts/export_html_ppt_to_pdf.mjs tests/fixtures/two-slide.html tmp/test.pdf
python scripts/verify_pdf.py tmp/test.pdf --expected-pages 2 --render-dir tmp/qa
```

GitHub Actions ([`.github/workflows/test.yml`](.github/workflows/test.yml)) runs end-to-end Chromium export and 16:9 PDF verification on every push and pull request.

## License

[MIT](LICENSE) © 2026 WeiJie Ou
