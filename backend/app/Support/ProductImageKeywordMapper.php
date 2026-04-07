<?php

namespace App\Support;

use App\Models\Product;

/**
 * Maps product fields to stock-photo search queries (category-first, then name tokens).
 */
final class ProductImageKeywordMapper
{
    /**
     * Short phrases first — stock APIs (especially Openverse) often return nothing for long “still life” strings.
     *
     * @var array<string, list<string>>
     */
    private const CATALOG_CATEGORY_SHORT_QUERIES = [
        'surveillance_cameras' => ['cctv security camera', 'ip dome camera', 'surveillance camera poe'],
        'cine_lenses' => ['cinema camera lens', 'cinematography lens', 'professional camera lens'],
        'sensor_modules' => [
            'pcb circuit board macro',
            'sensor module electronics',
            'infrared sensor hardware',
            'printed circuit board',
            'lidar sensor technology',
            'microcontroller board close-up',
        ],
        'accessories' => ['camera tripod professional', 'camera rig accessories', 'broadcast camera equipment'],
    ];

    /** @var array<string, string> catalog_category slug => richer phrase (used after short queries) */
    private const CATALOG_CATEGORY_QUERIES = [
        'surveillance_cameras' => 'security dome bullet camera poe cctv surveillance',
        'cine_lenses' => 'cinema lens cinematography aperture lens close-up',
        'sensor_modules' => 'thermal sensor pcb lidar lwir electronics macro',
        'accessories' => 'camera rig matte box follow focus broadcast accessories',
    ];

    /** @var array<string, string> lowercase token in name => search boost / override fragment */
    private const NAME_TOKEN_QUERIES = [
        'tv' => 'modern television screen',
        'television' => 'modern television screen',
        'headphone' => 'professional headphones audio',
        'headphones' => 'professional headphones audio',
        'earbud' => 'wireless earbuds product',
        'microphone' => 'studio microphone professional',
        'lens' => 'camera lens optical professional',
        'cine' => 'cinema lens equipment',
        '4k' => '4k video camera professional',
        'poe' => 'network security camera ethernet',
        'sensor' => 'industrial sensor module',
        'module' => 'electronic module circuit board',
        'mount' => 'camera mounting bracket professional',
        'cable' => 'professional av cables braided',
        'hdmi' => 'hdmi cable connector',
        'router' => 'network router professional',
        'hub' => 'usb hub electronics desk',
        'monitor' => 'professional monitor display',
        'tripod' => 'camera tripod professional',
        'gimbal' => 'camera gimbal stabilizer',
        'filter' => 'camera lens filter optical',
        'battery' => 'camera battery pack professional',
        'charger' => 'electronics charger desk',
        'case' => 'hard case equipment professional',
        'dome' => 'dome security camera',
        'bullet' => 'bullet security camera outdoor',
        'ptz' => 'ptz surveillance camera',
        'nvr' => 'network video recorder security',
        'encoder' => 'video encoder hardware',
        'prime' => 'cinema prime lens fast aperture',
        'zoom' => 'zoom lens camera',
        'anamorphic' => 'anamorphic lens cinema',
        'firmware' => 'circuit board microcontroller',
    ];

    public function searchQuery(Product $product): string
    {
        $all = $this->searchQueries($product);

        return $all[0] ?? 'professional optics electronics equipment product';
    }

    /**
     * Several distinct queries per product so APIs return different candidates (less duplication, better match).
     *
     * @return list<string>
     */
    public function searchQueries(Product $product): array
    {
        $catalog = strtolower((string) ($product->catalog_category ?? ''));
        $nameSlug = $this->slugifyProductName($product->name ?? '');
        $sku = $this->slugifySku($product->sku ?? '');

        $queries = [];

        if ($catalog !== '' && isset(self::CATALOG_CATEGORY_SHORT_QUERIES[$catalog])) {
            foreach (self::CATALOG_CATEGORY_SHORT_QUERIES[$catalog] as $short) {
                $queries[] = $short;
                if ($nameSlug !== '') {
                    $queries[] = $short.' '.$nameSlug;
                }
            }
        }

        if ($catalog !== '' && isset(self::CATALOG_CATEGORY_QUERIES[$catalog])) {
            $base = self::CATALOG_CATEGORY_QUERIES[$catalog];
            if ($nameSlug !== '') {
                $queries[] = $base.' '.$nameSlug;
                $queries[] = $nameSlug.' '.$base;
            }
            if ($sku !== '') {
                $queries[] = $base.' '.$sku;
            }
            $queries[] = $base;
        }

        $fromName = $this->queryFromName($product->name ?? '');
        if ($fromName !== null) {
            $queries[] = $nameSlug !== '' ? $fromName.' '.$nameSlug : $fromName;
        }

        $category = strtolower(trim((string) ($product->category ?? '')));
        if ($category !== '') {
            $queries[] = $category.' professional product photography'.($nameSlug !== '' ? ' '.$nameSlug : '');
        }

        if ($queries === []) {
            $queries[] = 'professional optics electronics equipment'.($nameSlug !== '' ? ' '.$nameSlug : '');
        }

        $out = [];
        foreach ($queries as $q) {
            $t = trim($q);
            if ($t !== '' && ! in_array($t, $out, true)) {
                $out[] = $t;
            }
        }

        return $out;
    }

    private function slugifyProductName(string $name): string
    {
        if ($name === '') {
            return '';
        }

        $normalized = strtolower(preg_replace('/(?<!^)[A-Z]/', ' $0', $name));
        $normalized = preg_replace('/[_\-]+/', ' ', $normalized) ?? $normalized;
        $words = preg_split('/[^a-z0-9]+/', $normalized, -1, PREG_SPLIT_NO_EMPTY) ?: [];
        $stop = ['the', 'a', 'an', 'for', 'and', 'with', 'new', 'arrival', 'pro', 'series', 'mark', 'v', 'x', 'ii', 'iii', 'iv'];
        $words = array_values(array_filter(
            $words,
            fn (string $w) => ! in_array($w, $stop, true) && strlen($w) > 1,
        ));

        return trim(implode(' ', array_slice($words, 0, 8)));
    }

    private function slugifySku(string $sku): string
    {
        $s = strtolower(preg_replace('/[^a-zA-Z0-9]+/', ' ', $sku));

        return trim(preg_replace('/\s+/', ' ', $s) ?? '');
    }

    private function queryFromName(?string $name): ?string
    {
        if ($name === null || $name === '') {
            return null;
        }

        $normalized = strtolower(preg_replace('/(?<!^)[A-Z]/', ' $0', $name));
        $normalized = preg_replace('/[_\-]+/', ' ', $normalized) ?? $normalized;
        $words = preg_split('/[^a-z0-9]+/', $normalized, -1, PREG_SPLIT_NO_EMPTY) ?: [];

        $entries = self::NAME_TOKEN_QUERIES;
        uksort($entries, fn (string $a, string $b): int => strlen($b) <=> strlen($a));

        foreach ($entries as $token => $query) {
            if (strlen($token) <= 3) {
                foreach ($words as $w) {
                    if ($w === $token) {
                        return $query;
                    }
                }

                continue;
            }

            foreach ($words as $w) {
                if ($w === $token || str_contains($w, $token)) {
                    return $query;
                }
            }
        }

        return null;
    }
}
