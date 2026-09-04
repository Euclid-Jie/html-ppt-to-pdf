#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);

function usage(message) {
  if (message) console.error(message);
  console.error(
    "Usage: node export_html_ppt_to_pdf.mjs <input.html> <output.pdf> " +
      "[--width 1920] [--height 1080] [--browser <executable>]"
  );
  process.exit(2);
}

function parseArgs(argv) {
  if (argv.length < 2) usage();
  const options = {
    inputPath: path.resolve(argv[0]),
    outputPath: path.resolve(argv[1]),
    width: 1920,
    height: 1080,
    browserPath: null,
  };

  for (let index = 2; index < argv.length; index += 1) {
    const key = argv[index];
    const value = argv[index + 1];
    if (!value) usage(`Missing value for ${key}`);
    if (key === "--width") options.width = Number(value);
    else if (key === "--height") options.height = Number(value);
    else if (key === "--browser") options.browserPath = path.resolve(value);
    else usage(`Unknown option: ${key}`);
    index += 1;
  }

  if (!Number.isInteger(options.width) || !Number.isInteger(options.height)) {
    usage("Width and height must be integers.");
  }
  if (options.width < 640 || options.height < 360) {
    usage("Width and height are too small for a slide canvas.");
  }
  if (Math.abs(options.width / options.height - 16 / 9) > 0.01) {
    usage("This exporter supports 16:9 decks only. Pass the deck's 16:9 canvas size.");
  }
  return options;
}

function loadPlaywright() {
  const candidates = ["playwright"];
  candidates.push(
    path.resolve(path.dirname(process.execPath), "..", "node_modules", "playwright")
  );

  if (process.env.NODE_PATH) {
    for (const root of process.env.NODE_PATH.split(path.delimiter)) {
      if (root) candidates.push(path.join(root, "playwright"));
    }
  }

  for (const candidate of candidates) {
    try {
      return require(candidate);
    } catch (error) {
      if (error?.code !== "MODULE_NOT_FOUND") throw error;
    }
  }
  throw new Error(
    "Playwright was not found. Run this script with the bundled workspace Node.js " +
      "or set NODE_PATH to a node_modules directory containing playwright."
  );
}

function findBrowser(chromium, requestedPath) {
  const candidates = [
    requestedPath,
    chromium.executablePath(),
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  ].filter(Boolean);

  const found = candidates.find((candidate) => fs.existsSync(candidate));
  if (!found) {
    throw new Error("No Chromium browser executable was found. Pass --browser <path>.");
  }
  return found;
}

const options = parseArgs(process.argv.slice(2));
if (!fs.existsSync(options.inputPath)) {
  throw new Error(`Input HTML does not exist: ${options.inputPath}`);
}
if (path.extname(options.inputPath).toLowerCase() !== ".html") {
  throw new Error("Input must be an .html file.");
}

const { chromium } = loadPlaywright();
const browserPath = findBrowser(chromium, options.browserPath);
const browser = await chromium.launch({ executablePath: browserPath, headless: true });

try {
  const page = await browser.newPage({
    viewport: { width: options.width, height: options.height },
  });
  await page.goto(pathToFileURL(options.inputPath).href, {
    waitUntil: "load",
    timeout: 60_000,
  });

  await page.evaluate(async () => {
    const timeout = new Promise((resolve) => setTimeout(resolve, 15_000));
    const images = Promise.all(
      Array.from(document.images, (image) => {
        if (image.complete) return Promise.resolve();
        return new Promise((resolve) => {
          image.addEventListener("load", resolve, { once: true });
          image.addEventListener("error", resolve, { once: true });
        });
      })
    );
    await Promise.race([Promise.all([document.fonts.ready, images]), timeout]);
  });

  const slideCount = await page.locator(".deck > .slide").count();
  if (slideCount === 0) {
    throw new Error("No .slide elements found; this does not look like a supported HTML deck.");
  }

  await page.evaluate(() => {
    const slides = Array.from(document.querySelectorAll(".deck > .slide"));
    for (const slide of slides) {
      slide.classList.add("is-active");
      slide.classList.remove("is-prev");
    }
    slides.at(-1)?.classList.add("__pdf_last_slide");
  });
  await page.emulateMedia({ media: "print" });
  await page.addStyleTag({
    content: `
      @media print {
        html, body {
          width: 100% !important;
          height: auto !important;
          margin: 0 !important;
          overflow: visible !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        .deck {
          position: relative !important;
          width: 100% !important;
          height: auto !important;
          overflow: visible !important;
        }
        .deck > .slide {
          position: relative !important;
          inset: auto !important;
          display: flex !important;
          width: 100vw !important;
          height: 100vh !important;
          box-sizing: border-box !important;
          opacity: 1 !important;
          pointer-events: auto !important;
          transform: none !important;
          transition: none !important;
          break-after: page !important;
          page-break-after: always !important;
        }
        .deck > .slide.__pdf_last_slide {
          break-after: auto !important;
          page-break-after: auto !important;
        }
        .notes, .notes-overlay, .overview, .progress-bar {
          display: none !important;
        }
      }
    `,
  });

  fs.mkdirSync(path.dirname(options.outputPath), { recursive: true });
  const scale = 1280 / options.width;
  await page.pdf({
    path: options.outputPath,
    width: "13.333333in",
    height: "7.5in",
    scale,
    printBackground: true,
    displayHeaderFooter: false,
    margin: { top: "0", right: "0", bottom: "0", left: "0" },
    preferCSSPageSize: false,
  });

  console.log(
    JSON.stringify({
      input: options.inputPath,
      output: options.outputPath,
      slides: slideCount,
      canvas: `${options.width}x${options.height}`,
      scale,
      bytes: fs.statSync(options.outputPath).size,
    })
  );
} finally {
  await browser.close();
}
