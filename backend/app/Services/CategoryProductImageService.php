<?php

namespace App\Services;

final class CategoryProductImageService
{
    private const DEFAULT_IMAGE = 'https://source.unsplash.com/1600x1200/?electronics-product-white-background&sig=999999';

    /** @var array<string, string> */
    private const CATEGORY_QUERIES = [
        'surveillance_cameras' => 'cctv-camera,dome-camera,bullet-camera,security-camera,white-background',
        'cinema_lenses' => 'camera-lens,cinema-lens,professional-lens,product-photo,white-background',
        'storage_devices' => 'ssd,hdd,nas,storage-device,product-photo,white-background',
        'sensor_modules' => 'electronic-sensor,module-board,pcb,sensor-board,white-background',
    ];

    /** @var array<string, list<string>> */
    private const CATEGORY_ALIASES = [
        'cinema_lenses' => ['cinema_lenses', 'cine_lenses', 'lenses', 'lens'],
        'surveillance_cameras' => ['surveillance_cameras', 'security_cameras', 'cameras', 'camera'],
        'sensor_modules' => ['sensor_modules', 'electronic_components', 'sensors', 'sensor'],
        'storage_devices' => ['storage_devices', 'storage', 'hdd', 'ssd', 'nas'],
    ];

    /** @var array<string, list<string>> */
    private array $poolCache = [];

    /** @var array<string, list<string>> */
    private array $unusedByCategory = [];

    /** @var array<string, true> */
    private array $assignedUrls = [];

    /**
     * Reset assignment state so new batch starts fresh.
     */
    public function resetRotationState(): void
    {
        $this->unusedByCategory = [];
        $this->assignedUrls = [];
    }

    public function defaultImagePath(): string
    {
        return self::DEFAULT_IMAGE;
    }

    public function canonicalCategoryKey(?string $rawCategory): ?string
    {
        $normalized = $this->normalizeCategory($rawCategory);
        if ($normalized === '') {
            return null;
        }

        foreach (self::CATEGORY_ALIASES as $canonical => $aliases) {
            if (in_array($normalized, $aliases, true)) {
                return $canonical;
            }
        }

        return null;
    }

    public function assignForProduct(?string $category, ?string $seed = null): string
    {
        $canonical = $this->canonicalCategoryKey($category);
        if ($canonical === null) {
            return $this->uniqueRemoteImage(self::DEFAULT_IMAGE, $seed);
        }

        $pool = $this->poolForCategory($canonical);
        while ($pool !== []) {
            if (! isset($this->unusedByCategory[$canonical]) || $this->unusedByCategory[$canonical] === []) {
                $reshuffled = $pool;
                shuffle($reshuffled);
                $this->unusedByCategory[$canonical] = $reshuffled;
            }

            $picked = array_shift($this->unusedByCategory[$canonical]);
            if (! is_string($picked) || $picked === '') {
                continue;
            }
            if (! isset($this->assignedUrls[$picked])) {
                $this->assignedUrls[$picked] = true;

                return $picked;
            }
        }

        $base = 'https://source.unsplash.com/1600x1200/?'.rawurlencode(self::CATEGORY_QUERIES[$canonical] ?? 'electronics-product-white-background');
        return $this->uniqueRemoteImage($base, $seed);
    }

    /**
     * @return list<string>
     */
    public function poolForCategory(string $canonicalCategory): array
    {
        return [];
    }

    private function normalizeCategory(?string $rawCategory): string
    {
        $value = strtolower(trim((string) $rawCategory));
        if ($value === '') {
            return '';
        }

        return str_replace('-', '_', preg_replace('/[^a-z0-9_-]+/', '_', $value) ?? $value);
    }

    private function uniqueRemoteImage(string $baseUrl, ?string $seed = null): string
    {
        $base = str_contains($baseUrl, 'sig=') ? preg_replace('/([?&])sig=\d+/', '$1', $baseUrl) ?? $baseUrl : $baseUrl;
        $separator = str_contains($base, '?') ? '&' : '?';
        $index = abs(crc32((string) ($seed ?? uniqid('', true))));
        for ($i = 0; $i < 5000; $i++) {
            $candidate = rtrim($base, '&?').$separator.'sig='.($index + $i);
            if (! isset($this->assignedUrls[$candidate])) {
                $this->assignedUrls[$candidate] = true;
                return $candidate;
            }
        }

        return rtrim($base, '&?').$separator.'sig='.time();
    }
}
