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
                'id' => (string) $c->getKey(),
                'name' => (string) $c->name,
                'slug' => (string) $c->slug,
            ])->values()
        );
    }
}
