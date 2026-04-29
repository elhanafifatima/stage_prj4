<?php

namespace App\Support;

final class ProductCategoryTaxonomy
{
    /**
     * @return array<string, array{name: string, placeholder: string, keywords: list<string>}>
     */
    public static function definitions(): array
    {
        return [
            'surveillance_cameras' => [
                'name' => 'Surveillance Cameras',
                'placeholder' => '/images/products/surveillance-cameras/cam1.jpg',
                'keywords' => ['camera', 'cctv', 'dome', 'bullet', 'ptz', 'surveillance', 'ip cam', 'night vision', 'dvr', 'nvr', 'recorder'],
            ],
            'storage_devices' => [
                'name' => 'Storage Devices',
                'placeholder' => '/images/products/storage-devices/ssd1.jpg',
                'keywords' => ['ssd', 'hdd', 'hard drive', 'storage', 'memory card', 'sd card', 'nas'],
            ],
            'sensor_modules' => [
                'name' => 'Sensor Modules',
                'placeholder' => '/images/products/sensor-modules/sensor1.jpg',
                'keywords' => ['pcb', 'board', 'module', 'sensor', 'relay', 'controller', 'microcontroller'],
            ],
            'cinema_lenses' => [
                'name' => 'Cinema Lenses',
                'placeholder' => '/images/products/cinema-lenses/lens1.jpg',
                'keywords' => ['lens', 'cine', 'cinema lens', 'prime lens', 'zoom lens', 'optics'],
            ],
        ];
    }

    public static function defaultKey(): string
    {
        return 'surveillance_cameras';
    }
}

