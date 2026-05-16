<?php

namespace App\Support;

use App\Models\Category;

/**
 * Builds OR conditions for catalog_category / category_key / category_id across snake_case and kebab-case.
 */
final class CatalogCategoryQuery
{
    /**
     * @return list<string>
     */
    public static function variantsFromRouteSegment(string $catalogSegment): array
    {
        $trim = trim($catalogSegment);
        if ($trim === '') {
            return [];
        }

        $snake = mb_strtolower(str_replace('-', '_', $trim), 'UTF-8');
        $kebab = str_replace('_', '-', $snake);

        $out = [$trim, $snake, $kebab];
        foreach ((array) config('product_catalog.slug_aliases.'.$snake, []) as $alias) {
            $a = mb_strtolower(trim((string) $alias), 'UTF-8');
            if ($a === '') {
                continue;
            }
            $out[] = $a;
            $out[] = str_replace('_', '-', $a);
        }

        return array_values(array_unique(array_filter($out)));
    }

    /**
     * Category document _id values whose slug matches any variant (for products that store ObjectId in category_id).
     *
     * @param  list<string>  $variants
     * @return list<string>
     */
    public static function categoryDocumentIdsForSlugVariants(array $variants): array
    {
        $variants = array_values(array_unique(array_filter($variants)));
        if ($variants === []) {
            return [];
        }

        $expanded = [];
        foreach ($variants as $v) {
            $expanded = array_merge($expanded, self::variantsFromRouteSegment((string) $v));
        }
        $variants = array_values(array_unique(array_filter($expanded)));

        $rows = Category::query()
            ->where(function ($q) use ($variants) {
                foreach ($variants as $v) {
                    $q->orWhere('slug', $v)
                        ->orWhere('slug', str_replace('_', '-', $v))
                        ->orWhere('slug', str_replace('-', '_', $v));
                }
            })
            ->get();

        return $rows->map(fn (Category $c) => (string) $c->getKey())->unique()->values()->all();
    }
}
