"""
Generate realistic datasets for:
- products (cameras, lenses, accessories)
- clients
- orders
- carts

Outputs JSON and CSV files to scripts/ecommerce_dataset/out_full/.
"""

from __future__ import annotations

import csv
import json
import random
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path

OUT_DIR = Path(__file__).resolve().parent / "out_full"
RNG = random.Random(11)

IMAGE_POOL = [
    "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=1600&q=85",
    "https://images.unsplash.com/photo-1502920917128-1aa500764cbd?auto=format&fit=crop&w=1600&q=85",
    "https://images.unsplash.com/photo-1512790182412-b19e6d62bc39?auto=format&fit=crop&w=1600&q=85",
    "https://images.unsplash.com/photo-1587825140708-dfaf72ae4b04?auto=format&fit=crop&w=1600&q=85",
    "https://images.unsplash.com/photo-1606983340126-99ab4feaa64a?auto=format&fit=crop&w=1600&q=85",
    "https://images.unsplash.com/photo-1452587925148-ce544e77e70d?auto=format&fit=crop&w=1600&q=85",
    "https://images.unsplash.com/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&w=1600&q=85",
    "https://images.unsplash.com/photo-1519183071298-a2962be96f83?auto=format&fit=crop&w=1600&q=85",
]

PRODUCT_TEMPLATES = [
    ("Sentinel 4K Dome Camera", "surveillance_cameras", "VisionSecur", 1890),
    ("NightGuard IR Bullet Camera", "surveillance_cameras", "OptiGuard", 1290),
    ("CinePrime 50mm Lens", "cine_lenses", "LensCraft", 3490),
    ("CinePrime 24mm Lens", "cine_lenses", "LensCraft", 3190),
    ("Optic Core Sensor Module", "sensor_modules", "SafeCam", 980),
    ("Thermal Fusion Sensor", "sensor_modules", "VisionSecur", 1590),
    ("NVR 16-Channel Recorder", "accessories", "SecureEye", 2150),
    ("PoE Switch 8-Port", "accessories", "SecureEye", 790),
]

FIRST_NAMES = ["Yassine", "Nora", "Salma", "Omar", "Amina", "Karim", "Lina", "Hamza", "Meriem", "Sofiane"]
LAST_NAMES = ["Bennani", "El Idrissi", "Alaoui", "Tazi", "Rami", "Fahmi", "Haddad", "Naciri", "Sassi", "Lahlou"]
CITIES = ["Casablanca", "Rabat", "Marrakech", "Tangier", "Agadir", "Fes"]
STATUS = ["Processing", "Shipped", "Delivered", "Canceled"]


def iso(days_back: int) -> str:
    dt = datetime.now(timezone.utc) - timedelta(days=days_back)
    return dt.replace(microsecond=0).isoformat().replace("+00:00", "Z")


def oid() -> str:
    return uuid.uuid4().hex[:24]


def make_products() -> list[dict]:
    products = []
    img_idx = 0
    for i in range(60):
        tpl = PRODUCT_TEMPLATES[i % len(PRODUCT_TEMPLATES)]
        name, category, brand, base_price = tpl
        sku = f"VS-{1000 + i}"
        image = IMAGE_POOL[img_idx % len(IMAGE_POOL)]
        img_idx += 1
        price = round(base_price * (0.9 + RNG.random() * 0.35), 2)
        products.append(
            {
                "_id": oid(),
                "sku": sku,
                "name": f"{name} Mk{i % 5 + 1}",
                "description": f"{name} with enterprise monitoring support and low-light optimization.",
                "price": price,
                "category": category.replace("_", " "),
                "catalog_category": category,
                "brand": brand,
                "stock_quantity": RNG.randint(5, 90),
                "image_url": image,
                "created_at": iso(RNG.randint(1, 180)),
            }
        )
    return products


