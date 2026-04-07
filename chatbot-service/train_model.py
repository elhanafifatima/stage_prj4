"""
Train TF-IDF + multinomial logistic regression for support intents.
Run: python train_model.py
"""

from __future__ import annotations

import os

import joblib
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline

DIR = os.path.dirname(os.path.abspath(__file__))

# Expanded paraphrases per intent (regression logistique multi-classes)
TEXTS = [
    # greeting
    "hello",
    "hi there",
    "good morning",
    "hey",
    "good evening",
    # lenses
    "what lenses do you recommend",
    "best lens for portraits",
    "do you have prime lenses",
    "I need a wide angle lens",
    "zerro c master specs",
    # camera_bodies
    "which camera body should I buy",
    "full frame camera",
    "optic core mark v",
    "best camera for video",
    # tripod
    "carbon tripod",
    "do you sell tripods",
    "stable support for long exposure",
    # lighting
    "studio lighting",
    "lume grid panel",
    "led panel for video",
    # stock
    "is sentinel 4k in stock",
    "how many units left",
    "inventory availability",
    "stock level",
    # shipping
    "shipping time",
    "delivery to europe",
    "how long until delivery",
    # specs
    "technical specifications",
    "aperture and focal length",
    "datasheet",
    # support
    "I need help",
    "talk to a human",
    "support ticket",
]

LABELS = (
    ["greeting"] * 5
    + ["lenses"] * 5
    + ["camera_bodies"] * 4
    + ["tripod"] * 3
    + ["lighting"] * 3
    + ["stock"] * 4
    + ["shipping"] * 3
    + ["specs"] * 3
    + ["support"] * 3
)

RESPONSES = {
    "greeting": "Hello — I am the OpticPrecision specialist. Ask me about lenses, cameras, stock, or shipping.",
    "lenses": "Our Prime Lens Series and Zerro-C line prioritize edge-to-edge clarity. For portraits, start with an 85mm f/1.2-class optic; browse the Essential Tools section for current SKUs.",
    "camera_bodies": "The Optic-Core Mark V is our flagship full-frame body with dual native ISO — ideal for hybrid photo and cinema work.",
    "tripod": "The Carbon-X Tripod pairs well with long glass and low-light scenes; it is listed under Essential Tools.",
    "lighting": "The Lume-Grid Panel offers bi-color LED output with high CRI for accurate skin tones on set.",
    "stock": "Live quantities are synced from our MongoDB inventory. Open the Inventory page or ask for a specific SKU.",
    "shipping": "Standard fulfillment is typically 2–5 business days depending on region. Express options are available at checkout.",
    "specs": "Technical sheets include focal range, aperture, coatings, and mount compatibility — use Technical Specs on the hero or request a SKU.",
    "support": "I can escalate complex cases to the team. Describe your setup (camera, lens, use case) and I will narrow it down.",
    "fallback": "I am not sure I understood. Try asking about lenses, stock, shipping, or a specific product name.",
}


def main() -> None:
    pipeline = Pipeline(
        [
            ("tfidf", TfidfVectorizer(lowercase=True, ngram_range=(1, 2), min_df=1)),
            ("clf", LogisticRegression(max_iter=2000, solver="lbfgs")),
        ]
    )
    pipeline.fit(TEXTS, LABELS)
    joblib.dump(pipeline, os.path.join(DIR, "intent_model.joblib"))
    joblib.dump(RESPONSES, os.path.join(DIR, "responses.joblib"))
    print("Saved intent_model.joblib and responses.joblib")


if __name__ == "__main__":
    main()
