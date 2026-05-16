<?php

namespace App\Services;

use App\Models\Product;

/**
 * Builds English prompts for ecommerce hero shots from Mongo product fields.
 */
final class ProductAiImagePromptBuilder
{
    private const MAX_DESC_CHARS = 520;

    public function build(Product $product): string
    {
        $catalog = strtolower(trim(str_replace([' ', '-'], '_', (string) ($product->catalog_category ?? ''))));
        $name = trim((string) ($product->name ?? ''));
        $short = trim((string) ($product->short_description ?? ''));
        $long = trim((string) ($product->description ?? ''));
        $categoryLabel = trim((string) ($product->category ?? ''));

        $context = $this->truncateContext($short !== '' ? $short : $long);
        $shape = $this->inferSubjectHint($catalog, $name);

        $style = match ($catalog) {
            'surveillance_cameras' => 'Clean premium security-technology product shot. Matte or satin finish, subtle specular highlights. Background: seamless studio — either pure white sweep or deep charcoal gradient. High-end B2B catalog aesthetic, no people, no packaging clutter.',
            'sensor_modules' => 'Modern industrial electronics and networking hardware. Minimal futuristic look: precision-machined surfaces, subtle LED accents optional, technical yet approachable. Background: soft neutral gray or cool white, faint geometric depth. Sharp macro detail, catalog-ready.',
            'storage_devices' => 'Enterprise-grade storage hardware photography. Polished metal and composite textures, confident proportions. Background: dark slate or bright white studio with controlled reflections. Looks like a major OEM product page hero image.',
            'cinema_lenses' => 'Professional cinema camera lens product photography. Glass elements with controlled flare, metal barrel, focus and iris rings visible. Neutral studio backdrop, luxury cine equipment branding level (no logos).',
            default => 'Premium commercial electronics product photography, neutral studio, catalog hero framing, crisp materials and realistic shadows.',
        };

        $rules = 'Single product only, centered, hero composition, three-quarter or front view suitable for a square crop. Photorealistic. NO text, NO logos, NO watermarks, NO brand names visible, NO readable labels. Generic unbranded industrial design inspired by the described product type only.';

        $prompt = implode("\n\n", array_filter([
            "Subject: {$shape}",
            $style,
            $context !== '' ? "Design cues (shape/features only, not brands): {$context}" : null,
            $categoryLabel !== '' ? "Retail category label (for mood only): {$categoryLabel}." : null,
            $rules,
        ]));

        if (strlen($prompt) > 3800) {
            $prompt = substr($prompt, 0, 3797).'…';
        }

        return $prompt;
    }

    private function truncateContext(string $text): string
    {
        $text = preg_replace('/\s+/', ' ', $text) ?? $text;
        if (strlen($text) <= self::MAX_DESC_CHARS) {
            return $text;
        }

        return substr($text, 0, self::MAX_DESC_CHARS - 1).'…';
    }

    private function inferSubjectHint(string $catalog, string $name): string
    {
        $n = strtolower($name);

        return match ($catalog) {
            'surveillance_cameras' => $this->surveillanceSubject($n),
            'sensor_modules' => $this->sensorSubject($n),
            'storage_devices' => $this->storageSubject($n),
            'cinema_lenses' => 'Professional full-frame cinema zoom or prime lens, realistic glass and metal construction.',
            default => $name !== '' ? "Electronic or security industry product: {$name}" : 'Professional electronics product',
        };
    }

