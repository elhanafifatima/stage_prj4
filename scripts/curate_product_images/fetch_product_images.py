#!/usr/bin/env python3
"""
Download curated product hero images into frontend/public and backend/public.
Reads product_image_sources.json (same filenames as MongoDB / sync command).

Optional: pip install pillow -- then images are resized to max CARD_MAX_WIDTH for JPEG.
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

SCRIPT_DIR = Path(__file__).resolve().parent
REPO_ROOT = SCRIPT_DIR.parent.parent
FRONTEND_PUBLIC = REPO_ROOT / "frontend" / "public"
BACKEND_PUBLIC = REPO_ROOT / "backend" / "public"
MANIFEST = SCRIPT_DIR / "product_image_sources.json"
CARD_MAX_WIDTH = 900
JPEG_QUALITY = 88
USER_AGENT = "VisionSecurProductImageCurator/1.0 (+local dev)"


def _try_resize_jpeg(data: bytes) -> bytes:
    try:
        from io import BytesIO

        from PIL import Image
    except ImportError:
        return data
    im = Image.open(BytesIO(data))
    im = im.convert("RGB")
    w, h = im.size
    if w > CARD_MAX_WIDTH:
        nh = int(h * (CARD_MAX_WIDTH / w))
        im = im.resize((CARD_MAX_WIDTH, nh), Image.Resampling.LANCZOS)
    out = BytesIO()
    im.save(out, format="JPEG", quality=JPEG_QUALITY, optimize=True)
    return out.getvalue()


def download(url: str) -> bytes:
    req = Request(url, headers={"User-Agent": USER_AGENT})
    with urlopen(req, timeout=60) as resp:
        if resp.status != 200:
            raise HTTPError(url, resp.status, resp.reason, resp.headers, None)
        return resp.read()


def write_both(rel_file: str, data: bytes) -> None:
    for root in (FRONTEND_PUBLIC, BACKEND_PUBLIC):
        dest = (root / "images" / "products").joinpath(Path(rel_file))
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(data)


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    items = manifest.get("images", [])
    if not items:
        print("No images in manifest.", file=sys.stderr)
        return 1

    ok = 0
    for entry in items:
        rel = entry["file"]
        url = entry["url"]
        if args.dry_run:
            print(f"[dry-run] {rel} <- {url[:64]}...")
            ok += 1
            continue
        try:
            raw = download(url)
            out = _try_resize_jpeg(raw)
            write_both(rel, out)
            print(f"OK {rel} ({len(out)} bytes)")
            ok += 1
        except (HTTPError, URLError, OSError, ValueError) as e:
            print(f"FAIL {rel}: {e}", file=sys.stderr)

    print(f"Done {ok}/{len(items)}.")
    return 0 if ok == len(items) else 2


if __name__ == "__main__":
    raise SystemExit(main())
