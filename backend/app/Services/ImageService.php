<?php

namespace App\Services;

use App\Models\Product;
use App\Support\CuratedProductImagePool;
use App\Support\ProductImageKeywordMapper;
use Illuminate\Support\Facades\Cache;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

final class ImageService
{
    private const CACHE_TTL_SECONDS = 3600;

    private const MIN_BYTES = 8000;

    /** Openverse often lacks very large assets; 800×600 keeps enough signal without emptying results. */
    private const OPENVERSE_MIN_W = 800;

    private const OPENVERSE_MIN_H = 600;

    public function __construct(
        private readonly ProductImageKeywordMapper $mapper,
    ) {}

    public function searchQuery(Product $product): string
    {
        return $this->mapper->searchQuery($product);
    }

    /**
     * Merge candidates from several product-specific queries (reduces duplicate stock across catalog).
     *
     * @return list<string>
     */
    public function fetchCandidateUrlsForProduct(Product $product, int $openversePages = 6): array
    {
        $queries = $this->mapper->searchQueries($product);
        $merged = [];
        $seenCanonical = [];

        foreach ($queries as $query) {
            foreach ($this->fetchImages($query, $openversePages) as $u) {
                $ck = UsedProductImageRegistry::key($u);
                if ($ck === '' || isset($seenCanonical[$ck])) {
                    continue;
                }
                $seenCanonical[$ck] = true;
                $merged[] = $u;
            }
        }

        return $merged;
    }

    /**
     * Ordered candidate URLs for a search query (APIs first), deduplicated.
     *
     * @return list<string>
     */
    public function fetchImages(string $query, int $openversePages = 3): array
    {
        $key = 'product_img_fetch:v3:'.sha1(strtolower(trim($query)).':'.$openversePages);

        return Cache::remember($key, self::CACHE_TTL_SECONDS, function () use ($query, $openversePages) {
            $out = [];
            $seen = [];

            foreach ($this->fetchFromUnsplash($query) as $u) {
                if (! isset($seen[$u])) {
                    $seen[$u] = true;
                    $out[] = $u;
                }
            }
            foreach ($this->fetchFromPexels($query) as $u) {
                if (! isset($seen[$u])) {
                    $seen[$u] = true;
                    $out[] = $u;
                }
            }
            foreach ($this->fetchFromWikimediaCommons($query) as $u) {
                if (! isset($seen[$u])) {
                    $seen[$u] = true;
                    $out[] = $u;
                }
            }
            for ($page = 1; $page <= $openversePages; $page++) {
                foreach ($this->fetchFromOpenverse($query, $page) as $u) {
                    if (! isset($seen[$u])) {
                        $seen[$u] = true;
                        $out[] = $u;
                    }
                }
            }

            return $out;
        });
    }

    /**
     * @return list<string>
     */
    public function fetchCuratedShuffled(int $seed): array
    {
        $all = CuratedProductImagePool::urls();
        if ($all === []) {
            return [];
        }
        $copy = $all;
        mt_srand($seed);
        shuffle($copy);
        mt_srand();

        return $copy;
    }

    /**
     * Cheap URL-string filter for the curated pool (paths sometimes leak food/party keywords).
     */
    public function urlHeuristicOffTopic(string $url): bool
    {
        $l = strtolower($url);

        return (bool) preg_match(
            '/cake|birthday|wedding|cupcake|dessert|recipe|foodie|baby.?shower|christmas.?tree|'
            .'clothing|apparel|fashion|footwear|sneaker|jeans|t-?shirt|dress|wardrobe|textile|'
            .'\\bbook\\b|novel|paperback|bookshelf|library|magazine\\b|'
            .'makeup|cosmetic|lipstick|manicure|pedicure|hairstyle|'
            .'yoga.?mat|gym.?wear|sportswear|runway|lingerie|'
            .'\\bpet\\b|puppy|kitten|\\bcat\\b|dog\\b|horse|livestock|'
            .'golf|surfing|skiing|beach.?volleyball|'
            .'sunset\\b|landscape\\b|mountain\\ ?peak|flower\\b|garden\\ ?rose|'
            .'wheat\\ ?field|vineyard|winery/i',
            $l,
        );
    }

