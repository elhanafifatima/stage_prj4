<?php

namespace App\Services;

use Illuminate\Support\Str;

/**
 * Builds ecommerce-style names, descriptions, and pricing from folder + filename stems.
 */
final class PublicImageProductMetadataGenerator
{
    /**
     * @param  array<string, string>  $labels  catalog_category => display label
     */
    public function __construct(
        private array $labels = [],
    ) {
        $this->labels = $labels !== [] ? $labels : (array) config('product_assets_import.category_labels', []);
    }

    public function categoryLabel(string $catalogCategory): string
    {
        return $this->labels[$catalogCategory] ?? Str::title(str_replace('_', ' ', $catalogCategory));
    }

    public function title(string $catalogCategory, string $folderOnDisk, string $stem, int $sequence): string
    {
        $stem = trim($stem);
        $stemNorm = strtolower(preg_replace('/\.[^.]+$/', '', $stem) ?? $stem);
        $kind = $this->inferKind($catalogCategory, $stemNorm);

        $base = match ($catalogCategory) {
            'access_control' => $kind ?? 'Biometric Access Control Terminal',
            'cinema_lenses' => $kind ?? 'Professional Cinema Lens',
            'dvr_nvr_systems' => $kind ?? 'Network Video Recorder System',
            'networking_equipment' => $kind ?? 'Enterprise Network Switch',
            'sensor_modules' => $kind ?? 'Industrial Sensor Module',
            'storage_devices' => $kind ?? 'Enterprise Storage Drive',
            'surveillance_cameras' => $kind ?? '4K Surveillance Camera',
            default => $kind ?? Str::title(str_replace('_', ' ', $catalogCategory)).' Device',
        };

        $suffix = $this->sequenceSuffix($stemNorm, $sequence);

        return $this->normalizeProductTitle($base.$suffix);
    }

    public function shortDescription(string $title, string $categoryLabel): string
    {
        return "Premium {$categoryLabel} — {$title}. Designed for professional security and AV installations with dependable performance and clean integration.";
    }

    public function price(string $catalogCategory): float
    {
        [$min, $max] = $this->priceRangeCents($catalogCategory);
        $cents = random_int($min, $max);

        return round($cents / 100, 2);
    }

    public function sku(string $importAssetKey): string
    {
        $h = strtoupper(substr(hash('crc32b', $importAssetKey), 0, 8));

        return 'ASSET-'.$h;
    }

    public function slug(string $title, int $sequence): string
    {
        $s = Str::slug($title);
        if ($s === '') {
            $s = 'product';
        }

        return $s.'-'.$sequence;
    }

    /**
     * Sanitize multi-segment paths to a safe single basename (ASCII, hyphens).
     */
    public function safeBasename(string $originalFilename, int $sequence): string
    {
        $ext = strtolower(pathinfo($originalFilename, PATHINFO_EXTENSION));
        $stem = pathinfo($originalFilename, PATHINFO_FILENAME);
        $stem = strtolower((string) $stem);
        $stem = preg_replace('/[^a-z0-9]+/', '-', $stem) ?? '';
        $stem = trim((string) $stem, '-');
        if ($stem === '' || strlen($stem) < 2) {
            $stem = 'item-'.str_pad((string) $sequence, 4, '0', STR_PAD_LEFT);
        }
        if (strlen($stem) > 80) {
            $stem = substr($stem, 0, 80);
            $stem = rtrim($stem, '-');
        }

        return $stem.'.'.$ext;
    }

    private function normalizeProductTitle(string $raw): string
    {
        $t = preg_replace('/\s+/', ' ', trim($raw)) ?? trim($raw);
        $t = Str::title($t);

        return $t;
    }

    private function sequenceSuffix(string $stemNorm, int $sequence): string
    {
        if (preg_match('/^(acc|sen|sensor|net|dvr|sec|cam|st|lens|storage|nvr)\d+$/', $stemNorm)) {
            return ' '.strtoupper($stemNorm);
        }
        if (preg_match('/^\d{8}_\d{4}_image/', $stemNorm) || preg_match('/^image$/', $stemNorm)) {
            return ' Series '.$sequence;
        }

        return '';
    }

