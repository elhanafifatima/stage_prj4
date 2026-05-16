<?php

namespace App\Services;

/**
 * Lists image files under frontend/public/images/products/{category-folder}/...
 */
final class PublicImageProductScanner
{
    /**
     * @return list<string> relative Unix paths: "{folder}/{filename}" under images/products
     */
    public function scan(string $frontendPublicRoot): array
    {
        $base = rtrim($frontendPublicRoot, DIRECTORY_SEPARATOR).DIRECTORY_SEPARATOR.'images'.DIRECTORY_SEPARATOR.'products';
        if (! is_dir($base)) {
            return [];
        }

        $exts = array_map('strtolower', (array) config('product_assets_import.extensions', ['jpg', 'jpeg', 'png', 'webp', 'avif', 'svg']));
        $skipNames = array_map('strtolower', (array) config('product_assets_import.skip_filenames', []));

        $out = [];
        foreach (scandir($base) ?: [] as $entry) {
            if ($entry === '.' || $entry === '..') {
                continue;
            }
            $sub = $base.DIRECTORY_SEPARATOR.$entry;
            if (! is_dir($sub)) {
                continue;
            }

            foreach (scandir($sub) ?: [] as $file) {
                if ($file === '.' || $file === '..') {
                    continue;
                }
                $abs = $sub.DIRECTORY_SEPARATOR.$file;
                if (! is_file($abs)) {
                    continue;
                }
                $ext = strtolower(pathinfo($file, PATHINFO_EXTENSION));
                if (! in_array($ext, $exts, true)) {
                    continue;
                }
                if (in_array(strtolower($file), $skipNames, true)) {
                    continue;
                }
                $unix = str_replace(DIRECTORY_SEPARATOR, '/', $entry.'/'.$file);
                $out[] = $unix;
            }
        }

        sort($out);

        return $out;
    }
}
