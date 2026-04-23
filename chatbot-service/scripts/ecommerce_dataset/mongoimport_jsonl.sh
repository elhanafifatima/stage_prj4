#!/usr/bin/env bash
set -euo pipefail
DB="${MONGODB_DATABASE:-prj_stage_tech}"
DIR="$(cd "$(dirname "$0")" && pwd)/out"
mongoimport --uri "${MONGODB_URI:-mongodb://127.0.0.1:27017}" --db "$DB" --collection carts --file "$DIR/carts.jsonl"
mongoimport --uri "${MONGODB_URI:-mongodb://127.0.0.1:27017}" --db "$DB" --collection orders --file "$DIR/orders.jsonl"
mongoimport --uri "${MONGODB_URI:-mongodb://127.0.0.1:27017}" --db "$DB" --collection shop_carts --file "$DIR/shop_carts.jsonl"
mongoimport --uri "${MONGODB_URI:-mongodb://127.0.0.1:27017}" --db "$DB" --collection shop_orders --file "$DIR/shop_orders.jsonl"
