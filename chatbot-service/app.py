"""Flask chatbot service (FINAL CLEAN VERSION - NO PICKLE ERRORS)"""

from __future__ import annotations

import json
import logging
import os
import re
from typing import Any

import joblib
from flask import Flask, jsonify, request
from flask_cors import CORS
from pymongo import MongoClient

# ---------------- CONFIG ---------------- #
DIR = os.path.dirname(os.path.abspath(__file__))

MODEL_PATH = os.path.join(DIR, "intent_model.joblib")
RESPONSES_PATH = os.path.join(DIR, "responses.joblib")

MONGODB_URI = os.environ.get("MONGODB_URI", "mongodb://127.0.0.1:27017")
DB_NAME = os.environ.get("MONGODB_DATABASE", "prj_stage_tech")
COLLECTION_NAME = os.environ.get("MONGODB_PRODUCTS_COLLECTION", "products")
CATALOG_MAX_PRODUCTS = int(os.environ.get("VISIONSECUR_CATALOG_MAX_PRODUCTS", "60"))

# Used to turn relative /images/... paths into absolute URLs for the storefront / chat UI.
APP_BASE_URL = os.environ.get("LARAVEL_APP_URL", os.environ.get("APP_BASE_URL", "http://127.0.0.1:8000")).rstrip("/")

PORT = int(os.environ.get("CHATBOT_PORT", "5000"))

# ---------------- APP ---------------- #
app = Flask(__name__)
CORS(app)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("chatbot")

# ---------------- GLOBALS ---------------- #
_pipeline = None
_responses = {}

client = MongoClient(MONGODB_URI, serverSelectionTimeoutMS=2000)
collection = client[DB_NAME][COLLECTION_NAME]

# ---------------- TEXT PROCESSING ---------------- #
def normalize_text(text: str) -> str:
    return text.lower().strip()

def preprocess_text(text: str) -> str:
    text = normalize_text(text)
    text = re.sub(r"[^\w\s]", " ", text)
    return re.sub(r"\s+", " ", text).strip()


def _catalog_folder_for_image(doc: dict) -> str:
    key = str(
        doc.get("catalog_category")
        or doc.get("category_key")
        or doc.get("category_id")
        or ""
    ).strip().lower().replace("-", "_")
    mapping = {
        "surveillance_cameras": "surveillance-cameras",
        "cinema_lenses": "cinema-lenses",
        "sensor_modules": "sensor-modules",
        "storage_devices": "storage-devices",
    }
    if key in mapping:
        return mapping[key]
    if key:
        return key.replace("_", "-")
    return "surveillance-cameras"


def _coerce_images_list(raw: Any) -> list[str]:
    """Match Laravel ProductImagesList::coerce: always return a list of path strings, never a JSON string."""
    if raw is None:
        return []
    if isinstance(raw, list):
        return [str(x).strip() for x in raw if str(x).strip()]
    if isinstance(raw, str) and raw.strip():
        try:
            parsed = json.loads(raw)
            if isinstance(parsed, list):
                return [str(x).strip() for x in parsed if str(x).strip()]
        except json.JSONDecodeError:
            pass
        return [raw.strip()]
    return []


def _absolute_url_from_image_path(path: str) -> str:
    path = path.strip()
    if not path:
        return f"{APP_BASE_URL}/images/default-product.jpg"
    lower = path.lower()
    if "placehold.co" in lower:
        return f"{APP_BASE_URL}/images/default-product.jpg"
    if path.startswith("http://") or path.startswith("https://"):
        return path
    if path.startswith("/"):
        return f"{APP_BASE_URL}{path}"
    return f"{APP_BASE_URL}/{path}"


def _absolute_images_for_doc(doc: dict) -> list[str]:
    paths = _coerce_images_list(doc.get("images"))
    primary = _absolute_image_url(doc)
    out: list[str] = []
    for p in paths:
        out.append(_absolute_url_from_image_path(p))
    if not out:
        return [primary]
    if primary not in out:
        out.insert(0, primary)
    return out


def _absolute_image_url(doc: dict) -> str:
    image_name = str(doc.get("image_name") or "").strip().lower()
    if image_name:
        folder = _catalog_folder_for_image(doc)
        raw = f"/images/products/{folder}/{image_name}"
        return f"{APP_BASE_URL}{raw}"
    raw = str(doc.get("image_url") or doc.get("image") or "").strip()
    if not raw:
        return f"{APP_BASE_URL}/images/default-product.jpg"
    lower = raw.lower()
    if "placehold.co" in lower:
        return f"{APP_BASE_URL}/images/default-product.jpg"
    if raw.startswith("http://") or raw.startswith("https://"):
        return raw
    if raw.startswith("/"):
        return f"{APP_BASE_URL}{raw}"
    return f"{APP_BASE_URL}/{raw}"


def extract_search_tokens(text: str) -> list[str]:
    cleaned = preprocess_text(text)
    raw_tokens = re.findall(r"[a-z0-9]+", cleaned)
    stopwords = {"do", "you", "u", "have", "the", "a", "an", "is", "are", "please", "me", "show", "give", "can"}
    tokens = [t for t in raw_tokens if (len(t) >= 2 or t.isdigit()) and t not in stopwords]
    return tokens

