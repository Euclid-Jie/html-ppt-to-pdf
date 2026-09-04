#!/usr/bin/env python3

import argparse
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

try:
    from PIL import Image, ImageDraw
    from pypdf import PdfReader
except ImportError as error:
    raise SystemExit(
        "Missing Python dependency. Use the bundled workspace Python with Pillow and pypdf."
    ) from error


def natural_page_number(path: Path) -> int:
    match = re.search(r"-(\d+)\.png$", path.name)
    return int(match.group(1)) if match else -1


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Check a 16:9 PDF and render contact sheets for visual review."
    )
    parser.add_argument("pdf", type=Path)
    parser.add_argument("--expected-pages", type=int)
    parser.add_argument("--render-dir", type=Path)
    parser.add_argument("--pdftoppm", type=Path)
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    pdf_path = args.pdf.resolve()
    if not pdf_path.is_file():
        raise SystemExit(f"PDF does not exist: {pdf_path}")

    reader = PdfReader(pdf_path)
    page_count = len(reader.pages)
    if args.expected_pages is not None and page_count != args.expected_pages:
        raise SystemExit(
            f"Page count mismatch: PDF has {page_count}, expected {args.expected_pages}."
        )

    sizes = [
        (float(page.mediabox.width), float(page.mediabox.height))
        for page in reader.pages
    ]
    unique_sizes = sorted(set(sizes))
    if len(unique_sizes) != 1:
        raise SystemExit(f"Pages do not share one size: {unique_sizes}")
    width, height = unique_sizes[0]
    if abs(width / height - 16 / 9) > 0.001:
        raise SystemExit(f"PDF is not 16:9: {width} x {height} points")

    render_dir = (
        args.render_dir.resolve()
        if args.render_dir
        else Path.cwd() / "tmp" / "pdf-qa" / pdf_path.stem
    )
    render_dir.mkdir(parents=True, exist_ok=True)
    for pattern in ("page-*.png", "contact-*.png"):
        for old_file in render_dir.glob(pattern):
            old_file.unlink()

    pdftoppm = str(args.pdftoppm) if args.pdftoppm else shutil.which("pdftoppm")
    if not pdftoppm:
        raise SystemExit("pdftoppm was not found. Use bundled Poppler or pass --pdftoppm.")

    subprocess.run(
        [pdftoppm, "-png", "-r", "96", str(pdf_path), str(render_dir / "page")],
        check=True,
    )
    page_images = sorted(render_dir.glob("page-*.png"), key=natural_page_number)
    if len(page_images) != page_count:
        raise SystemExit(
            f"Rendered {len(page_images)} PNG files for a {page_count}-page PDF."
        )

    contact_sheets = []
    thumb_size = (800, 450)
    columns, rows = 2, 3
    for start in range(0, page_count, columns * rows):
        chunk = page_images[start : start + columns * rows]
        sheet = Image.new(
            "RGB", (thumb_size[0] * columns, thumb_size[1] * rows), "#d9dde5"
        )
        draw = ImageDraw.Draw(sheet)
        for slot in range(columns * rows):
            x = (slot % columns) * thumb_size[0]
            y = (slot // columns) * thumb_size[1]
            if slot >= len(chunk):
                draw.text((x + 24, y + 24), "unused", fill="#6b7280")
                continue
            page_number = start + slot + 1
            with Image.open(chunk[slot]) as source:
                image = source.convert("RGB").resize(
                    thumb_size, Image.Resampling.LANCZOS
                )
            sheet.paste(image, (x, y))
            draw.rectangle((x + 8, y + 8, x + 54, y + 34), fill="#ffffff")
            draw.text((x + 18, y + 13), str(page_number), fill="#111111")

        last_page = start + len(chunk)
        contact_path = render_dir / f"contact-{start + 1:03d}-{last_page:03d}.png"
        sheet.save(contact_path)
        contact_sheets.append(str(contact_path))

    text_characters = [len((page.extract_text() or "").strip()) for page in reader.pages]
    print(
        json.dumps(
            {
                "pdf": str(pdf_path),
                "pages": page_count,
                "page_size_points": [width, height],
                "rendered_pages": len(page_images),
                "text_characters": text_characters,
                "contact_sheets": contact_sheets,
            },
            ensure_ascii=False,
        )
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
