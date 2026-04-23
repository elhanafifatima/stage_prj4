"""
High-quality product image enrichment pipeline.

Upgrades included:
- category-aware structured query building
- candidate filtering + relevance scoring
- global URL deduplication across all products
- URL normalization (query params removed)
- fallback retries and category placeholders
- MongoDB-clean output with valid URL-only images
"""

from __future__ import annotations

import argparse
import csv
import json
import os
import re
import threading
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Iterable
from urllib.parse import urlparse

import requests

NAME_KEYS = ("name", "product_name", "title", "product")
PRICE_KEYS = ("price", "amount", "cost", "unit_price")
CATEGORY_KEYS = ("category", "type", "catalog_category", "group")

CATEGORY_HINTS: dict[str, str] = {
    "camera": "camera surveillance cctv",
    "electronics": "electronics gadget device",
    "smartphone": "smartphone electronics mobile phone",
    "phone": "smartphone electronics mobile phone",
    "laptop": "laptop computer electronics gaming",
    "headphones": "headphones audio electronics",
    "appliance": "home appliance electronics",
}

CATEGORY_KEYWORDS: dict[str, set[str]] = {
    "camera": {"camera", "cctv", "surveillance", "security", "lens", "optic"},
    "electronics": {"electronics", "gadget", "device", "digital", "tech"},
    "smartphone": {"smartphone", "phone", "mobile", "android", "iphone"},
    "laptop": {"laptop", "notebook", "computer", "keyboard", "gaming"},
    "headphones": {"headphone", "headphones", "earbuds", "audio", "wireless"},
    "appliance": {"appliance", "fridge", "washing", "kitchen", "microwave"},
}

PREFERRED_KEYWORDS = {"product", "studio", "white background", "isolated", "high quality", "packshot"}
UNRELATED_KEYWORDS = {
    "meme",
    "cartoon",
    "anime",
    "celebrity",
    "selfie",
    "person",
    "people",
    "human",
    "wallpaper",
    "logo",
    "clipart",
    "watermark",
    "thumbnail",
    "funny",
}

HARD_REJECT_HINTS = {"meme", "cartoon", "anime", "watermark", "thumbnail"}

DEFAULT_CATEGORY_IMAGES: dict[str, list[str]] = {
    "camera": [
        "https://images.unsplash.com/photo-1557597774-9d273605dfa9",
        "https://images.unsplash.com/photo-1516035069371-29a1b244cc32",
        "https://images.unsplash.com/photo-1502920917128-1aa500764cbd",
    ],
    "electronics": [
        "https://images.unsplash.com/photo-1518770660439-4636190af475",
        "https://images.unsplash.com/photo-1519389950473-47ba0277781c",
        "https://images.unsplash.com/photo-1498049794561-7780e7231661",
    ],
    "laptop": [
        "https://images.unsplash.com/photo-1496181133206-80ce9b88a853",
        "https://images.unsplash.com/photo-1517336714739-489689fd1ca8",
    ],
    "phone": [
        "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9",
        "https://images.unsplash.com/photo-1598327105666-5b89351aff97",
    ],
    "default": [
        "https://placehold.co/1200x800/111827/e5e7eb/png?text=Product",
    ],
}


@dataclass(slots=True)
class ProductRecord:
    name: str
    price: float
    category: str
    image: str = ""
    image_url: str = ""

    def to_dict(self, *, mongo_mode: bool = False) -> dict[str, Any]:
        chosen = self.image_url if mongo_mode else (self.image or self.image_url)
        return {
            "name": self.name,
            "price": self.price,
            "category": self.category,
            "image": chosen,
        }


@dataclass(slots=True)
class ImageCandidate:
    url: str
    title: str = ""
    description: str = ""
    source_page: str = ""
    provider: str = ""
    query: str = ""
    score: int = 0
    normalized_url: str = ""
    reasons: list[str] = field(default_factory=list)

    @property
    def blob(self) -> str:
        return " ".join(
            (
                self.url,
                self.title,
                self.description,
                self.source_page,
                self.query,
            )
        ).lower()


