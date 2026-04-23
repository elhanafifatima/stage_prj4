<?php

namespace App\Support;

/**
 * Large offline fallback list of unique image URLs (CC-licensed via Openverse / Flickr etc.).
 * Generated in-repo as database/data/curated_product_images.json (300+ entries).
 */
final class CuratedProductImagePool
{
    private static ?array $urls = null;

    /**
     * @return list<string>
     */
    public static function urls(): array
    {
        if (self::$urls !== null) {
            return self::$urls;
        }

        $path = database_path('data/curated_product_images.json');
        if (is_readable($path)) {
            $raw = file_get_contents($path);
            $decoded = json_decode($raw, true);
            if (is_array($decoded)) {
                $clean = array_values(array_filter($decoded, function ($u) {
                    if (! is_string($u) || ! str_starts_with($u, 'http')) {
                        return false;
                    }
                    $l = strtolower($u);

                    return ! preg_match(
                        '/cake|birthday|wedding|cupcake|dessert|recipe|foodie|baby.?shower|christmas.?tree|'
                        .'clothing|apparel|fashion|footwear|sneaker|jeans|t-?shirt|dress|wardrobe|'
                        .'\\bbook\\b|novel|paperback|bookshelf|library|magazine\\b/i',
                        $l,
                    );
                }));

                return self::$urls = $clean;
            }
        }

        return self::$urls = self::minimalFallback();
    }

    /**
     * @return list<string>
     */
    private static function minimalFallback(): array
    {
        return [
            'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=1920&q=85',
            'https://images.unsplash.com/photo-1502920917128-1aa500764cbd?auto=format&fit=crop&w=1920&q=85',
            'https://images.unsplash.com/photo-1587825140708-dfaf72ae4b04?auto=format&fit=crop&w=1920&q=85',
            'https://images.unsplash.com/photo-1557597774-9d273605dfa9?auto=format&fit=crop&w=1920&q=85',
            'https://images.unsplash.com/photo-1518709268805-4e9042af2176?auto=format&fit=crop&w=1920&q=85',
            'https://images.unsplash.com/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&w=1920&q=85',
            'https://images.unsplash.com/photo-1606983340126-99ab4feaa64a?auto=format&fit=crop&w=1920&q=85',
            'https://images.unsplash.com/photo-1452587925148-ce544e77e70d?auto=format&fit=crop&w=1920&q=85',
        ];
    }
}
