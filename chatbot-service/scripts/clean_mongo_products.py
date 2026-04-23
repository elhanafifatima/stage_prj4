"""
Clean MongoDB products collection for chatbot quality.

Operations:
- Remove duplicates by (normalized name + normalized image_url)
- Remove products unrelated to electronics/security/cameras
- Remove products with empty/invalid image URL
- Write normalized helper fields for indexing: name_norm, image_url_norm, quality_score
- Create unique compound index to prevent future duplicates
"""

from __future__ import annotations

import argparse
import os
import re
from dataclasses import dataclass
from typing import Any
from urllib.parse import urlparse

from pymongo import ASCENDING, DESCENDING, MongoClient


RELEVANT_KEYWORDS = {
    "electronics",
    "electronic",
    "camera",
    "cctv",
    "surveillance",
    "security",
    "sensor",
    "lens",
    "optic",
    "monitoring",
    "smartphone",
    "phone",
    "laptop",
    "notebook",
    "computer",
    "accessories",
}

UNRELATED_HINTS = {
    "fashion",
    "clothing",
    "shoes",
    "book",
    "toy",
    "meme",
    "cartoon",
    "anime",
    "watermark",
}


@dataclass
class CleanupStats:
    scanned: int = 0
    deleted_duplicates: int = 0
    deleted_irrelevant: int = 0
    deleted_bad_images: int = 0
    updated_normalized_fields: int = 0


def clean_text(value: str) -> str:
    text = (value or "").lower()
    text = re.sub(r"[^\w\s]", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text


def normalize_name(name: str) -> str:
    return clean_text(name)


def normalize_url(url: str) -> str:
    if not isinstance(url, str) or not url.strip():
        return ""
    parsed = urlparse(url.strip())
    if parsed.scheme not in {"http", "https"} or not parsed.netloc:
        return ""
    path = parsed.path.rstrip("/") or "/"
    return f"{parsed.scheme.lower()}://{parsed.netloc.lower()}{path}"


def is_valid_image_url(url: str) -> bool:
    normalized = normalize_url(url)
    if not normalized:
        return False
    low = normalized.lower()
    if any(bad in low for bad in ("meme", "cartoon", "anime", "logo", "watermark", "thumbnail")):
        return False
    return True


def quality_score(name: str, category: str, description: str, image_url: str) -> int:
    blob = f"{name} {category} {description}".lower()
    score = 0
    if any(k in blob for k in RELEVANT_KEYWORDS):
        score += 3
    if any(k in category.lower() for k in ("electronics", "camera", "surveillance", "security")):
        score += 2
    if is_valid_image_url(image_url):
        score += 1
    if any(k in blob for k in UNRELATED_HINTS):
        score -= 5
    return score


def is_relevant(name: str, category: str, description: str) -> bool:
    blob = f"{name} {category} {description}".lower()
    if any(bad in blob for bad in UNRELATED_HINTS):
        return False
    return any(keyword in blob for keyword in RELEVANT_KEYWORDS)


def main() -> int:
    parser = argparse.ArgumentParser(description="Clean Mongo products collection.")
    parser.add_argument("--mongo-uri", default=os.environ.get("MONGODB_URI", "mongodb://127.0.0.1:27017"))
    parser.add_argument("--db", default=os.environ.get("MONGODB_DATABASE", "prj_stage_tech"))
    parser.add_argument("--collection", default=os.environ.get("MONGODB_COLLECTION", "products"))
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    client = MongoClient(args.mongo_uri)
    col = client[args.db][args.collection]

    stats = CleanupStats()
    keep_by_key: dict[tuple[str, str], Any] = {}
    duplicates_to_delete: list[Any] = []
    ids_to_delete_irrelevant: list[Any] = []
    ids_to_delete_bad_images: list[Any] = []

    projection = {
        "name": 1,
        "category": 1,
        "catalog_category": 1,
        "description": 1,
        "image_url": 1,
        "image": 1,
        "price": 1,
    }

    for doc in col.find({}, projection):
        stats.scanned += 1
        doc_id = doc.get("_id")
        name = str(doc.get("name") or "").strip()
        category = str(doc.get("category") or doc.get("catalog_category") or "").strip()
        description = str(doc.get("description") or "").strip()
        raw_image = str(doc.get("image_url") or doc.get("image") or "").strip()

        name_norm = normalize_name(name)
        image_norm = normalize_url(raw_image)

        if not is_valid_image_url(raw_image):
            ids_to_delete_bad_images.append(doc_id)
            continue

        if not is_relevant(name, category, description):
            ids_to_delete_irrelevant.append(doc_id)
            continue

        key = (name_norm, image_norm)
        score = quality_score(name, category, description, raw_image)

        if key in keep_by_key:
            # Keep highest quality record.
            prev = keep_by_key[key]
            prev_score = int(prev.get("_quality_score") or 0)
            if score > prev_score:
                duplicates_to_delete.append(prev["_id"])
                doc["_quality_score"] = score
                keep_by_key[key] = doc
            else:
                duplicates_to_delete.append(doc_id)
            continue

        doc["_quality_score"] = score
        keep_by_key[key] = doc

    def has_index_signature(collection, keys: list[tuple[str, int]]) -> bool:
        for idx in collection.list_indexes():
            idx_key = idx.get("key")
            if isinstance(idx_key, dict):
                parts = [(k, int(v)) for k, v in idx_key.items()]
                if parts == keys:
                    return True
        return False

    def create_index_safe(collection, keys: list[tuple[str, int]], **kwargs: Any) -> None:
        if has_index_signature(collection, keys):
            return
        collection.create_index(keys, **kwargs)

    if not args.dry_run:
        if duplicates_to_delete:
            col.delete_many({"_id": {"$in": duplicates_to_delete}})
        if ids_to_delete_irrelevant:
            col.delete_many({"_id": {"$in": ids_to_delete_irrelevant}})
        if ids_to_delete_bad_images:
            col.delete_many({"_id": {"$in": ids_to_delete_bad_images}})

        # Update remaining docs with normalized fields.
        for _, doc in keep_by_key.items():
            doc_id = doc["_id"]
            name = str(doc.get("name") or "")
            image = str(doc.get("image_url") or doc.get("image") or "")
            name_norm = normalize_name(name)
            image_norm = normalize_url(image)
            q_score = int(doc.get("_quality_score") or 0)
            col.update_one(
                {"_id": doc_id},
                {
                    "$set": {
                        "name_norm": name_norm,
                        "image_url_norm": image_norm,
                        "image_url": image_norm,
                        "quality_score": q_score,
                    }
                },
            )
            stats.updated_normalized_fields += 1

        # Create strong indexes after cleanup.
        create_index_safe(col, [("name_norm", ASCENDING), ("image_url_norm", ASCENDING)], unique=True, name="uniq_name_image_norm")
        create_index_safe(col, [("category", ASCENDING)], name="category_idx")
        create_index_safe(col, [("name", ASCENDING)], name="name_idx")
        create_index_safe(col, [("quality_score", DESCENDING)], name="quality_score_idx")

    stats.deleted_duplicates = len(duplicates_to_delete)
    stats.deleted_irrelevant = len(ids_to_delete_irrelevant)
    stats.deleted_bad_images = len(ids_to_delete_bad_images)

    print(
        "Cleanup complete:",
        {
            "scanned": stats.scanned,
            "deleted_duplicates": stats.deleted_duplicates,
            "deleted_irrelevant": stats.deleted_irrelevant,
            "deleted_bad_images": stats.deleted_bad_images,
            "updated_normalized_fields": stats.updated_normalized_fields,
            "dry_run": args.dry_run,
        },
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
