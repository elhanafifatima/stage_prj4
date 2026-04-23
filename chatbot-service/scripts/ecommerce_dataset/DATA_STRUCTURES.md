# collections

## products (existing)
```json
{
  "_id": "ObjectId hex string",
  "name": "string",
  "category": "string",
  "price": "number",
  "stock": "number",
  "description": "string",
  "image_url": "string"
}
```

## carts
```json
{
  "_id": "24-char hex",
  "user_id": "user_001",
  "items": [
    { "product_id": "<products._id>", "quantity": 2, "price": 199.99 }
  ],
  "total_price": 399.98,
  "created_at": "2026-04-21T12:00:00Z"
}
```

## orders
```json
{
  "_id": "24-char hex",
  "user_id": "user_001",
  "cart_id": "<carts._id>",
  "products": [
    { "product_id": "<products._id>", "quantity": 2, "price": 199.99 }
  ],
  "total_price": 399.98,
  "status": "pending|paid|shipped|delivered|cancelled",
  "payment_method": "cash|card|paypal",
  "created_at": "2026-04-21T12:00:00Z"
}
```

## shop_carts
```json
{
  "_id": "24-char hex",
  "shop_name": "VisionSecure Store",
  "items": [
    { "product_id": "<products._id>", "quantity": 10, "unit_price": 149.0 }
  ],
  "total_items": 10,
  "total_value": 1490.0
}
```

## shop_orders
```json
{
  "_id": "24-char hex",
  "shop_id": "shop_001",
  "shop_name": "VisionSecure Store",
  "orders_count": 12,
  "total_revenue": 45000.5,
  "products_summary": [
    { "product_id": "<products._id>", "sold_quantity": 5 }
  ],
  "created_at": "2026-04-21T12:00:00Z"
}
```

# csv headers

## carts.csv
`_id,user_id,items,total_price,created_at`  
(`items` = JSON array string)

## orders.csv
`_id,user_id,cart_id,products,total_price,status,payment_method,created_at`  
(`products` = JSON array string)

## shop_carts.csv
`_id,shop_name,items,total_items,total_value`  
(`items` = JSON array string)

## shop_orders.csv
`_id,shop_id,shop_name,orders_count,total_revenue,products_summary,created_at`  
(`products_summary` = JSON array string)
