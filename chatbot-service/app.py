"""Flask chatbot service (FINAL CLEAN VERSION - NO PICKLE ERRORS)"""

from __future__ import annotations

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

MONGODB_URI = "mongodb://127.0.0.1:27017"
DB_NAME = "prj_stage_tech"
COLLECTION_NAME = "products"

PORT = 5000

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

            docs = collection.find({"$or": clauses}).limit(60)
        else:
            docs = collection.find()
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

        results.append({
            "name": name,
            "price": float(d.get("price", 0) or 0),
            "image": str(d.get("image_url") or d.get("image") or ""),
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