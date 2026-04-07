<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;

class WarehouseController extends Controller
{
    /**
     * Products with physical warehouse coordinates for the admin map.
     */
    public function index()
    {
        return Product::query()
            ->orderBy('warehouse')
            ->orderBy('warehouse_row')
            ->orderBy('warehouse_section')
            ->orderBy('sku')
            ->get()
            ->map(fn (Product $p) => [
                'id' => (string) $p->_id,
                'sku' => $p->sku,
                'name' => $p->name,
                'stock_quantity' => (int) ($p->stock_quantity ?? 0),
                'warehouse' => $p->warehouse ?? '—',
                'warehouse_row' => $p->warehouse_row ?? '—',
                'warehouse_section' => $p->warehouse_section ?? '—',
            ]);
    }
}