@dataclass
class DedupState:
    used_urls: set[str] = field(default_factory=set)
    lock: threading.Lock = field(default_factory=threading.Lock)

    def claim(self, normalized_url: str) -> bool:
        with self.lock:
            if normalized_url in self.used_urls:
                return False
            self.used_urls.add(normalized_url)
            return True


def clean_text(value: str) -> str:
    raw = (value or "").lower()
    raw = re.sub(r"[^\w\s-]", " ", raw)
    raw = re.sub(r"\s+", " ", raw).strip()
    return raw


def slugify(value: str) -> str:
    text = re.sub(r"[^\w\s-]", "", value.lower())
    text = re.sub(r"[\s_-]+", "-", text).strip("-")
    return text or "item"


def pick_field(row: dict[str, Any], keys: Iterable[str], default: str = "") -> Any:
    for key in keys:
        for candidate in (key, key.upper(), key.capitalize()):
            if candidate in row and row[candidate] not in ("", None):
                return row[candidate]
    return default


def to_price(value: Any) -> float:
    if value is None:
        return 0.0
    if isinstance(value, (int, float)):
        return float(value)
    text = re.sub(r"[^\d.,-]", "", str(value).strip()).replace(",", ".")
    try:
        return float(text)
    except ValueError:
        return 0.0


def normalize_input_record(raw: dict[str, Any]) -> ProductRecord | None:
    name = str(pick_field(raw, NAME_KEYS, default="")).strip()
    if not name:
        return None
    category = str(pick_field(raw, CATEGORY_KEYS, default="uncategorized")).strip() or "uncategorized"
    price = to_price(pick_field(raw, PRICE_KEYS, default=0))
    return ProductRecord(name=name, price=price, category=category)


def read_dataset(path: Path, input_format: str) -> list[ProductRecord]:
    out: list[ProductRecord] = []
    if input_format == "json":
        payload = json.loads(path.read_text(encoding="utf-8"))
        if not isinstance(payload, list):
            raise ValueError("JSON input must be an array of objects.")
        for row in payload:
            if isinstance(row, dict):
                rec = normalize_input_record(row)
                if rec is not None:
                    out.append(rec)
        return out

    with path.open("r", encoding="utf-8-sig", newline="") as handle:
        reader = csv.DictReader(handle)
        for row in reader:
            rec = normalize_input_record(dict(row))
            if rec is not None:
                out.append(rec)
    return out


