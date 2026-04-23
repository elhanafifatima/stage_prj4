"""
Generates carts, orders, shop_carts, shop_orders from existing products.
Writes JSONL (mongoimport --type json) and CSV (use import_from_csv.py for nested fields).
"""
from __future__ import annotations

import csv
import io
import json
import os
import random
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path

from pymongo import MongoClient

MONGO_URI = os.environ.get("MONGODB_URI", "mongodb://127.0.0.1:27017")
DB_NAME = os.environ.get("MONGODB_DATABASE", "prj_stage_tech")
PRODUCTS_COLL = "products"
OUT_DIR = Path(__file__).resolve().parent / "out"

STATUSES = ["pending", "paid", "shipped", "delivered", "cancelled"]
PAYMENTS = ["cash", "card", "paypal"]
SHOP_NAMES = [
    "VisionSecure Store",
    "SafeCam Pro Outlet",
    "OptiGuard Surveillance Hub",
    "SecureEye Wholesale",
    "CCTV Direct Morocco",
]


def oid_str() -> str:
    return uuid.uuid4().hex[:24]


def iso_now(offset_days: float = 0) -> str:
    dt = datetime.now(timezone.utc) - timedelta(days=offset_days)
    return dt.replace(microsecond=0).isoformat().replace("+00:00", "Z")


def load_products(client: MongoClient) -> list[dict]:
    col = client[DB_NAME][PRODUCTS_COLL]
    cur = col.find(
        {},
        {"_id": 1, "name": 1, "price": 1, "stock": 1, "stock_quantity": 1},
    )
    rows = []
    for doc in cur:
        pid = str(doc["_id"])
        price = float(doc.get("price") or 0)
        stock = int(doc.get("stock_quantity") or doc.get("stock") or 100)
        rows.append({"_id": pid, "price": max(price, 1.0), "stock": max(stock, 1)})
    if len(rows) < 10:
        raise RuntimeError(f"Need products in {DB_NAME}.{PRODUCTS_COLL}; found {len(rows)}")
    return rows


def pick_items(products: list[dict], n: int, rng: random.Random) -> list[dict]:
    chosen = rng.sample(products, min(n, len(products)))
    out = []
    for p in chosen:
        qty = rng.randint(1, min(5, p["stock"]))
        unit = round(p["price"] * (0.95 + rng.random() * 0.10), 2)
        out.append({"product_id": p["_id"], "quantity": qty, "price": unit})
    return out


def items_total(items: list[dict]) -> float:
    return round(sum(i["quantity"] * i["price"] for i in items), 2)


