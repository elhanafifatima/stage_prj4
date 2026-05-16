<?php

namespace App\Support;

use App\Models\Product;
use App\Services\CategoryProductImageService;

final class ProductImageResolver
{
    /** @var array<string, list<string>> */
    private const KEYWORD_HINTS = [
        'storage_devices' => ['ssd', 'nvme', 'm.2', 'hdd', 'hard drive', 'storage', 'nas', 'sata', 'surveillance drive'],
        'surveillance_cameras' => ['camera', 'cctv', 'ptz', 'dome', 'bullet', 'ip cam', 'surveillance camera'],
        'sensor_modules' => ['sensor', 'module', 'detector', 'relay', 'pcb', 'board', 'arduino', 'esp32'],
        'cinema_lenses' => ['lens', 'optics', 'zoom lens', 'prime lens', 'cine'],
        'access_control' => ['access control', 'card reader', 'badge', 'turnstile', 'door controller', 'intercom'],
        'dvr_nvr_systems' => ['dvr', 'nvr', 'xvr', 'recorder', 'video recorder'],
        'networking_equipment' => ['switch', 'router', 'poe', 'network', 'ethernet', 'patch panel'],
    ];

    public function __construct(
        private readonly CategoryProductImageService $categoryImageService
    ) {}

    public function resetRotationState(): void
    {
        $this->categoryImageService->resetRotationState();
    }

    public function resolve(Product $product, string $categoryKey, string $categoryLabel, int $position = 0, bool $keepExisting = true): string
    {
        $fromName = ProductImagePaths::pathForProduct($product);
        if ($fromName !== null && $this->localFileExists($fromName)) {
            return $fromName;
        }

        $preferred = trim((string) ($product->image_url ?? ''));
        if ($keepExisting && $this->isUsableProductSpecificPath($preferred)) {
            return $preferred;
        }

        $filename = trim((string) ($product->image_filename ?? ''));
        if ($keepExisting && $filename !== '' && $this->localFileExists('/images/products/'.$filename)) {
            $path = '/images/products/'.$filename;

            return $path;
        }

        $semanticKey = $this->inferSemanticKey($product, $categoryKey, $categoryLabel);
        $seed = (string) $product->getKey().':'.(string) ($product->sku ?? '').':'.$position;
        $direct = $this->categoryImageService->assignForProduct($semanticKey, $seed);
        if ($direct !== '') {
            return $direct;
        }

        return $this->categoryImageService->defaultImagePath();
    }

    private function isUsableProductSpecificPath(string $path): bool
    {
        $path = trim($path);
        if ($path === '') {
            return false;
        }
        $lower = strtolower($path);
        if (str_contains($lower, 'unsplash.com') || str_contains($lower, 'placehold.co')) {
            return false;
        }
        if (! Product::imageUrlPassesPolicy($path)) {
            return false;
        }
        if (str_starts_with($lower, 'http://') || str_starts_with($lower, 'https://')) {
            return true;
        }
        if (str_starts_with($path, '/images/products/')) {
            return true;
        }
        if ($path === $this->categoryImageService->defaultImagePath()) {
            return true;
        }

        return str_starts_with($path, '/images/categories/')
            || str_starts_with($path, '/images/generated/')
            || str_starts_with($path, '/images/default/');
    }

    private function inferSemanticKey(Product $product, string $categoryKey, string $categoryLabel): string
    {
        $haystack = strtolower(trim(implode(' ', [
            (string) $product->name,
            (string) $product->model,
            (string) $product->description,
            (string) $product->category,
            (string) $product->category_id,
            (string) ($product->category_key ?? ''),
            (string) $product->catalog_category,
            $categoryKey,
            $categoryLabel,
        ])));

        foreach (self::KEYWORD_HINTS as $semanticKey => $needles) {
            foreach ($needles as $needle) {
                if (str_contains($haystack, strtolower($needle))) {
                    return $semanticKey;
                }
            }
        }

        return $this->categoryImageService->canonicalCategoryKey($categoryKey)
            ?? $this->categoryImageService->canonicalCategoryKey($categoryLabel)
            ?? 'surveillance_cameras';
    }

    private function localFileExists(string $publicPath): bool
    {
        return ProductPublicImageLocator::exists($publicPath);
    }
}