def write_output(path: Path, records: list[ProductRecord], output_format: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    if output_format == "json":
        payload = [r.to_dict(mongo_mode=False) for r in records]
        path.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")
        return
    with path.open("w", encoding="utf-8", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=["name", "price", "category", "image"])
        writer.writeheader()
        for row in records:
            writer.writerow(row.to_dict(mongo_mode=False))


def write_mongo_json(path: Path, records: list[ProductRecord]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    payload = [r.to_dict(mongo_mode=True) for r in records if is_valid_http_url(r.image_url)]
    path.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")


def infer_format(path: Path, preferred: str) -> str:
    if preferred in {"csv", "json"}:
        return preferred
    ext = path.suffix.lower()
    if ext == ".csv":
        return "csv"
    if ext == ".json":
        return "json"
    raise ValueError("Cannot infer format. Use --input-format/--output-format.")


def category_profile(category: str) -> tuple[str, set[str]]:
    c = clean_text(category)
    if any(x in c for x in ("camera", "cctv", "surveillance", "security")):
        return CATEGORY_HINTS["camera"], CATEGORY_KEYWORDS["camera"]
    if any(x in c for x in ("phone", "mobile", "smartphone")):
        return CATEGORY_HINTS["smartphone"], CATEGORY_KEYWORDS["smartphone"]
    if any(x in c for x in ("laptop", "notebook", "computer")):
        return CATEGORY_HINTS["laptop"], CATEGORY_KEYWORDS["laptop"]
    if any(x in c for x in ("headphone", "earbud", "audio")):
        return CATEGORY_HINTS["headphones"], CATEGORY_KEYWORDS["headphones"]
    if any(x in c for x in ("appliance", "fridge", "washing", "kitchen")):
        return CATEGORY_HINTS["appliance"], CATEGORY_KEYWORDS["appliance"]
    return CATEGORY_HINTS["electronics"], CATEGORY_KEYWORDS["electronics"]


def product_keywords(name: str) -> set[str]:
    words = [w for w in clean_text(name).split() if len(w) >= 4]
    return set(words[:6])


def build_queries(name: str, category: str) -> list[str]:
    cleaned_name = clean_text(name)
    category_hint, _ = category_profile(category)
    q1 = f"{category_hint} {cleaned_name} high quality product white background".strip()
    q2 = f"{category_hint} {cleaned_name}".strip()
    q3 = f"{clean_text(category)} {cleaned_name}".strip()
    queries: list[str] = []
    for q in (q1, q2, q3):
        if q and q not in queries:
            queries.append(q)
    return queries


def is_valid_http_url(url: str) -> bool:
    if not isinstance(url, str) or not url:
        return False
    parsed = urlparse(url)
    return parsed.scheme in {"http", "https"} and bool(parsed.netloc)


def normalize_image_url(url: str) -> str:
    if not is_valid_http_url(url):
        return ""
    parsed = urlparse(url.strip())
    normalized_path = parsed.path.rstrip("/")
    if not normalized_path:
        normalized_path = "/"
    return f"{parsed.scheme.lower()}://{parsed.netloc.lower()}{normalized_path}"


def score_candidate(candidate: ImageCandidate, cat_keywords: set[str], prod_keywords: set[str]) -> int:
    blob = candidate.blob
    score = 0
    reasons: list[str] = []
    if any(kw in blob for kw in cat_keywords):
        score += 2
        reasons.append("category-match")
    if prod_keywords and any(kw in blob for kw in prod_keywords):
        score += 2
        reasons.append("product-match")
    if any(kw in blob for kw in PREFERRED_KEYWORDS):
        score += 1
        reasons.append("preferred-context")
    if any(kw in blob for kw in UNRELATED_KEYWORDS):
        score -= 3
        reasons.append("unrelated-keyword")
    if re.search(r"(thumb|thumbnail|small|icon|\b\d{2,3}x\d{2,3}\b)", blob):
        score -= 2
        reasons.append("low-quality-hint")
    candidate.score = score
    candidate.reasons = reasons
    return score


def should_reject(candidate: ImageCandidate, cat_keywords: set[str], prod_keywords: set[str]) -> bool:
    blob = candidate.blob
    if any(h in blob for h in HARD_REJECT_HINTS):
        return True
    if not is_valid_http_url(candidate.url):
        return True
    if not candidate.normalized_url:
        return True
    score = score_candidate(candidate, cat_keywords, prod_keywords)
    if score < 2:
        return True
    # Must contain at least category keyword OR product keyword signal.
    has_signal = any(kw in blob for kw in cat_keywords) or (prod_keywords and any(kw in blob for kw in prod_keywords))
    return not has_signal


class ImageProvider:
    name = "base"

    def search(self, query: str, session: requests.Session, timeout: float, max_candidates: int) -> list[ImageCandidate]:
        raise NotImplementedError


class OpenverseProvider(ImageProvider):
    name = "openverse"

    def search(self, query: str, session: requests.Session, timeout: float, max_candidates: int) -> list[ImageCandidate]:
        url = "https://api.openverse.org/v1/images/"
        params = {"q": query, "page_size": max(4, min(20, max_candidates))}
        response = session.get(url, params=params, timeout=timeout)
        if not response.ok:
            return []
        data = response.json()
        results = data.get("results")
        if not isinstance(results, list):
            return []
        out: list[ImageCandidate] = []
        for row in results[:max_candidates]:
            if not isinstance(row, dict):
                continue
            candidate_url = row.get("url") or row.get("thumbnail")
            if not isinstance(candidate_url, str):
                continue
            out.append(
                ImageCandidate(
                    url=candidate_url,
                    title=str(row.get("title") or ""),
                    description=str(row.get("creator") or ""),
                    source_page=str(row.get("foreign_landing_url") or ""),
                    provider=self.name,
                    query=query,
                )
            )
        return out


class UnsplashProvider(ImageProvider):
    name = "unsplash"

    def __init__(self, access_key: str | None):
        self.access_key = (access_key or "").strip()

    def search(self, query: str, session: requests.Session, timeout: float, max_candidates: int) -> list[ImageCandidate]:
        if not self.access_key:
            return []
        url = "https://api.unsplash.com/search/photos"
        headers = {"Authorization": f"Client-ID {self.access_key}"}
        params = {"query": query, "per_page": max(4, min(20, max_candidates)), "orientation": "landscape"}
        response = session.get(url, headers=headers, params=params, timeout=timeout)
        if not response.ok:
            return []
        data = response.json()
        results = data.get("results")
        if not isinstance(results, list):
            return []
        out: list[ImageCandidate] = []
        for row in results[:max_candidates]:
            if not isinstance(row, dict):
                continue
            urls = row.get("urls") if isinstance(row.get("urls"), dict) else {}
            candidate_url = urls.get("regular") or urls.get("full")
            if not isinstance(candidate_url, str):
                continue
            out.append(
                ImageCandidate(
                    url=candidate_url,
                    title=str(row.get("alt_description") or ""),
                    description=str(row.get("description") or ""),
                    source_page=str((row.get("links") or {}).get("html") if isinstance(row.get("links"), dict) else ""),
                    provider=self.name,
                    query=query,
                )
            )
        return out


class SerpApiProvider(ImageProvider):
    name = "serpapi"

    def __init__(self, api_key: str | None):
        self.api_key = (api_key or "").strip()

    def search(self, query: str, session: requests.Session, timeout: float, max_candidates: int) -> list[ImageCandidate]:
        if not self.api_key:
            return []
        url = "https://serpapi.com/search.json"
        params = {
            "engine": "google_images",
            "q": query,
            "api_key": self.api_key,
            "num": max(4, min(20, max_candidates)),
        }
        response = session.get(url, params=params, timeout=timeout)
        if not response.ok:
            return []
        data = response.json()
        rows = data.get("images_results")
        if not isinstance(rows, list):
            return []
        out: list[ImageCandidate] = []
        for row in rows[:max_candidates]:
            if not isinstance(row, dict):
                continue
            candidate_url = row.get("original") or row.get("thumbnail")
            if not isinstance(candidate_url, str):
                continue
            out.append(
                ImageCandidate(
                    url=candidate_url,
                    title=str(row.get("title") or ""),
                    description=str(row.get("snippet") or ""),
                    source_page=str(row.get("source") or ""),
                    provider=self.name,
                    query=query,
                )
            )
        return out


def provider_chain(provider_name: str, unsplash_key: str | None, serpapi_key: str | None) -> list[ImageProvider]:
    chain = [OpenverseProvider(), UnsplashProvider(unsplash_key), SerpApiProvider(serpapi_key)]
    if provider_name == "openverse":
        return [chain[0]]
    if provider_name == "unsplash":
        return [chain[1], chain[0]]
    if provider_name == "serpapi":
        return [chain[2], chain[0]]
    return chain


def fallback_candidates(category: str) -> list[str]:
    c = clean_text(category)
    if any(x in c for x in ("camera", "cctv", "surveillance", "security")):
        return DEFAULT_CATEGORY_IMAGES["camera"]
    if any(x in c for x in ("phone", "mobile", "smartphone")):
        return DEFAULT_CATEGORY_IMAGES["phone"]
    if any(x in c for x in ("laptop", "notebook", "computer")):
        return DEFAULT_CATEGORY_IMAGES["laptop"]
    return DEFAULT_CATEGORY_IMAGES["electronics"] if "electronic" in c else DEFAULT_CATEGORY_IMAGES["default"]


def resolve_extension(url: str, content_type: str | None) -> str:
    if content_type:
        if "png" in content_type:
            return ".png"
        if "webp" in content_type:
            return ".webp"
    lower_path = urlparse(url).path.lower()
    for ext in (".jpg", ".jpeg", ".png", ".webp"):
        if lower_path.endswith(ext):
            return ext
    return ".jpg"


def download_image(image_url: str, destination: Path, session: requests.Session, timeout: float, retries: int) -> Path | None:
    destination.parent.mkdir(parents=True, exist_ok=True)
    for attempt in range(retries + 1):
        try:
            response = session.get(image_url, stream=True, timeout=timeout)
            if not response.ok:
                continue
            ext = resolve_extension(image_url, response.headers.get("Content-Type"))
            target = destination.with_suffix(ext)
            with target.open("wb") as file_handle:
                for chunk in response.iter_content(chunk_size=8192):
                    if chunk:
                        file_handle.write(chunk)
            return target
        except requests.RequestException:
            if attempt < retries:
                time.sleep(0.2 * (attempt + 1))
    return None


def pick_best_image(
    record: ProductRecord,
    providers: list[ImageProvider],
    session: requests.Session,
    timeout: float,
    retries: int,
    max_candidates: int,
    dedup_state: DedupState,
) -> tuple[str, str]:
    cat_hint, cat_keywords = category_profile(record.category)
    prod_keywords = product_keywords(record.name)
    queries = build_queries(record.name, record.category)

    for query in queries:
        for provider in providers:
            for attempt in range(retries + 1):
                try:
                    candidates = provider.search(query, session, timeout, max_candidates)
                    for c in candidates:
                        c.normalized_url = normalize_image_url(c.url)
                        if should_reject(c, cat_keywords, prod_keywords):
                            continue
                        if not dedup_state.claim(c.normalized_url):
                            continue
                        return c.normalized_url, provider.name
                    break
                except requests.RequestException:
                    if attempt < retries:
                        time.sleep(0.2 * (attempt + 1))
                    continue
                except Exception:
                    break

    # Fallback pass: category + product simplified, then category defaults.
    simple_query = f"{clean_text(record.category)} {clean_text(record.name)}".strip()
    if simple_query:
        for provider in providers:
            try:
                for c in provider.search(simple_query, session, timeout, max_candidates):
                    c.normalized_url = normalize_image_url(c.url)
                    if should_reject(c, cat_keywords, prod_keywords):
                        continue
                    if dedup_state.claim(c.normalized_url):
                        return c.normalized_url, f"{provider.name}-fallback-query"
            except Exception:
                continue

    for fallback_url in fallback_candidates(record.category):
        normalized = normalize_image_url(fallback_url)
        if not normalized:
            continue
        if dedup_state.claim(normalized):
            return normalized, "category-fallback"

    # Last resort when all fallbacks are already used.
    forced = normalize_image_url(DEFAULT_CATEGORY_IMAGES["default"][0])
    return forced, "forced-default"


def enrich_record(
    record: ProductRecord,
    providers: list[ImageProvider],
    session: requests.Session,
    timeout: float,
    retries: int,
    max_candidates: int,
    dedup_state: DedupState,
    download_images: bool,
    images_dir: Path,
    store_mode: str,
) -> ProductRecord:
    chosen_url, source = pick_best_image(
        record=record,
        providers=providers,
        session=session,
        timeout=timeout,
        retries=retries,
        max_candidates=max_candidates,
        dedup_state=dedup_state,
    )

    record.image_url = chosen_url if is_valid_http_url(chosen_url) else normalize_image_url(DEFAULT_CATEGORY_IMAGES["default"][0])
    record.image = record.image_url

    if download_images:
        local_base = images_dir / slugify(f"{record.category}-{record.name}")
        downloaded = download_image(record.image_url, local_base, session, timeout, retries)
        if downloaded is not None and store_mode == "local":
            record.image = str(downloaded.as_posix())

    if "fallback" in source:
        print(f"[warn] fallback used for '{record.name}' ({source})")

    return record


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="High-quality product image enrichment.")
    parser.add_argument("--input", required=True, help="Input dataset path (.csv or .json)")
    parser.add_argument("--output", required=True, help="Output dataset path (.csv or .json)")
    parser.add_argument("--input-format", choices=["auto", "csv", "json"], default="auto")
    parser.add_argument("--output-format", choices=["auto", "csv", "json"], default="auto")
    parser.add_argument("--provider", choices=["auto", "openverse", "unsplash", "serpapi"], default="auto")
    parser.add_argument("--unsplash-access-key", default=os.environ.get("UNSPLASH_ACCESS_KEY", ""))
    parser.add_argument("--serpapi-key", default=os.environ.get("SERPAPI_API_KEY", ""))
    parser.add_argument("--timeout", type=float, default=8.0)
    parser.add_argument("--retries", type=int, default=2)
    parser.add_argument("--max-workers", type=int, default=6)
    parser.add_argument("--max-candidates", type=int, default=8)
    parser.add_argument("--download-images", action="store_true")
    parser.add_argument("--images-dir", default="images/products")
    parser.add_argument("--store-mode", choices=["url", "local"], default="url")
    parser.add_argument("--mongo-output", default="")
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    input_path = Path(args.input).resolve()
    output_path = Path(args.output).resolve()
    input_format = infer_format(input_path, args.input_format)
    output_format = infer_format(output_path, args.output_format)

    if not input_path.exists():
        raise FileNotFoundError(f"Input file not found: {input_path}")

    records = read_dataset(input_path, input_format)
    if not records:
        raise ValueError("No valid products found in input dataset.")

    providers = provider_chain(args.provider, args.unsplash_access_key, args.serpapi_key)
    session = requests.Session()
    dedup_state = DedupState()
    images_dir = Path(args.images_dir).resolve()

    enriched = [record for record in records]
    with ThreadPoolExecutor(max_workers=max(1, args.max_workers)) as executor:
        future_to_idx = {
            executor.submit(
                enrich_record,
                record=record,
                providers=providers,
                session=session,
                timeout=max(1.0, args.timeout),
                retries=max(0, args.retries),
                max_candidates=max(3, args.max_candidates),
                dedup_state=dedup_state,
                download_images=args.download_images,
                images_dir=images_dir,
                store_mode=args.store_mode,
            ): idx
            for idx, record in enumerate(records)
        }
        for future in as_completed(future_to_idx):
            idx = future_to_idx[future]
            try:
                enriched[idx] = future.result()
            except Exception as exc:
                fallback = records[idx]
                fallback.image_url = normalize_image_url(DEFAULT_CATEGORY_IMAGES["default"][0])
                fallback.image = fallback.image_url
                enriched[idx] = fallback
                print(f"[error] failed for '{fallback.name}': {exc}")

    # Final Mongo cleanup: valid URL only and no duplicate URLs.
    mongo_seen: set[str] = set()
    for row in enriched:
        normalized = normalize_image_url(row.image_url)
        if not is_valid_http_url(normalized):
            normalized = normalize_image_url(DEFAULT_CATEGORY_IMAGES["default"][0])
        if normalized in mongo_seen:
            # If duplicate remains (fallback exhaustion), keep deterministic default by category.
            for replacement in fallback_candidates(row.category):
                candidate = normalize_image_url(replacement)
                if candidate and candidate not in mongo_seen:
                    normalized = candidate
                    break
        mongo_seen.add(normalized)
        row.image_url = normalized
        if args.store_mode == "url" or not row.image:
            row.image = normalized

    write_output(output_path, enriched, output_format)
    mongo_output = Path(args.mongo_output).resolve() if args.mongo_output else output_path.with_name(
        f"{output_path.stem}_mongo.json"
    )
    write_mongo_json(mongo_output, enriched)

    print(f"Processed {len(enriched)} products")
    print(f"Output dataset: {output_path}")
    print(f"Mongo-ready JSON: {mongo_output}")
    if args.download_images:
        print(f"Downloaded images directory: {images_dir}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