    public function validateImageUrl(string $url): bool
    {
        if (! filter_var($url, FILTER_VALIDATE_URL)) {
            return false;
        }

        if (! str_starts_with(strtolower($url), 'http')) {
            return false;
        }

        $timeout = (int) config('services.image_fetch.validate_timeout', 20);

        try {
            $response = $this->httpClient()
                ->timeout($timeout)
                ->withHeaders(['User-Agent' => $this->httpUserAgent().' (validator)'])
                ->head($url);

            if ($response->successful()) {
                $typeRaw = strtolower((string) $response->header('Content-Type'));
                $typeMain = trim(explode(';', $typeRaw, 2)[0]);

                if ($typeMain !== '' && (str_contains($typeMain, 'text/') || str_contains($typeMain, 'html') || str_contains($typeMain, 'json'))) {
                    return false;
                }

                $looksBinary = $typeMain !== '' && (str_contains($typeMain, 'image') || str_contains($typeMain, 'octet-stream'));
                $len = (int) $response->header('Content-Length');

                if ($looksBinary) {
                    if ($len > 0 && $len < self::MIN_BYTES) {
                        return $this->validateImageUrlViaRange($url, $timeout);
                    }

                    return true;
                }

                return $this->validateImageUrlViaRange($url, $timeout);
            }

            return $this->validateImageUrlViaRange($url, $timeout);
        } catch (\Throwable $e) {
            Log::debug('Image URL validation failed', ['url' => $url, 'error' => $e->getMessage()]);

            return false;
        }
    }

    /**
     * Fetch first bytes (Range) when HEAD is missing, wrong, or reports a tiny payload.
     */
    private function validateImageUrlViaRange(string $url, int $timeout): bool
    {
        try {
            $response = $this->httpClient()
                ->timeout($timeout)
                ->withHeaders([
                    'User-Agent' => $this->httpUserAgent().' (validator)',
                    'Range' => 'bytes=0-65535',
                ])
                ->get($url);

            if (! $response->successful() && $response->status() !== 206) {
                return false;
            }

            $body = $response->body();
            if (strlen($body) > 2_000_000) {
                $body = substr($body, 0, 65536);
            }

            if ($body === '' || strlen($body) < 12) {
                return false;
            }

            if ($this->binaryLooksLikeImage($body)) {
                return true;
            }

            $type = strtolower((string) $response->header('Content-Type'));
            if (str_contains($type, 'image') || str_contains($type, 'octet-stream')) {
                return strlen($body) >= 256;
            }

            return false;
        } catch (\Throwable $e) {
            Log::debug('Image URL range validation failed', ['url' => $url, 'error' => $e->getMessage()]);

            return false;
        }
    }

    private function binaryLooksLikeImage(string $bin): bool
    {
        if (strlen($bin) < 3) {
            return false;
        }
        if ($bin[0] === "\xFF" && $bin[1] === "\xD8" && $bin[2] === "\xFF") {
            return true;
        }
        if (str_starts_with($bin, "\x89PNG\r\n\x1a\n")) {
            return true;
        }
        if (str_starts_with($bin, 'GIF87a') || str_starts_with($bin, 'GIF89a')) {
            return true;
        }
        if (strlen($bin) >= 12 && str_starts_with($bin, 'RIFF') && substr($bin, 8, 4) === 'WEBP') {
            return true;
        }

        return false;
    }

    private function httpUserAgent(): string
    {
        $ua = config('services.image_fetch.user_agent');

        return is_string($ua) && $ua !== '' ? $ua : 'OpticPrecision/1.0 PHP';
    }

    private function httpClient(): PendingRequest
    {
        $verify = (bool) config('services.image_fetch.verify_ssl', true);
        $timeout = (int) config('services.image_fetch.timeout', 25);

        return Http::timeout($timeout)
            ->withOptions([
                'verify' => $verify,
                'allow_redirects' => true,
            ])
            ->withHeaders([
                'User-Agent' => $this->httpUserAgent(),
            ]);
    }

