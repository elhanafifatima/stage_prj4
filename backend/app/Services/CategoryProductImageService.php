<?php

namespace App\Services;

use App\Support\ProductPublicImageLocator;

final class CategoryProductImageService
{
    private const DEFAULT_IMAGE = '/images/default-product.jpg';

    /**
     * Semantic category key => one or more public/images/products subfolders.
     *
     * @var array<string, list<string>>
     */
    private const DISK_FOLDERS = [
        'surveillance_cameras' => ['surveillance-cameras'],
        'storage_devices' => ['storage-devices', 'storage_devices'],
        'sensor_modules' => ['sensor-modules'],
        'cinema_lenses' => ['cinema-lenses'],
        'access_control' => ['access_control'],
        'dvr_nvr_systems' => ['dvr_nvr_systems'],
        'networking_equipment' => ['networking_equipment'],
    ];

    /** @var array<string, array<int, string>> cache key => sorted list of /images/products/... URLs */
    private array $cache = [];

    /** @var array<string, int> next rotation index per cache key */
    private array $rotationIndex = [];

    public function defaultImagePath(): string
    {
        return self::DEFAULT_IMAGE;
    }

    public function resetRotationState(): void
    {
        $this->rotationIndex = [];
    }

    /**
     * Map any category slug/label/folder name to a semantic key, or null if unknown.
     */
    public static function semanticKeyFromAny(?string $input): ?string
    {
        if ($input === null || trim($input) === '') {
            return null;
        }

        $n = strtolower(str_replace([' ', '-'], '_', trim($input)));
        $n = preg_replace('/_+/', '_', $n) ?: $n;

        if (array_key_exists($n, self::DISK_FOLDERS)) {
            return $n;
        }

        $trimFolder = trim($input, '/');
        foreach (self::DISK_FOLDERS as $semantic => $folders) {
            foreach ($folders as $folder) {
                if ($folder === $trimFolder || $folder === $n || str_replace('_', '-', $n) === $folder) {
                    return $semantic;
                }
            }
        }

        return null;
    }

    public function canonicalCategoryKey(?string $label): ?string
    {
        return self::semanticKeyFromAny($label);
    }

    public function assignForProduct(?string $category, ?string $seed = null): string
    {
        $semantic = self::semanticKeyFromAny((string) $category);
        if ($semantic === null) {
            return '';
        }

        $folders = self::DISK_FOLDERS[$semantic] ?? [];

        if ($folders === []) {
            return '';
        }

        foreach ($folders as $folder) {
            $cacheKey = $semantic.'|'.$folder;
            if (! isset($this->cache[$cacheKey])) {
                $this->cache[$cacheKey] = $this->collectPublicUrlsForDiskFolder($folder);
            }

            $urls = $this->cache[$cacheKey] ?? [];

            if ($urls === []) {
                continue;
            }

            $index = $this->pickIndex($cacheKey, $urls, $seed);

            return $urls[$index];
        }

        return '';
    }

    /**
     * @return list<string> absolute-style public paths under /images/products/{folder}/...
     */
    private function collectPublicUrlsForDiskFolder(string $folder): array
    {
        $bases = array_unique(array_filter([
            ProductPublicImageLocator::frontendPublicRoot().DIRECTORY_SEPARATOR.'images'.DIRECTORY_SEPARATOR.'products'.DIRECTORY_SEPARATOR.$folder,
            public_path('images'.DIRECTORY_SEPARATOR.'products'.DIRECTORY_SEPARATOR.$folder),
        ]));

        $seen = [];
        foreach ($bases as $abs) {
            foreach (ProductPublicImageLocator::listImageRelativePathsRecursive($abs) as $rel) {
                $url = '/images/products/'.$folder.'/'.$rel;
                $seen[$url] = true;
            }
        }

        $urls = array_keys($seen);
        sort($urls, SORT_STRING);

        return $urls;
    }

    /**
     * @param  list<string>  $urls
     */
    private function pickIndex(string $cacheKey, array $urls, ?string $seed): int
    {
        $count = count($urls);

        if ($count === 0) {
            return 0;
        }

        $seed = $seed === null ? '' : trim($seed);

        if ($seed !== '') {
            $h = crc32($seed);

            return ($h % $count + $count) % $count;
        }

        $i = $this->rotationIndex[$cacheKey] ?? 0;
        $this->rotationIndex[$cacheKey] = ($i + 1) % $count;

        return $i % $count;
    }
}