# ---------------- LOAD MODEL ---------------- #
def load_model():
    global _pipeline, _responses

    if not os.path.exists(MODEL_PATH):
        raise Exception("❌ Model file not found. Run train_model.py first")

    try:
        _pipeline = joblib.load(MODEL_PATH)
        logger.info("✅ Model loaded successfully")
    except Exception as e:
        logger.error("❌ Model loading failed")
        raise e

    if os.path.exists(RESPONSES_PATH):
        _responses = joblib.load(RESPONSES_PATH)
    else:
        _responses = {}

# ---------------- INTENT ---------------- #
def predict_intent(text: str):
    global _pipeline

    if _pipeline is None:
        return "fallback", 0.0

    try:
        probs = _pipeline.predict_proba([text])[0]
        idx = probs.argmax()
        return _pipeline.classes_[idx], float(probs[idx])
    except Exception as e:
        logger.error(f"Prediction error: {e}")
        return "fallback", 0.0

# ---------------- MONGO ---------------- #
def get_products(query: str | None = None):
    try:
        if query:
            # Step 1: tokenize user sentence so "do you have secureeye camera"
            # still matches product names containing "secureeye" and "camera".
            tokens = extract_search_tokens(query)
            clauses: list[dict[str, Any]] = []
            for token in tokens:
                safe = re.escape(token)
                clauses.extend(
                    [
                        {"name": {"$regex": safe, "$options": "i"}},
                        {"category": {"$regex": safe, "$options": "i"}},
                        {"description": {"$regex": safe, "$options": "i"}},
                    ]
                )

            if not clauses:
                safe_query = re.escape(query)
                clauses = [
                    {"name": {"$regex": safe_query, "$options": "i"}},
                    {"category": {"$regex": safe_query, "$options": "i"}},
                    {"description": {"$regex": safe_query, "$options": "i"}},
                ]

            docs = collection.find({"$or": clauses}).limit(CATALOG_MAX_PRODUCTS)
        else:
            docs = collection.find().limit(CATALOG_MAX_PRODUCTS)
    except Exception as e:
        logger.error(f"MongoDB error: {e}")
        return []

    results = []
    seen = set()

    for d in docs:
        name = str(d.get("name", "")).strip()

        if not name or name.lower() in seen:
            continue

        seen.add(name.lower())

        pid = d.get("_id")
        sku_raw = str(d.get("sku") or "").strip()
        img_name = str(d.get("image_name") or "").strip() or None
        cat_cat = str(d.get("catalog_category") or "").strip() or None
        results.append({
            "id": str(pid) if pid is not None else "",
            "name": name,
            "sku": sku_raw if sku_raw else None,
            "price": float(d.get("price", 0) or 0),
            "stock": int(d.get("stock_quantity") or d.get("stock") or 0),
            "stock_quantity": int(d.get("stock_quantity") or d.get("stock") or 0),
            "image": _absolute_image_url(d),
            "image_url": _absolute_image_url(d),
            "images": _absolute_images_for_doc(d),
            "image_name": img_name,
            "catalog_category": cat_cat,
            "description": str(d.get("description", "")),
            "category": str(d.get("category", "")),
        })

    if query:
        query_tokens = extract_search_tokens(query)

        def score(row: dict[str, Any]) -> int:
            blob = f"{row['name']} {row['category']} {row['description']}".lower()
            rank = 0
            for token in query_tokens:
                if token in blob:
                    rank += 2
                if token in row["name"].lower():
                    rank += 3
            return rank

        results.sort(key=score, reverse=True)

    return results

# ---------------- RESPONSE ---------------- #
def generate_response(intent: str, text: str):
    products = []

    if intent == "greeting":
        return "Hello 👋 How can I help you?", []

    if intent == "general_catalog":
        products = get_products()[:10]
        return f"I found {len(products)} products in your store.", products

    if intent in ["product_search", "product_info"]:
        products = get_products(text)[:5]

        if not products:
            return "No product found 😢", []

        p = products[0]
        return f"{p['name']} costs {p['price']} MAD", products

    return "I didn’t understand. Try: camera, price, show products.", []

# ---------------- ROUTES ---------------- #
@app.route("/chat", methods=["POST"])
def chat():
    try:
        data = request.get_json()
        message = str(data.get("message", "")).strip()

        if not message:
            return jsonify({"error": "Empty message"}), 400

        text = preprocess_text(message)

        intent, conf = predict_intent(text)

        response, products = generate_response(intent, text)

        return jsonify({
            "intent": intent,
            "confidence": conf,
            "response": response,
            "products": products
        })

    except Exception as e:
        logger.error(f"Chat error: {e}")
        return jsonify({
            "intent": "fallback",
            "response": "Assistant error ⚠️",
            "products": []
        }), 500

@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status": "ok",
        "model_loaded": _pipeline is not None
    })

# ---------------- START ---------------- #
if __name__ == "__main__":
    load_model()
    print("🚀 Chatbot running on http://127.0.0.1:5000")
    app.run(host="0.0.0.0", port=PORT, debug=False)