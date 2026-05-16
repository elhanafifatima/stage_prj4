<?php

/**
 * Maps Mongo catalog_category (snake_case) ↔ public/images/products/{folder} on disk.
 * Keep in sync with folders under frontend/public/images/products/.
 */
return [
    'folder_to_catalog' => [
        'access_control' => 'access_control',
        'cinema-lenses' => 'cinema_lenses',
        'dvr_nvr_systems' => 'dvr_nvr_systems',
        'networking_equipment' => 'networking_equipment',
        'sensor-modules' => 'sensor_modules',
        'storage_devices' => 'storage_devices',
        'surveillance-cameras' => 'surveillance_cameras',
    ],

    /**
     * Explicit reverse map (catalog_category => filesystem folder name).
     */
    'catalog_to_folder' => [
        'access_control' => 'access_control',
        /** Same disk folder as cinema_lenses (nav / filters use cine_lenses). */
        'cine_lenses' => 'cinema-lenses',
        'cinema_lenses' => 'cinema-lenses',
        'dvr_nvr_systems' => 'dvr_nvr_systems',
        'networking_equipment' => 'networking_equipment',
        'sensor_modules' => 'sensor-modules',
        'storage_devices' => 'storage_devices',
        'surveillance_cameras' => 'surveillance-cameras',
    ],

    /** Max products returned by GET /api/products/category/{category} */
    'category_list_max' => max(24, (int) env('SECURLED_CATEGORY_PRODUCTS_MAX', env('VISIONSECUR_CATEGORY_PRODUCTS_MAX', 500))),

    /**
     * Extra catalog_category / category_key tokens to OR-match when filtering by route slug.
     * Example: storefront links use cine_lenses while products may store cinema_lenses.
     *
     * @var array<string, list<string>>
     */
    'slug_aliases' => [
        'cine_lenses' => ['cinema_lenses', 'cine-lenses', 'cinema-lenses'],
        'cinema_lenses' => ['cine_lenses', 'cine-lenses', 'cinema-lenses'],
    ],
];