    /**
     * @return list<string>
     */
    private function fetchFromUnsplash(string $query): array
    {
        $accessKey = config('services.unsplash.access_key');
        if (! is_string($accessKey) || $accessKey === '') {
            return [];
        }

        try {
            $res = $this->httpClient()
                ->withHeaders([
                    'Authorization' => 'Client-ID '.$accessKey,
                    'Accept' => 'application/json',
                ])
                ->get('https://api.unsplash.com/search/photos', [
                    'query' => $query,
                    'per_page' => 30,
                    'orientation' => 'squarish',
                ]);

            if (! $res->successful()) {
                return [];
            }

            $urls = [];
            foreach ($res->json('results') ?? [] as $row) {
                $text = strtolower((string) (($row['description'] ?? '').' '.($row['alt_description'] ?? '')));
                if ($this->metadataLooksOffTopic($text)) {
                    continue;
                }
                $u = $row['urls']['regular'] ?? $row['urls']['full'] ?? null;
                if (is_string($u)) {
                    $urls[] = $this->upgradeUnsplashSize($u);
                }
            }

            return $urls;
        } catch (\Throwable $e) {
            Log::warning('Unsplash fetch failed', ['query' => $query, 'error' => $e->getMessage()]);

            return [];
        }
    }

    private function upgradeUnsplashSize(string $url): string
    {
        $parts = parse_url($url);
        if ($parts === false) {
            return $url;
        }

        $q = [];
        if (! empty($parts['query'])) {
            parse_str($parts['query'], $q);
        }
        $q['w'] = max((int) ($q['w'] ?? 0), 1920);
        $q['q'] = max((int) ($q['q'] ?? 0), 85);
        $q['auto'] = 'format';
        $q['fit'] = 'crop';

        $scheme = $parts['scheme'] ?? 'https';
        $host = $parts['host'] ?? '';
        $path = $parts['path'] ?? '';

        return $scheme.'://'.$host.$path.'?'.http_build_query($q);
    }

    /**
     * @return list<string>
     */
    private function fetchFromPexels(string $query): array
    {
        $key = config('services.pexels.api_key');
        if (! is_string($key) || $key === '') {
            return [];
        }

        try {
            $res = $this->httpClient()
                ->withHeaders([
                    'Authorization' => $key,
                    'Accept' => 'application/json',
                ])
                ->get('https://api.pexels.com/v1/search', [
                    'query' => $query,
                    'per_page' => 30,
                    'size' => 'large',
                ]);

            if (! $res->successful()) {
                return [];
            }

            $urls = [];
            foreach ($res->json('photos') ?? [] as $row) {
                $text = strtolower((string) ($row['alt'] ?? ''));
                if ($this->metadataLooksOffTopic($text)) {
                    continue;
                }
                $u = $row['src']['large2x'] ?? $row['src']['large'] ?? null;
                if (is_string($u)) {
                    $urls[] = $u;
                }
            }

            return $urls;
        } catch (\Throwable $e) {
            Log::warning('Pexels fetch failed', ['query' => $query, 'error' => $e->getMessage()]);

            return [];
        }
    }