    private function inferKind(string $catalogCategory, string $stemNorm): ?string
    {
        return match ($catalogCategory) {
            'surveillance_cameras' => match (true) {
                str_contains($stemNorm, 'dome') => '4K Vandal-Resistant Dome Camera',
                str_contains($stemNorm, 'bullet') => 'Outdoor Bullet Surveillance Camera',
                str_contains($stemNorm, 'ptz') => 'Outdoor PTZ Surveillance Camera',
                str_contains($stemNorm, 'turret') => 'Compact Turret Security Camera',
                str_contains($stemNorm, 'thermal') => 'Thermal Imaging Security Camera',
                str_contains($stemNorm, 'access') => 'Entry Monitoring Camera',
                str_contains($stemNorm, 'sec') || str_contains($stemNorm, 'cam') => 'Professional IP Surveillance Camera',
                default => null,
            },
            'access_control' => match (true) {
                str_contains($stemNorm, 'bio') || str_contains($stemNorm, 'finger') => 'Biometric Fingerprint Access Control Device',
                str_contains($stemNorm, 'card') => 'Smart Card Access Reader',
                str_contains($stemNorm, 'acc') => 'Door Access Control Reader',
                default => 'Secure Entry Access Control Terminal',
            },
            'dvr_nvr_systems' => match (true) {
                str_contains($stemNorm, 'dvr') => 'Hybrid DVR Recording System',
                str_contains($stemNorm, 'nvr') => 'PoE NVR Recording Appliance',
                default => 'Professional Video Recording System',
            },
            'networking_equipment' => match (true) {
                str_contains($stemNorm, 'switch') => 'Managed PoE Network Switch',
                str_contains($stemNorm, 'router') => 'Security Gateway Router',
                str_contains($stemNorm, 'net') => 'Enterprise Network Appliance',
                str_contains($stemNorm, 'wifi') || str_contains($stemNorm, 'ap') => 'Business WiFi Access Point',
                default => 'Rackmount Network Infrastructure Device',
            },
            'sensor_modules' => match (true) {
                str_contains($stemNorm, 'motion') => 'Wireless Motion Detection Sensor',
                str_contains($stemNorm, 'door') => 'Magnetic Door Contact Sensor',
                str_contains($stemNorm, 'sensor') || str_contains($stemNorm, 'sen') => 'Industrial IoT Sensor Module',
                default => 'Compact Electronic Sensor Module',
            },
            'storage_devices' => match (true) {
                str_contains($stemNorm, 'ssd') || str_contains($stemNorm, 'nvme') => 'High-Endurance NVMe SSD',
                str_contains($stemNorm, 'nas') => 'Desktop NAS Storage Appliance',
                str_contains($stemNorm, 'st') || str_contains($stemNorm, 'disk') => 'Surveillance-Grade Hard Disk Drive',
                default => 'Enterprise Data Storage Unit',
            },
            'cinema_lenses' => match (true) {
                str_contains($stemNorm, 'zoom') => 'Cinema Zoom Lens',
                str_contains($stemNorm, 'prime') => 'Cinema Prime Lens',
                str_contains($stemNorm, 'lens') => 'Professional Cinema Lens',
                default => 'Cinema-Grade Optical Lens',
            },
            default => null,
        };
    }

    /**
     * @return array{0:int,1:int} min/max price in cents
     */
    private function priceRangeCents(string $catalogCategory): array
    {
        return match ($catalogCategory) {
            'access_control' => [12_900, 89_900],
            'cinema_lenses' => [89_000, 1_200_000],
            'dvr_nvr_systems' => [18_900, 560_000],
            'networking_equipment' => [4_900, 240_000],
            'sensor_modules' => [3_900, 180_000],
            'storage_devices' => [7_900, 180_000],
            'surveillance_cameras' => [9_500, 520_000],
            default => [4_900, 99_900],
        };
    }
}
