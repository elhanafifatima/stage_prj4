<?php

namespace Database\Seeders;

use App\Models\ShopOrder;
use Carbon\Carbon;
use Illuminate\Database\Seeder;

class VisionSecurDemoOrdersSeeder extends Seeder
{
    public function run(): void
    {
        $demo = [
            [
                'order_number' => 'VS-8902',
                'status' => 'Processing',
                'total' => 4290.00,
                'subtotal' => 4000.00,
                'shipping' => 120.00,
                'tax' => 170.00,
                'lines' => [
                    ['id' => 'l1', 'name' => 'Sentinel X-400', 'sku' => 'SX400', 'quantity' => 4, 'unitPrice' => 1000.00],
                ],
                'ship_to' => [
                    'fullName' => 'Marcus Kane',
                    'email' => 'marcus.kane@example.com',
                    'company' => '',
                    'street' => '100 Security Blvd',
                    'city' => 'Austin',
                    'zip' => '73301',
                    'country' => 'USA',
                ],
                'customer_profile' => ['title' => 'Director of Ops', 'phone' => '+1 (512) 555-0100'],
            ],
            [
                'order_number' => 'VS-8899',
                'status' => 'Delivered',
                'total' => 1150.00,
                'subtotal' => 1050.00,
                'shipping' => 0.00,
                'tax' => 100.00,
                'lines' => [
                    ['id' => 'l2', 'name' => 'Aegis Dome Hub', 'sku' => 'ADH-1', 'quantity' => 1, 'unitPrice' => 1050.00],
                ],
                'ship_to' => [
                    'fullName' => 'Elena Rossi',
                    'email' => 'e.rossi@nexus-sec.com',
                    'company' => 'Nexus Sec',
                    'street' => '22 Harbor Way',
                    'city' => 'Boston',
                    'zip' => '02110',
                    'country' => 'USA',
                ],
                'customer_profile' => [
                    'title' => 'Chief Security Officer',
                    'phone' => '+1 (617) 555-0142',
                    'photo_url' => null,
                ],
                'timeline' => [
                    ['key' => 'placed', 'label' => 'Order Placed', 'at' => Carbon::parse('2025-10-23 09:00:00')->toIso8601String(), 'state' => 'complete'],
                    ['key' => 'shipped', 'label' => 'Shipped', 'at' => Carbon::parse('2025-10-23 15:30:00')->toIso8601String(), 'state' => 'complete'],
                    ['key' => 'out', 'label' => 'Out for Delivery', 'at' => Carbon::parse('2025-10-24 08:00:00')->toIso8601String(), 'state' => 'complete'],
                    ['key' => 'delivered', 'label' => 'Delivered', 'at' => Carbon::parse('2025-10-24 14:20:00')->toIso8601String(), 'state' => 'complete'],
                ],
            ],
            [
                'order_number' => 'VS-8895',
                'status' => 'Canceled',
                'total' => 845.00,
                'subtotal' => 780.00,
                'shipping' => 25.00,
                'tax' => 40.00,
                'lines' => [
                    ['id' => 'l3', 'name' => 'Thermal Unit V2', 'sku' => 'TU-V2', 'quantity' => 1, 'unitPrice' => 780.00],
                ],
                'ship_to' => [
                    'fullName' => 'Jordan Deckard',
                    'email' => 'j.deckard@example.com',
                    'company' => '',
                    'street' => '9 Tyrell Plaza',
                    'city' => 'Los Angeles',
                    'zip' => '90012',
                    'country' => 'USA',
                ],
                'customer_profile' => ['title' => 'Site Lead', 'phone' => '+1 (213) 555-0199'],
            ],
            [
                'order_number' => 'VS-8891',
                'status' => 'Shipped',
                'total' => 2145.00,
                'subtotal' => 2000.00,
                'shipping' => 80.00,
                'tax' => 65.00,
                'lines' => [
                    ['id' => 'l4', 'name' => 'Sentinel X-400', 'sku' => 'SX400', 'quantity' => 2, 'unitPrice' => 1000.00],
                ],
                'ship_to' => [
                    'fullName' => 'Sarah Loft',
                    'email' => 's.loft@example.com',
                    'company' => '',
                    'street' => '44 Meridian Ave',
                    'city' => 'Seattle',
                    'zip' => '98101',
                    'country' => 'USA',
                ],
                'customer_profile' => ['title' => 'Facilities Manager', 'phone' => '+1 (206) 555-0177'],
            ],
            [
                'order_number' => 'VS-8888',
                'status' => 'Delivered',
                'total' => 599.00,
                'subtotal' => 550.00,
                'shipping' => 19.00,
                'tax' => 30.00,
                'lines' => [
                    ['id' => 'l5', 'name' => 'Bulk Cable Spool (500m)', 'sku' => 'CBL-500', 'quantity' => 1, 'unitPrice' => 550.00],
                ],
                'ship_to' => [
                    'fullName' => 'TechWare Corp',
                    'email' => 'procurement@techware.example',
                    'company' => 'TechWare Corp',
                    'street' => '500 Circuit Dr',
                    'city' => 'San Jose',
                    'zip' => '95110',
                    'country' => 'USA',
                ],
                'customer_profile' => ['title' => 'Procurement', 'phone' => '+1 (408) 555-0123'],
            ],
        ];

        foreach ($demo as $row) {
            $names = array_map(fn ($l) => strtolower((string) ($l['name'] ?? '')), $row['lines']);
            ShopOrder::query()->updateOrCreate(
                ['order_number' => $row['order_number']],
                array_merge($row, [
                    'client_id' => null,
                    'user_id' => null,
                    'placed_at' => Carbon::parse('2025-10-20 12:00:00'),
                    'equipment_search' => implode(' ', array_filter($names)),
                ])
            );
        }
    }
}