    /**
     * No API key; requires a descriptive User-Agent (set on httpClient). May be blocked by Cloudflare from some hosts.
     *
     * @return list<string>
     */
    private function fetchFromWikimediaCommons(string $query): array
    {
        $q = trim($query);
        if (function_exists('mb_strlen') && mb_strlen($q) > 200) {
            $q = mb_substr($q, 0, 200);
        } elseif (strlen($q) > 200) {
            $q = substr($q, 0, 200);
        }

        try {
            $res = $this->httpClient()
                ->get('https://commons.wikimedia.org/w/api.php', [
                    'action' => 'query',
                    'format' => 'json',
                    'generator' => 'search',
                    'gsrsearch' => $q,
                    'gsrlimit' => 20,
                    'gsrnamespace' => 6,
                    'prop' => 'imageinfo',
                    'iiprop' => 'url|size|mime',
                    'iiurlwidth' => 1600,
                ]);

            if (! $res->successful()) {
                return [];
            }

            $pages = $res->json('query.pages');
            if (! is_array($pages)) {
                return [];
            }

            $urls = [];
            foreach ($pages as $page) {
                if (! is_array($page)) {
                    continue;
                }
                $title = (string) ($page['title'] ?? '');
                $ii = $page['imageinfo'][0] ?? null;
                if (! is_array($ii)) {
                    continue;
                }
                $mime = strtolower((string) ($ii['mime'] ?? ''));
                if ($mime !== '' && ! str_starts_with($mime, 'image/')) {
                    continue;
                }
                if (str_contains($mime, 'svg')) {
                    continue;
                }
                $w = (int) ($ii['width'] ?? 0);
                $h = (int) ($ii['height'] ?? 0);
                if ($w < self::OPENVERSE_MIN_W || $h < self::OPENVERSE_MIN_H) {
                    continue;
                }
                if ($this->metadataLooksOffTopic($title)) {
                    continue;
                }
                $u = $ii['thumburl'] ?? $ii['url'] ?? null;
                if (! is_string($u) || ! str_starts_with($u, 'http')) {
                    continue;
                }
                $urls[] = $u;
            }

            return $urls;
        } catch (\Throwable $e) {
            Log::warning('Wikimedia Commons fetch failed', ['query' => $query, 'error' => $e->getMessage()]);

            return [];
        }
    }

    /**
     * @return list<string>
     */
    private function fetchFromOpenverse(string $query, int $page): array
    {
        $q = trim($query);
        if (function_exists('mb_strlen') && mb_strlen($q) > 240) {
            $q = mb_substr($q, 0, 240);
        } elseif (strlen($q) > 240) {
            $q = substr($q, 0, 240);
        }

        try {
            $res = $this->httpClient()
                ->withHeaders(['Accept' => 'application/json'])
                ->get('https://api.openverse.org/v1/images/', [
                    'q' => $q,
                    'page' => $page,
                    'page_size' => 20,
                ]);

            if (! $res->successful()) {
                return [];
            }

            $urls = [];
            foreach ($res->json('results') ?? [] as $row) {
                $w = (int) ($row['width'] ?? 0);
                $h = (int) ($row['height'] ?? 0);
                $u = $row['url'] ?? null;
                if (! is_string($u) || $w < self::OPENVERSE_MIN_W || $h < self::OPENVERSE_MIN_H) {
                    continue;
                }
                $title = (string) ($row['title'] ?? '');
                $tagStr = '';
                if (isset($row['tags']) && is_array($row['tags'])) {
                    foreach ($row['tags'] as $t) {
                        if (is_array($t) && isset($t['name'])) {
                            $tagStr .= ' '.(string) $t['name'];
                        }
                    }
                }
                if ($this->metadataLooksOffTopic($title.' '.$tagStr)) {
                    continue;
                }
                $urls[] = $u;
            }

            return $urls;
        } catch (\Throwable $e) {
            Log::warning('Openverse fetch failed', ['query' => $query, 'page' => $page, 'error' => $e->getMessage()]);

            return [];
        }
    }

    private function metadataLooksOffTopic(string $text): bool
    {
        $t = strtolower($text);
        if ($t === '') {
            return false;
        }

        return (bool) preg_match(
            '/\b(birthday|wedding|groom|bride|cupcake|\bcake\b|dessert|recipe|bakery|food blog|baby shower|christmas tree|easter egg|puppy|kitten|makeup tutorial|nail art|'
            .'fashion|runway|clothing|apparel|jeans|t-?shirt|sneakers?|footwear|dress|lingerie|textile|'
            .'novel|paperback|bookshelf|library|book club|'
            .'yoga|pilates|gym wear|sportswear|athleisure|'
            .'pet\b|dog\b|\bcat\b|golf\b|surfing|flower\b|sunset\b|vineyard)\b/u',
            $t,
        );
    }
}
