# Product Image Enrichment Utility

Script: `scripts/enrich_products_images.py`

## What It Does

- Reads a product dataset from CSV or JSON.
- Cleans product names before searching for images.
- Fetches images using a provider chain:
  - Openverse (free, no key)
  - Unsplash (optional key)
  - SerpAPI (optional key)
- Uses category fallback images when no image is found.
- Adds `image` to each product.
- Writes:
  - enriched dataset (`.csv` or `.json`)
  - MongoDB-ready JSON array with this structure:
    - `name` (String)
    - `price` (Number)
    - `category` (String)
    - `image` (String)
- Optionally downloads images locally and stores local paths.

## Install

From `chatbot-service/`:

```bash
pip install -r requirements.txt
```

## Run (JSON Input)

```bash
python scripts/enrich_products_images.py \
  --input scripts/examples/products_before.json \
  --output scripts/examples/products_with_images.json \
  --provider auto
```

## Run (CSV Input)

```bash
python scripts/enrich_products_images.py \
  --input data/products.csv \
  --output data/products_with_images.csv \
  --provider auto
```

## Optional: Download Images Locally

```bash
python scripts/enrich_products_images.py \
  --input data/products.json \
  --output data/products_with_images.json \
  --download-images \
  --images-dir images/products \
  --store-mode local
```

When `--store-mode local` is set, `image` stores local file paths.
When `--store-mode url` is set, `image` stores URL even if files are downloaded.

## API Keys (Optional)

- Unsplash: set `UNSPLASH_ACCESS_KEY`
- SerpAPI: set `SERPAPI_API_KEY`

Example:

```bash
export UNSPLASH_ACCESS_KEY="your_key"
export SERPAPI_API_KEY="your_key"
```

## MongoDB Import

JSON array import:

```bash
mongoimport \
  --uri "mongodb://127.0.0.1:27017" \
  --db prj_stage_tech \
  --collection products \
  --file scripts/examples/products_with_images_mongo.json \
  --jsonArray
```

CSV import:

```bash
mongoimport \
  --uri "mongodb://127.0.0.1:27017" \
  --db prj_stage_tech \
  --collection products \
  --type csv \
  --headerline \
  --file data/products_with_images.csv
```

## Notes

- The script retries transient API failures.
- Each product is normalized to a clean schema for MongoDB.
- If image providers fail, category fallback guarantees a usable image.
