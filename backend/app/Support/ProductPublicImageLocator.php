<?php

namespace App\Support;

use App\Models\Product;

/**
 * Resolves product image files under frontend/public and backend/public.
 */
final class ProductPublicImageLocator
{
    public static function frontendPublicRoot(): string
    {
        return base_path('..'.DIRECTORY_SEPARATOR.'frontend'.DIRECTORY_SEPARATOR.'public');
    }

    public static function exists(string $publicPath): bool
    {
        $t = self::normalizeProductImagePublicUrl($publicPath);
        $path = self::publicPathFromUrl($t) ?? (str_starts_with($t, '/images/') ? $t : null);

        return $path !== null && self::existsPublicPath($path);
    }

    /**
     * Trim, strip accidental Windows backslashes in URL strings, collapse duplicate slashes.
     */
    public static function normalizeProductImagePublicUrl(string $url): string
    {
        if (! is_string($url) || strlen($url) > 512) {
            return '';
        }

        $t = trim(str_replace('\\', '/', $url));
        if ($t === '') {
            return '';
        }
        $t = preg_replace('#/+#', '/', $t) ?? $t;

        return $t;
    }

    /**
     * @return list<string> Possible on-disk first path segments under /images/products/
     */
    public static function diskFolderAliasCandidates(string $firstSegment): array
    {
        $firstSegment = trim(str_replace('\\', '/', $firstSegment), '/');
        if ($firstSegment === '') {
            return [];
        }

        $snake = strtolower(str_replace('-', '_', $firstSegment));
        $kebab = str_replace('_', '-', $snake);

        $out = [$firstSegment, $snake, $kebab];

        foreach ((array) config('product_catalog.folder_to_catalog', []) as $diskFolder => $catalog) {
            $catSnake = strtolower(str_replace('-', '_', (string) $catalog));
            if ($catSnake === $snake || $diskFolder === $firstSegment || $diskFolder === $kebab) {
                $out[] = (string) $diskFolder;
            }
        }

        foreach ((array) config('product_catalog.catalog_to_folder', []) as $catKey => $diskFromConfig) {
            if (strtolower(str_replace('-', '_', (string) $catKey)) === $snake) {
                $out[] = (string) $diskFromConfig;
            }
        }

        return array_values(array_unique(array_filter($out)));
    }

    /**
     * Find first relative path (within $folderOnDisk) whose basename matches $basename (case-insensitive).
     */
    public static function findRelativePathByBasenameUnderFolder(string $folderOnDisk, string $basename): ?string
    {
        $folderOnDisk = trim(str_replace('\\', '/', $folderOnDisk), '/');
        $want = strtolower(basename($basename));
        if ($want === '') {
            return null;
        }

        $roots = array_unique(array_filter([
            self::frontendPublicRoot().DIRECTORY_SEPARATOR.'images'.DIRECTORY_SEPARATOR.'products'.DIRECTORY_SEPARATOR.$folderOnDisk,
            public_path('images'.DIRECTORY_SEPARATOR.'products'.DIRECTORY_SEPARATOR.$folderOnDisk),
        ]));

        foreach ($roots as $abs) {
            if (! is_dir($abs)) {
                continue;
            }
            foreach (self::listImageRelativePathsRecursive($abs) as $rel) {
                if (strtolower(basename($rel)) === $want) {
                    return str_replace('\\', '/', $rel);
                }
            }
        }

        return null;
    }

