<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;

class CatalogController extends Controller
{
    /**
     * All products that appear in the Digital Flagship catalog (have catalog_category).
     */
    public function index()
    {
        return Product::query()
            ->whereNotNull('catalog_category')
            ->orderBy('catalog_sort_order')
            ->get()
            ->map(fn (Product $p) => $this->transform($p));
    }

    private function transform(Product $p): array
    {
        return [
            'id' => (string) $p->_id,
            'sku' => $p->sku,
            'name' => $p->name,
            'description' => $p->description,
            'price' => $p->price,
            'category' => $p->category,
            'image_url' => $p->image_url,
            'image' => $p->image_url,
            'stock_quantity' => $p->stock_quantity,
            'section' => $p->section,
            'badge' => $p->badge,
            'catalog_category' => $p->catalog_category,
            'brand' => $p->brand,
            'rating' => $p->rating,
            'warehouse' => $p->warehouse,
            'warehouse_row' => $p->warehouse_row,
            'warehouse_section' => $p->warehouse_section,
        ];
    }
}
