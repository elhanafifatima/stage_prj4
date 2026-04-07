<?php

namespace App\Services;

/**
 * Tracks image URLs already assigned so no two products share the same image.
 * Canonical keys merge Unsplash/Pexels/Flickr variants (e.g. different ?w= query params).
 */
final class UsedProductImageRegistry
{
    /** @var array<string, true> */
    private array $used = [];

    /**
     * @param  iterable<string|null>  $existingUrls
     */
    public function __construct(iterable $existingUrls = [])
    {
        foreach ($existingUrls as $url) {
            if (is_string($url) && $url !== '') {
                $this->used[self::key($url)] = true;
            }
        }
    }

    public function isUsed(string $url): bool
    {
        return isset($this->used[self::key($url)]);
    }

    public function register(string $url): void
    {
        $this->used[self::key($url)] = true;
    }

    public static function key(string $url): string
    {
        $trim = strtolower(trim($url));
        if ($trim === '') {
            return '';
        }

        $parts = parse_url($trim) ?: [];
        $host = strtolower((string) ($parts['host'] ?? ''));
        $path = (string) ($parts['path'] ?? '');

        if (str_contains($host, 'images.unsplash.com') && preg_match('#/(photo-[a-z0-9_-]+)#i', $path, $m)) {
            return 'unsplash:'.$m[1];
        }

        if (str_contains($host, 'pexels.com')) {
            if (preg_match('#/photos/(\d+)/#', $path.'/', $m)) {
                return 'pexels:'.$m[1];
            }
            if (preg_match('#pexels-photo-(\d+)#i', $trim, $m)) {
                return 'pexels:'.$m[1];
            }
        }

        if (str_contains($host, 'staticflickr.com') && preg_match('#/\d+/(\d+)_[a-f0-9]+_[a-z]\.#i', $path, $m)) {
            return 'flickr:'.$m[1];
        }

        if (str_contains($host, 'upload.wikimedia.org')) {
            return 'wikimedia:'.md5($path);
        }

        return rtrim($trim, '/');
    }
}
