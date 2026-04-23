from pymongo import MongoClient
from random import randint, choice

client = MongoClient("mongodb://localhost:27017/")
db = client["prj_stage_tech"]

db.products.delete_many({})  # reset

brands = ["VisionSecure", "SafeCam", "OptiGuard", "SecureEye"]
types = ["camera", "cctv", "security camera", "surveillance camera"]

for i in range(500):
    name = f"{choice(brands)} {choice(types)} {i}"
    
    db.products.insert_one({
        "name": name,
        "category": "electronics/security",
        "price": randint(20, 300),
        "stock": randint(1, 100),
        "description": "HD security camera with night vision and motion detection",
        "image_url": f"https://picsum.photos/seed/{i}/400/300"
    })

print("500 products inserted successfully")