    /**
     * If $publicPath does not exist on disk, try folder alias swaps and basename search under catalog folders.
     */
    public static function resolveToExistingPublicUrl(string $publicPath, ?Product $product = null): ?string
    {
        $path = self::normalizeProductImagePublicUrl($publicPath);
        if ($path === '') {
            return null;
        }
        if (self::exists($path)) {
            return $path;
        }
        if (! str_starts_with($path, '/images/products/')) {
            return null;
        }

        $rest = trim(substr($path, strlen('/images/products/')), '/');
        if ($rest === '') {
            return null;
        }

        $parts = explode('/', $rest, 2);
        $folderSeg = $parts[0] ?? '';
        $suffix = $parts[1] ?? '';

        foreach (self::diskFolderAliasCandidates($folderSeg) as $folder) {
            $try = '/images/products/'.$folder.($suffix !== '' ? '/'.$suffix : '');
            if (self::exists($try)) {
                return self::normalizeProductImagePublicUrl($try);
            }
        }

        if ($suffix !== '') {
            $file = basename($suffix);
            foreach (self::diskFolderAliasCandidates($folderSeg) as $folder) {
                $rel = self::findRelativePathByBasenameUnderFolder($folder, $file);
                if ($rel !== null) {
                    return self::normalizeProductImagePublicUrl('/images/products/'.$folder.'/'.$rel);
                }
            }
        }

        if ($product !== null) {
            $catalog = trim((string) ($product->catalog_category ?? $product->category_key ?? ''));
            if ($catalog !== '') {
                $mapped = ProductImagePaths::folderSlugFromCategoryKey($catalog);
                $folders = array_unique(array_merge([$mapped], self::diskFolderAliasCandidates($mapped)));
                $file = $suffix !== '' ? basename($suffix) : '';
                if ($file !== '') {
                    foreach ($folders as $folder) {
                        $rel = self::findRelativePathByBasenameUnderFolder($folder, $file);
                        if ($rel !== null) {
                            return self::normalizeProductImagePublicUrl('/images/products/'.$folder.'/'.$rel);
                        }
                    }
                }
            }
        }

        return null;
    }

    /**
     * Accepts a relative /images/... path or an absolute app URL pointing at /images/...
     */
    public static function publicPathFromUrl(string $maybeAbsolute): ?string
    {
        $url = self::normalizeProductImagePublicUrl($maybeAbsolute);
        if ($url === '') {
            return null;
        }
        if (str_starts_with($url, '/images/')) {
            return $url;
        }
        if (preg_match('#^https?://[^/]+(/images/.+)$#i', $url, $m)) {
            return $m[1];
        }

        return null;
    }

    public static function existsPublicPath(string $publicPath): bool
    {
        $relative = ltrim($publicPath, '/\\');
        if ($relative === '') {
            return false;
        }

        $relFs = str_replace('/', DIRECTORY_SEPARATOR, $relative);
        $frontend = self::frontendPublicRoot().DIRECTORY_SEPARATOR.$relFs;
        $backend = public_path($relFs);

        return is_file($frontend) || is_file($backend);
    }

    /**
     * True when /images/products/{folder}/... has more than one path segment after the folder (nested file).
     */
    public static function productImagePathIsNested(string $path): bool
    {
        $path = self::normalizeProductImagePublicUrl($path);
        if (! str_starts_with($path, '/images/products/')) {
            return false;
        }

        $rest = substr($path, strlen('/images/products/'));
        $rest = trim($rest, '/');
        if ($rest === '') {
            return false;
        }

        $parts = array_values(array_filter(explode('/', $rest), fn ($p) => $p !== ''));

        return count($parts) > 2;
    }

    /**
     * @return list<string> relative paths under $absoluteBase using '/' (no leading slash)
     */
    public static function listImageRelativePathsRecursive(string $absoluteBase): array
    {
        $absoluteBase = rtrim($absoluteBase, '/\\');
        if ($absoluteBase === '' || ! is_dir($absoluteBase)) {
            return [];
        }

        $out = [];
        $iterator = new \RecursiveIteratorIterator(
            new \RecursiveDirectoryIterator($absoluteBase, \FilesystemIterator::SKIP_DOTS)
        );

        foreach ($iterator as $fileInfo) {
            if (! $fileInfo->isFile()) {
                continue;
            }
            $name = $fileInfo->getFilename();
            if (! preg_match('/\.(jpg|jpeg|png|webp|svg|avif)$/i', $name)) {
                continue;
            }
            $abs = $fileInfo->getPathname();
            $rel = ltrim(str_replace($absoluteBase, '', $abs), DIRECTORY_SEPARATOR);
            $rel = str_replace(DIRECTORY_SEPARATOR, '/', $rel);
            if ($rel !== '' && ! str_contains($rel, '..')) {
                $out[] = $rel;
            }
        }

        sort($out, SORT_STRING);

        return $out;
    }
}