def write_jsonl(path: Path, docs: list[dict]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8") as f:
        for d in docs:
            f.write(json.dumps(d, ensure_ascii=False) + "\n")


def write_csv_carts(path: Path, carts: list[dict]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(["_id", "user_id", "items", "total_price", "created_at"])
        for c in carts:
            w.writerow(
                [
                    c["_id"],
                    c["user_id"],
                    json.dumps(c["items"], ensure_ascii=False),
                    c["total_price"],
                    c["created_at"],
                ]
            )


def write_csv_orders(path: Path, orders: list[dict]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(
            [
                "_id",
                "user_id",
                "cart_id",
                "products",
                "total_price",
                "status",
                "payment_method",
                "created_at",
            ]
        )
        for o in orders:
            w.writerow(
                [
                    o["_id"],
                    o["user_id"],
                    o["cart_id"],
                    json.dumps(o["products"], ensure_ascii=False),
                    o["total_price"],
                    o["status"],
                    o["payment_method"],
                    o["created_at"],
                ]
            )


def write_csv_shop_carts(path: Path, rows: list[dict]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(["_id", "shop_name", "items", "total_items", "total_value"])
        for r in rows:
            w.writerow(
                [
                    r["_id"],
                    r["shop_name"],
                    json.dumps(r["items"], ensure_ascii=False),
                    r["total_items"],
                    r["total_value"],
                ]
            )


def write_csv_shop_orders(path: Path, rows: list[dict]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(
            [
                "_id",
                "shop_id",
                "shop_name",
                "orders_count",
                "total_revenue",
                "products_summary",
                "created_at",
            ]
        )
        for r in rows:
            w.writerow(
                [
                    r["_id"],
                    r["shop_id"],
                    r["shop_name"],
                    r["orders_count"],
                    r["total_revenue"],
                    json.dumps(r["products_summary"], ensure_ascii=False),
                    r["created_at"],
                ]
            )


def main() -> None:
    rng = random.Random(42)
    client = MongoClient(MONGO_URI)
    products = load_products(client)
    product_by_id = {p["_id"]: p for p in products}

    carts: list[dict] = []
    seen_item_sigs: set[tuple[tuple[str, int], ...]] = set()
    for i in range(300):
        uid = f"user_{i + 1:03d}"
        n_items = rng.randint(1, 6)
        cid = oid_str()
        created = iso_now(rng.uniform(0, 120))
        items: list[dict] = []
        total = 0.0
        for _ in range(500):
            cand = pick_items(products, n_items, rng)
            sig = tuple(sorted((x["product_id"], int(x["quantity"])) for x in cand))
            if sig not in seen_item_sigs:
                seen_item_sigs.add(sig)
                items = cand
                total = items_total(items)
                break
        else:
            raise RuntimeError("Could not sample a unique cart item signature after 500 tries")
        carts.append(
            {
                "_id": cid,
                "user_id": uid,
                "items": items,
                "total_price": total,
                "created_at": created,
            }
        )

    orders: list[dict] = []
    cart_ids_used: set[str] = set()
    for i in range(380):
        cart = carts[rng.randint(0, len(carts) - 1)]
        if cart["_id"] in cart_ids_used and rng.random() < 0.85:
            cart = carts[rng.randint(0, len(carts) - 1)]
        cart_ids_used.add(cart["_id"])
        prods = [dict(x) for x in cart["items"]]
        total = items_total(prods)
        status = rng.choices(STATUSES, weights=[10, 25, 20, 35, 10], k=1)[0]
        oid = oid_str()
        orders.append(
            {
                "_id": oid,
                "user_id": cart["user_id"],
                "cart_id": cart["_id"],
                "products": prods,
                "total_price": total,
                "status": status,
                "payment_method": rng.choice(PAYMENTS),
                "created_at": iso_now(rng.uniform(0, 90)),
            }
        )

    shop_carts: list[dict] = []
    for i in range(50):
        shop = SHOP_NAMES[i % len(SHOP_NAMES)]
        agg: dict[str, dict] = {}
        total_items = 0
        for _ in range(rng.randint(8, 25)):
            p = rng.choice(products)
            pid = p["_id"]
            q = rng.randint(1, 4)
            if pid not in agg:
                agg[pid] = {"product_id": pid, "quantity": 0, "unit_price": round(p["price"], 2)}
            agg[pid]["quantity"] += q
            total_items += q
        items_list = list(agg.values())
        total_value = round(
            sum(x["quantity"] * x["unit_price"] for x in items_list),
            2,
        )
        shop_carts.append(
            {
                "_id": oid_str(),
                "shop_name": shop,
                "items": items_list,
                "total_items": total_items,
                "total_value": total_value,
            }
        )

    shop_orders: list[dict] = []
    for i, sc in enumerate(shop_carts):
        shop_id = f"shop_{i + 1:03d}"
        oc = rng.randint(5, 40)
        revenue = round(sc["total_value"] * rng.uniform(0.4, 2.2), 2)
        summary = [
            {
                "product_id": x["product_id"],
                "sold_quantity": x["quantity"] * rng.randint(1, 3),
            }
            for x in sc["items"][:8]
        ]
        shop_orders.append(
            {
                "_id": oid_str(),
                "shop_id": shop_id,
                "shop_name": sc["shop_name"],
                "orders_count": oc,
                "total_revenue": revenue,
                "products_summary": summary,
                "created_at": iso_now(rng.uniform(0, 60)),
            }
        )

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    write_jsonl(OUT_DIR / "carts.jsonl", carts)
    write_jsonl(OUT_DIR / "orders.jsonl", orders)
    write_jsonl(OUT_DIR / "shop_carts.jsonl", shop_carts)
    write_jsonl(OUT_DIR / "shop_orders.jsonl", shop_orders)

    write_csv_carts(OUT_DIR / "carts.csv", carts)
    write_csv_orders(OUT_DIR / "orders.csv", orders)
    write_csv_shop_carts(OUT_DIR / "shop_carts.csv", shop_carts)
    write_csv_shop_orders(OUT_DIR / "shop_orders.csv", shop_orders)

    db = client[DB_NAME]
    for name in ("carts", "orders", "shop_carts", "shop_orders"):
        db[name].delete_many({})
    db["carts"].insert_many(carts)
    db["orders"].insert_many(orders)
    db["shop_carts"].insert_many(shop_carts)
    db["shop_orders"].insert_many(shop_orders)

    # integrity spot-check
    for o in orders[:50]:
        assert db["carts"].count_documents({"_id": o["cart_id"]}) == 1
        for line in o["products"]:
            assert line["product_id"] in product_by_id

    print(
        json.dumps(
            {
                "carts": len(carts),
                "orders": len(orders),
                "shop_carts": len(shop_carts),
                "shop_orders": len(shop_orders),
                "out_dir": str(OUT_DIR),
            }
        )
    )


if __name__ == "__main__":
    main()
