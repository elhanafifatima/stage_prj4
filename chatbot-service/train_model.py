import json
import joblib
from sklearn.pipeline import Pipeline
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression

# load intents
with open("intents.json", "r", encoding="utf-8") as f:
    data = json.load(f)

X = []
y = []

for intent in data["intents"]:
    for pattern in intent["patterns"]:
        X.append(pattern.lower())
        y.append(intent["tag"])

# ✅ IMPORTANT: NO tokenizer, NO custom function
pipeline = Pipeline([
    ("tfidf", TfidfVectorizer()),
    ("clf", LogisticRegression(max_iter=1000))
])

pipeline.fit(X, y)

# save model
joblib.dump(pipeline, "intent_model.joblib")

# save responses
responses = {}
for intent in data["intents"]:
    responses[intent["tag"]] = intent["responses"][0]

joblib.dump(responses, "responses.joblib")

print("✅ CLEAN model trained successfully")