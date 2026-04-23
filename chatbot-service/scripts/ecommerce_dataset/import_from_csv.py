"""Import carts/orders/shop_* from CSV (nested JSON in columns). mongoimport CSV cannot parse nested arrays."""
from __future__ import annotations

import csv
import json
import os
from pathlib import Path

from pymongo import MongoClient

MONGO_URI = os.environ.get("MONGODB_URI", "mongodb://127.0.0.1:27017")
DB_NAME = os.environ.get("MONGODB_DATABASE", "prj_stage_tech")
OUT_DIR = Path(__file__).resolve().parent / "out"


def num(x: str) -> float | int:
    x = x.strip()
    if "." in x:
        return float(x)
    return int(x)


def load_carts(path: Path) -> list[dict]:
    out = []
    with path.open(encoding="utf-8-sig", newline="") as f:
        r = csv.DictReader(f)
        for row in r:
            out.append(
                {
                    "_id": row["_id"].strip(),
                    "user_id": row["user_id"].strip(),
                    "items": json.loads(row["items"]),
                    "total_price": num(row["total_price"]),
                    "created_at": row["created_at"].strip(),
                }
            )
    return out


def load_orders(path: Path) -> list[dict]:
    out = []
    with path.open(encoding="utf-8-sig", newline="") as f:
        r = csv.DictReader(f)
        for row in r:
            out.append(
                {
                    "_id": row["_id"].strip(),
                    "user_id": row["user_id"].strip(),
                    "cart_id": row["cart_id"].strip(),
                    "products": json.loads(row["products"]),
                    "total_price": num(row["total_price"]),
                    "status": row["status"].strip(),
                    "payment_method": row["payment_method"].strip(),
                    "created_at": row["created_at"].strip(),
                }
            )
    return out


def load_shop_carts(path: Path) -> list[dict]:
    out = []
    with path.open(encoding="utf-8-sig", newline="") as f:
        r = csv.DictReader(f)
        for row in r:
            out.append(
                {
                    "_id": row["_id"].strip(),
                    "shop_name": row["shop_name"].strip(),
                    "items": json.loads(row["items"]),
                    "total_items": int(row["total_items"]),
                    "total_value": num(row["total_value"]),
                }
            )
    return out


def load_shop_orders(path: Path) -> list[dict]:
    out = []
    with path.open(encoding="utf-8-sig", newline="") as f:
        r = csv.DictReader(f)
        for row in r:
            out.append(
                {
                    "_id": row["_id"].strip(),
                    "shop_id": row["shop_id"].strip(),
                    "shop_name": row["shop_name"].strip(),
                    "orders_count": int(row["orders_count"]),
                    "total_revenue": num(row["total_revenue"]),
                    "products_summary": json.loads(row["products_summary"]),
                    "created_at": row["created_at"].strip(),
                }
            )
    return out


def main() -> None:
    client = MongoClient(MONGO_URI)
    db = client[DB_NAME]
    db["carts"].delete_many({})
    db["orders"].delete_many({})
    db["shop_carts"].delete_many({})
    db["shop_orders"].delete_many({})
    db["carts"].insert_many(load_carts(OUT_DIR / "carts.csv"))
    db["orders"].insert_many(load_orders(OUT_DIR / "orders.csv"))
    db["shop_carts"].insert_many(load_shop_carts(OUT_DIR / "shop_carts.csv"))
    db["shop_orders"].insert_many(load_shop_orders(OUT_DIR / "shop_orders.csv"))
    print("ok")


if __name__ == "__main__":
    main()
