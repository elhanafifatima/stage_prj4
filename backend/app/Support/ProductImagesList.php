<?php

namespace App\Support;

use MongoDB\Model\BSONArray;

/**
 * Normalizes product `images` from MongoDB / API input (BSON array, PHP array, or JSON string) to list<string>.
 */
final class ProductImagesList
{
    /**
     * @return list<string>
     */
    public static function coerce(mixed $value): array
    {
        if ($value === null) {
            return [];
        }

        if ($value instanceof BSONArray) {
            $value = iterator_to_array($value, false);
        }

        if ($value instanceof \Traversable && ! is_array($value)) {
            $value = iterator_to_array($value, false);
        }

        if (is_array($value)) {
            $out = [];
            foreach ($value as $item) {
                if (is_string($item)) {
                    $t = trim($item);
                    if ($t !== '') {
                        $out[] = $t;
                    }
                } elseif (is_scalar($item)) {
                    $t = trim((string) $item);
                    if ($t !== '') {
                        $out[] = $t;
                    }
                }
            }

            return array_values($out);
        }

        if (is_string($value)) {
            $trimmed = trim($value);
            if ($trimmed === '') {
                return [];
            }
            $parsed = json_decode($trimmed, true);
            if (is_array($parsed)) {
                return self::coerce($parsed);
            }

            return [$trimmed];
        }

        return [];
    }
}
