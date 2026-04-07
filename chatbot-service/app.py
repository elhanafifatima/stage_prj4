"""
Flask chatbot API: loads TF-IDF + logistic regression pipeline (trained by train_model.py).
"""

from __future__ import annotations

import os

import joblib
from flask import Flask, jsonify, request
from flask_cors import CORS

DIR = os.path.dirname(os.path.abspath(__file__))

app = Flask(__name__)
CORS(app, resources={r"/chat": {"origins": "*"}, r"/health": {"origins": "*"}})

_pipeline = None
_responses: dict | None = None


def load_artifacts():
    global _pipeline, _responses
    model_path = os.path.join(DIR, "intent_model.joblib")
    resp_path = os.path.join(DIR, "responses.joblib")
    if not os.path.isfile(model_path):
        raise FileNotFoundError(f"Missing {model_path}. Run: python train_model.py")
    _pipeline = joblib.load(model_path)
    _responses = joblib.load(resp_path)


@app.route("/health", methods=["GET"])
def health():
    return jsonify({"ok": True})


@app.route("/chat", methods=["POST"])
def chat():
    if _pipeline is None or _responses is None:
        try:
            load_artifacts()
        except FileNotFoundError as e:
            return jsonify({"reply": str(e), "intent": "error", "confidence": 0.0}), 503

    data = request.get_json(silent=True) or {}
    text = (data.get("message") or "").strip()
    if not text:
        return jsonify({"reply": "Type a question about cameras, lenses, or stock.", "intent": "empty", "confidence": 0.0})

    proba = _pipeline.predict_proba([text])[0]
    idx = int(proba.argmax())
    intent = _pipeline.classes_[idx]
    confidence = float(proba[idx])

    # Low-confidence guard → fallback tone
    if confidence < 0.22:
        intent_key = "fallback"
    else:
        intent_key = intent if intent in _responses else "fallback"

    reply = _responses.get(intent_key, _responses["fallback"])
    return jsonify({"reply": reply, "intent": intent_key, "confidence": confidence})


if __name__ == "__main__":
    load_artifacts()
    app.run(host="0.0.0.0", port=5000, debug=False)