def make_clients(n: int = 35) -> list[dict]:
    rows = []
    for i in range(n):
        fn = RNG.choice(FIRST_NAMES)
        ln = RNG.choice(LAST_NAMES)
        email = f"{fn.lower()}.{ln.lower().replace(' ', '')}{i+1}@example.com"
        rows.append(
            {
                "_id": oid(),
                "name": f"{fn} {ln}",
                "display_name": f"{fn} {ln}",
                "email": email,
                "tier": RNG.choice(["Starter", "Professional", "Enterprise"]),
                "role": "client",
                "created_at": iso(RNG.randint(1, 260)),
            }
        )
    return rows


def make_carts(products: list[dict], clients: list[dict], n: int = 70) -> list[dict]:
    rows = []
    for _ in range(n):
        client = RNG.choice(clients)
        lines = []
        count = RNG.randint(1, 4)
        picks = RNG.sample(products, count)
        for p in picks:
            qty = RNG.randint(1, 3)
            lines.append(
                {
                    "id": p["_id"],
                    "sku": p["sku"],
                    "name": p["name"],
                    "quantity": qty,
                    "unitPrice": p["price"],
                    "image_url": p["image_url"],
                }
            )
        rows.append({"_id": oid(), "client_id": client["_id"], "lines": lines, "created_at": iso(RNG.randint(0, 50))})
    return rows


def make_orders(carts: list[dict], clients: list[dict]) -> list[dict]:
    client_by_id = {c["_id"]: c for c in clients}
    rows = []
    for i, cart in enumerate(carts):
        client = client_by_id[cart["client_id"]]
        subtotal = round(sum(l["quantity"] * l["unitPrice"] for l in cart["lines"]), 2)
        shipping = round(50 + RNG.random() * 120, 2)
        tax = round(subtotal * 0.2, 2)
        total = round(subtotal + shipping + tax, 2)
        city = RNG.choice(CITIES)
        rows.append(
            {
                "_id": oid(),
                "client_id": client["_id"],
                "client_name": client["name"],
                "client_email": client["email"],
                "order_number": f"VS-{2000 + i}",
                "placed_at": iso(RNG.randint(0, 120)),
                "status": RNG.choices(STATUS, weights=[35, 25, 30, 10], k=1)[0],
                "subtotal": subtotal,
                "shipping": shipping,
                "tax": tax,
                "total": total,
                "lines": cart["lines"],
                "ship_to": {
                    "fullName": client["name"],
                    "email": client["email"],
                    "street": f"{RNG.randint(1, 120)} Avenue Hassan II",
                    "city": city,
                    "zip": str(RNG.randint(10000, 99999)),
                    "country": "Morocco",
                },
            }
        )
    return rows


def write_json(path: Path, rows: list[dict]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8") as fp:
        json.dump(rows, fp, ensure_ascii=False, indent=2)


def write_csv(path: Path, rows: list[dict]) -> None:
    if not rows:
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", newline="", encoding="utf-8") as fp:
        fieldnames = sorted(rows[0].keys())
        writer = csv.DictWriter(fp, fieldnames=fieldnames)
        writer.writeheader()
        for row in rows:
            writer.writerow(
                {
                    k: json.dumps(v, ensure_ascii=False) if isinstance(v, (dict, list)) else v
                    for k, v in row.items()
                }
            )


def main() -> None:
    products = make_products()
    clients = make_clients()
    carts = make_carts(products, clients)
    orders = make_orders(carts, clients)

    write_json(OUT_DIR / "products.json", products)
    write_json(OUT_DIR / "clients.json", clients)
    write_json(OUT_DIR / "carts.json", carts)
    write_json(OUT_DIR / "orders.json", orders)

    write_csv(OUT_DIR / "products.csv", products)
    write_csv(OUT_DIR / "clients.csv", clients)
    write_csv(OUT_DIR / "carts.csv", carts)
    write_csv(OUT_DIR / "orders.csv", orders)

    print(
        json.dumps(
            {
                "products": len(products),
                "clients": len(clients),
                "carts": len(carts),
                "orders": len(orders),
                "output": str(OUT_DIR),
            }
        )
    )


if __name__ == "__main__":
    main()
