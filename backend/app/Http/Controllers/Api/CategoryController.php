<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Category;

class CategoryController extends Controller
{
    public function index()
    {
        $rows = Category::query()->orderBy('name')->get();

        return response()->json(
            $rows->map(fn (Category $c) => [
                // Use slug as stable filter key for product category filtering.
                'id' => (string) $c->slug,
                'name' => (string) $c->name,
                'slug' => (string) $c->slug,
                'filter_value' => (string) $c->slug,
                'source_id' => (string) $c->getKey(),
            ])->values()
        );
    }
}
