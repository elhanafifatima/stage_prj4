<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ProductController extends Controller
{
    public function index(Request $request)
    {
        $q = Product::query();

        if ($request->filled('section')) {
            $q->where('section', $request->string('section'));
        }

        return $q->orderBy('sort_order')->get()->map(fn (Product $p) => $this->transform($p));
    }

    public function show(string $id)
    {
        $product = Product::find($id);
        if (! $product) {
            abort(404);
        }

        return $this->transform($product);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'sku' => ['required', 'string', 'max:64'],
            'name' => ['required', 'string', 'max:300'],
            'description' => ['nullable', 'string', 'max:5000'],
            'price' => ['required', 'numeric', 'min:0'],
            'category' => ['nullable', 'string', 'max:120'],
            'image_url' => ['required', 'string', 'url', 'max:2000', 'regex:/^https:\/\//i', Rule::notIn(['default'])],
            'stock_quantity' => ['required', 'integer', 'min:0'],
            'section' => ['nullable', 'string', 'max:120'],
            'badge' => ['nullable', 'string', 'max:120'],
            'spec_line' => ['nullable', 'string', 'max:300'],
            'spec_detail' => ['nullable', 'string', 'max:2000'],
            'icon' => ['nullable', 'string', 'max:40'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'catalog_category' => ['nullable', 'string', 'max:120'],
            'brand' => ['nullable', 'string', 'max:120'],
            'rating' => ['nullable', 'numeric', 'min:0', 'max:5'],
            'catalog_sort_order' => ['nullable', 'integer', 'min:0'],
            'warehouse' => ['nullable', 'string', 'max:80'],
            'warehouse_row' => ['nullable', 'string', 'max:80'],
            'warehouse_section' => ['nullable', 'string', 'max:80'],
        ]);

        $product = Product::create($validated);

        return response()->json($this->transform($product), 201);
    }

    public function update(Request $request, string $id)
    {
        $product = Product::find($id);
        if (! $product) {
            abort(404);
        }

        $validated = $request->validate([
            'sku' => ['sometimes', 'string', 'max:64'],
            'name' => ['sometimes', 'string', 'max:300'],
            'description' => ['sometimes', 'nullable', 'string', 'max:5000'],
            'price' => ['sometimes', 'numeric', 'min:0'],
            'category' => ['sometimes', 'nullable', 'string', 'max:120'],
            'image_url' => ['sometimes', 'required', 'string', 'url', 'max:2000', 'regex:/^https:\/\//i', Rule::notIn(['default'])],
            'stock_quantity' => ['sometimes', 'integer', 'min:0'],
            'section' => ['sometimes', 'nullable', 'string', 'max:120'],
            'badge' => ['sometimes', 'nullable', 'string', 'max:120'],
            'spec_line' => ['sometimes', 'nullable', 'string', 'max:300'],
            'spec_detail' => ['sometimes', 'nullable', 'string', 'max:2000'],
            'icon' => ['sometimes', 'nullable', 'string', 'max:40'],
            'sort_order' => ['sometimes', 'nullable', 'integer', 'min:0'],
            'catalog_category' => ['sometimes', 'nullable', 'string', 'max:120'],
            'brand' => ['sometimes', 'nullable', 'string', 'max:120'],
            'rating' => ['sometimes', 'nullable', 'numeric', 'min:0', 'max:5'],
            'catalog_sort_order' => ['sometimes', 'nullable', 'integer', 'min:0'],
            'warehouse' => ['sometimes', 'nullable', 'string', 'max:80'],
            'warehouse_row' => ['sometimes', 'nullable', 'string', 'max:80'],
            'warehouse_section' => ['sometimes', 'nullable', 'string', 'max:80'],
        ]);

        $product->fill($validated);
        $product->save();

        return $this->transform($product);
    }

    public function destroy(string $id)
    {
        $product = Product::find($id);
        if (! $product) {
            abort(404);
        }

        $product->delete();

        return response()->json(['message' => 'Product deleted']);
    }

    public function updateStock(Request $request, string $id)
    {
        $validated = $request->validate([
            'stock_quantity' => ['required', 'integer', 'min:0'],
        ]);

        $product = Product::find($id);
        if (! $product) {
            abort(404);
        }

        $product->stock_quantity = $validated['stock_quantity'];
        $product->save();

        return $this->transform($product);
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
            'spec_line' => $p->spec_line,
            'spec_detail' => $p->spec_detail,
            'icon' => $p->icon,
            'sort_order' => $p->sort_order,
            'catalog_category' => $p->catalog_category,
            'brand' => $p->brand,
            'rating' => $p->rating,
            'catalog_sort_order' => $p->catalog_sort_order,
            'warehouse' => $p->warehouse,
            'warehouse_row' => $p->warehouse_row,
            'warehouse_section' => $p->warehouse_section,
        ];
    }
}
