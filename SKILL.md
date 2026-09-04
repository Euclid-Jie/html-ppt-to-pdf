---
name: html-ppt-to-pdf
description: Export local HTML slide decks built as full-viewport .deck/.slide pages to a correctly paginated 16:9 PDF, then render and visually verify every page. Use when the user asks to convert or export an HTML PPT, deck, slideshow, or presentation to PDF. Do not use for PPTX sources or ordinary scrolling HTML documents.
---

# HTML PPT to PDF

Export the existing deck without changing its content or source HTML unless the user explicitly asks for edits. Produce one PDF, preserve backgrounds, and remove browser headers and footers.

## Before export

1. Locate the requested HTML file. If several plausible decks exist and the target is ambiguous, ask which one to use.
2. Confirm the deck uses a full-viewport slide structure such as `.deck` containing direct `.slide` children. Count only the main deck's direct slide children; editor or overview runtimes may clone `.slide` nodes elsewhere in the loaded DOM. This is the expected PDF page count.
3. Inspect the source for its intended canvas size. Default to 1920x1080 only when the deck is 16:9 and no different fixed canvas is declared.
4. Use the bundled workspace Node.js, Playwright, Python, and Poppler paths when available. If the `pdf` skill is available, read and follow it before the first PDF creation command, including its artifact-operation marker.

## Export

Run the bundled exporter:

```powershell
& <node.exe> <skill-dir>\scripts\export_html_ppt_to_pdf.mjs <input.html> <output.pdf>
```

For a 1280x720-authored deck, pass `--width 1280 --height 720`. Use `--browser <chrome-or-edge.exe>` only when automatic browser discovery fails.

The exporter handles two non-obvious print invariants:

- Presentation runtimes often set `.deck { height: 100vh; overflow: hidden }`. Printing without overriding the outer container produces only one page even if `.slide` has page breaks.
- Chromium lays a 13.333333x7.5 inch PDF page out as 1280x720 CSS pixels at scale 1. A 1920x1080 deck therefore needs scale `1280 / 1920 = 2/3`; matching only the aspect ratio still clips the right and bottom edges.

It also reveals every slide for print, waits for fonts and images, keeps backgrounds, disables browser chrome, and suppresses a trailing blank page.

## Verify

Run the verifier with the HTML slide count:

```powershell
& <python.exe> <skill-dir>\scripts\verify_pdf.py <output.pdf> --expected-pages <count> --render-dir <temporary-qa-dir>
```

Open every generated `contact-*.png` with the image viewer. Structural checks are not a substitute for visual review. Confirm:

- PDF page count equals the HTML slide count.
- Every page is 16:9 and all pages have the same size.
- No text, card, table, chart, footer, or page number is clipped or overlapping.
- Chinese glyphs and intended fonts render normally.
- Dark backgrounds and accent colors are preserved.
- There are no blank pages. Gray cells labeled `unused` in a contact sheet are layout placeholders, not PDF pages.

If the PDF has one page, inspect the outer deck container. If content is clipped, correct the declared design viewport or print scale rather than shrinking arbitrary slide elements. If fonts fall back, fix font availability or loading and export again. Loop until the latest rendered images have no visible defects.

Place the final PDF in the project's established output directory; otherwise use `output/pdf/`. Cite or link only the final PDF, not QA images or temporary scripts.
