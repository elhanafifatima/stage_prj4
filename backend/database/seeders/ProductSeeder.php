<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Product;
use Illuminate\Database\Seeder;

/**
 * Idempotent catalog seed: never mass-deletes products or categories.
 * Safe to run on every deploy — only upserts known SKUs and category slugs.
 */
class ProductSeeder extends Seeder
{
    public function run(): void
    {
        $categories = [
            ['name' => 'Surveillance Cameras', 'slug' => 'surveillance_cameras'],
            ['name' => 'Sensor Modules', 'slug' => 'sensor_modules'],
            ['name' => 'Storage Devices', 'slug' => 'storage_devices'],
            ['name' => 'Access Control', 'slug' => 'access_control'],
            ['name' => 'Cinema Lenses', 'slug' => 'cinema_lenses'],
            ['name' => 'DVR / NVR Systems', 'slug' => 'dvr_nvr_systems'],
            ['name' => 'Networking Equipment', 'slug' => 'networking_equipment'],
        ];

        foreach ($categories as $row) {
            Category::query()->updateOrCreate(
                ['slug' => $row['slug']],
                ['name' => $row['name']]
            );
        }

        $products = [
            [
                'sku' => 'CAM-001',
                'name' => 'Hikvision 4MP Camera',
                'short_description' => 'Professional surveillance camera',
                'description' => 'Professional surveillance camera with night vision',
                'price' => 299,
                'stock' => 20,
                'stock_quantity' => 20,
                'category' => 'Surveillance Cameras',
                'category_key' => 'surveillance_cameras',
                'category_id' => 'surveillance_cameras',
                'catalog_category' => 'surveillance_cameras',
                'image_url' => '/images/default-product.jpg',
                'images' => ['/images/default-product.jpg'],
                'brand' => 'Hikvision',
                'rating' => 4.7,
                'warehouse' => 'WH-01',
            ],
            [
                'sku' => 'CAM-002',
                'name' => 'Dahua PTZ Camera',
                'short_description' => 'Outdoor PTZ surveillance camera',
                'description' => 'Outdoor PTZ surveillance camera with zoom',
                'price' => 499,
                'stock' => 15,
                'stock_quantity' => 15,
                'category' => 'Surveillance Cameras',
                'category_key' => 'surveillance_cameras',
                'category_id' => 'surveillance_cameras',
                'catalog_category' => 'surveillance_cameras',
                'image_url' => '/images/default-product.jpg',
                'images' => ['/images/default-product.jpg'],
                'brand' => 'Dahua',
                'rating' => 4.8,
                'warehouse' => 'WH-01',
            ],
            [
                'sku' => 'SENSOR-001',
                'name' => 'Face Recognition Terminal',
                'short_description' => 'Biometric access control',
                'description' => 'Advanced face recognition terminal',
                'price' => 599,
                'stock' => 10,
                'stock_quantity' => 10,
                'category' => 'Sensor Modules',
                'category_key' => 'sensor_modules',
                'category_id' => 'sensor_modules',
                'catalog_category' => 'sensor_modules',
                'image_url' => '/images/default-product.jpg',
                'images' => ['/images/default-product.jpg'],
                'brand' => 'ZKTeco',
                'rating' => 4.6,
                'warehouse' => 'WH-02',
            ],
            [
                'sku' => 'NET-001',
                'name' => 'Ubiquiti PoE Switch',
                'short_description' => 'Managed PoE switch',
                'description' => '24-port managed PoE switch',
                'price' => 450,
                'stock' => 12,
                'stock_quantity' => 12,
                'category' => 'Networking Equipment',
                'category_key' => 'networking_equipment',
                'category_id' => 'networking_equipment',
                'catalog_category' => 'networking_equipment',
                'image_url' => '/images/default-product.jpg',
                'images' => ['/images/default-product.jpg'],
                'brand' => 'Ubiquiti',
                'rating' => 4.9,
                'warehouse' => 'WH-02',
            ],
            [
                'sku' => 'STORAGE-001',
                'name' => 'Seagate SkyHawk 4TB',
                'short_description' => 'Surveillance hard drive',
                'description' => '24/7 surveillance storage HDD',
                'price' => 120,
                'stock' => 30,
                'stock_quantity' => 30,
                'category' => 'Storage Devices',
                'category_key' => 'storage_devices',
                'category_id' => 'storage_devices',
                'catalog_category' => 'storage_devices',
                'image_url' => '/images/default-product.jpg',
                'images' => ['/images/default-product.jpg'],
                'brand' => 'Seagate',
                'rating' => 4.5,
                'warehouse' => 'WH-03',
            ],
            [
                'sku' => 'ACCESS-001',
                'name' => 'Door Controller Kit',
                'short_description' => 'Access control starter kit',
                'description' => 'Controller, reader, and credentials kit for a single door.',
                'price' => 890,
                'stock' => 8,
                'stock_quantity' => 8,
                'category' => 'Access Control',
                'category_key' => 'access_control',
                'category_id' => 'access_control',
                'catalog_category' => 'access_control',
                'image_url' => '/images/default-product.jpg',
                'images' => ['/images/default-product.jpg'],
                'brand' => 'SecurLed',
                'rating' => 4.4,
                'warehouse' => 'WH-01',
            ],
            [
                'sku' => 'CINE-001',
                'name' => 'Cinema Prime Lens 50mm',
                'short_description' => 'Full-frame cinema prime',
                'description' => 'Fast T1.5 cinema prime for full-frame sensors.',
                'price' => 4200,
                'stock' => 4,
                'stock_quantity' => 4,
                'category' => 'Cinema Lenses',
                'category_key' => 'cinema_lenses',
                'category_id' => 'cinema_lenses',
                'catalog_category' => 'cinema_lenses',
                'image_url' => '/images/default-product.jpg',
                'images' => ['/images/default-product.jpg'],
                'brand' => 'SecurLed',
                'rating' => 4.9,
                'warehouse' => 'WH-04',
            ],
            [
                'sku' => 'DVR-001',
                'name' => '8-Channel NVR Recorder',
                'short_description' => 'Network video recorder',
                'description' => '8-channel NVR with PoE and mobile viewing.',
                'price' => 680,
                'stock' => 14,
                'stock_quantity' => 14,
                'category' => 'DVR / NVR Systems',
                'category_key' => 'dvr_nvr_systems',
                'category_id' => 'dvr_nvr_systems',
                'catalog_category' => 'dvr_nvr_systems',
                'image_url' => '/images/default-product.jpg',
                'images' => ['/images/default-product.jpg'],
                'brand' => 'SecurLed',
                'rating' => 4.5,
                'warehouse' => 'WH-01',
            ],
        ];

        foreach ($products as $product) {
            $sku = (string) ($product['sku'] ?? '');
            if ($sku === '') {
                continue;
            }
            Product::query()->updateOrCreate(
                ['sku' => $sku],
                $product
            );
        }
    }
}
