<?php

namespace App\Services;

use App\Support\ProductPublicImageLocator;

/**
 * Recursively lists product images under frontend/public/images/products for known category folders.
 */
final class CatalogFilesystemImageScanner
{
    /**
     * @param  list<string>  $folderNames  Exact subdirectory names under images/products
     * @return array<string, list<string>> folder => list of relative paths inside that folder (may contain '/')
     */
    public function scanByFolders(string $frontendPublicRoot, array $folderNames): array
    {
        $base = rtrim($frontendPublicRoot, DIRECTORY_SEPARATOR)
            .DIRECTORY_SEPARATOR.'images'.DIRECTORY_SEPARATOR.'products';

        $out = [];
        foreach ($folderNames as $folder) {
            $folder = trim($folder, '/');
            if ($folder === '') {
                continue;
            }
            $out[$folder] = [];
            $abs = $base.DIRECTORY_SEPARATOR.str_replace('/', DIRECTORY_SEPARATOR, $folder);
            if (! is_dir($abs)) {
                continue;
            }
            foreach (ProductPublicImageLocator::listImageRelativePathsRecursive($abs) as $rel) {
                if ($rel === '' || str_contains($rel, '..')) {
                    continue;
                }
                $out[$folder][] = str_replace(DIRECTORY_SEPARATOR, '/', $rel);
            }
            sort($out[$folder], SORT_STRING);
        }

        return $out;
    }

    public function publicUrl(string $folderOnDisk, string $relativeInsideFolder): string
    {
        $folderOnDisk = trim($folderOnDisk, '/');
        $rel = trim(str_replace('\\', '/', $relativeInsideFolder), '/');

        return '/images/products/'.$folderOnDisk.'/'.$rel;
    }
}