    private function surveillanceSubject(string $n): string
    {
        if (str_contains($n, 'ptz')) {
            return 'Outdoor-ready PTZ security camera with motorized base and visible lens assembly, weather-sealed housing.';
        }
        if (str_contains($n, 'dome') || str_contains($n, 'eyeball') || str_contains($n, 'turret')) {
            return 'Compact dome or turret-style IP security camera, vandal-resistant housing, clean lens bubble.';
        }
        if (str_contains($n, 'bullet')) {
            return 'Bullet-style weatherproof IP camera, sun-shield visor, cylindrical metal housing.';
        }
        if (str_contains($n, 'panoramic') || str_contains($n, 'fisheye')) {
            return 'Multi-sensor or panoramic dome camera, wide coverage form factor.';
        }
        if (str_contains($n, 'nvr') || str_contains($n, 'dvr') || str_contains($n, 'recorder') || str_contains($n, 'xvr')) {
            return '1U rack-style network video recorder appliance, front panel with drive bays and status LEDs, enterprise security hardware.';
        }

        return 'Professional IP surveillance camera, realistic housing and lens, suitable for commercial installation.';
    }

    private function sensorSubject(string $n): string
    {
        if (str_contains($n, 'switch') && str_contains($n, 'poe')) {
            return 'Managed PoE network switch, multiple RJ45 ports, rack-mount ears, enterprise metal chassis.';
        }
        if (str_contains($n, 'switch')) {
            return 'Managed Ethernet switch, dense port layout, shallow depth chassis for SMB rack.';
        }
        if (str_contains($n, 'router') || str_contains($n, 'gateway') || str_contains($n, 'dream machine')) {
            return 'Compact multi-port security gateway or VPN router, matte plastic and metal blend.';
        }
        if (str_contains($n, 'access point') || str_contains($n, ' wi-fi') || str_contains($n, 'wifi')) {
            return 'Ceiling-mount WiFi access point, disc form factor, subtle LED ring.';
        }
        if (str_contains($n, 'reader') || str_contains($n, 'terminal') || str_contains($n, 'biometric')) {
            return 'Wall-mount access control reader or compact biometric terminal, touchscreen or card slot, modern office security hardware.';
        }
        if (str_contains($n, 'controller') || (str_contains($n, 'hub') && str_contains($n, 'access'))) {
            return 'Door access controller module or compact security hub, terminal blocks and status LEDs.';
        }
        if (str_contains($n, 'door') && (str_contains($n, 'station') || str_contains($n, 'phone') || str_contains($n, 'intercom'))) {
            return 'Video intercom door station or indoor monitor handset, clean residential/commercial styling.';
        }
        if (str_contains($n, 'detector') || str_contains($n, 'sensor')) {
            return 'Compact wireless motion or magnetic door detector, white minimalist housing.';
        }
        if (str_contains($n, 'converter') || str_contains($n, 'media')) {
            return 'Small fiber media converter or SFP module enclosure, industrial accessory form factor.';
        }

        return 'Modern network or access-control hardware module, realistic PCB edges visible only if appropriate, product-hero framing.';
    }

    private function storageSubject(string $n): string
    {
        if (str_contains($n, 'nvme') || str_contains($n, 'ssd') && ! str_contains($n, 'hdd')) {
            return 'M.2 or 2.5-inch enterprise SSD, brushed metal heat spreader, realistic NAND module proportions.';
        }
        if (str_contains($n, 'nas') || str_contains($n, 'synology') || str_contains($n, 'enclosure')) {
            return 'Desktop NAS appliance, front drive trays, subtle status display, matte black or gunmetal finish.';
        }
        if ((str_contains($n, 'surveillance') && str_contains($n, 'hdd')) || str_contains($n, 'skyhawk') || str_contains($n, 'purple')) {
            return '3.5-inch surveillance-class hard disk drive, enterprise label area left blank, realistic SATA enterprise casing.';
        }
        if (str_contains($n, 'hdd') || str_contains($n, 'hard disk')) {
            return '3.5-inch enterprise SATA hard disk drive, precision screws and blank top plate for labeling.';
        }
        if (str_contains($n, 'exos') || str_contains($n, 'ultrastar') || str_contains($n, 'enterprise')) {
            return 'High-capacity enterprise 3.5-inch HDD or storage brick, data-center grade finish.';
        }

        return 'Professional storage hardware (SSD or HDD class), realistic proportions, catalog product shot.';
    }
}
