<?php

namespace Database\Seeders;

use App\Models\AdminUser;
use Illuminate\Database\Seeder;
class AdminSeeder extends Seeder
{
    public function run(): void
    {
        $email = strtolower(trim((string) env('DEFAULT_ADMIN_EMAIL', 'admin@gmail.com')));
        $password = (string) env('DEFAULT_ADMIN_PASSWORD', 'admin123');

        $legacy = [
            'admin@opticprecision.test',
            'admin@securled.local',
            'admin@securele.com',
            'admin@gmail.com',
            $email,
        ];

        AdminUser::query()
            ->whereIn('role', ['admin', 'super_admin'])
            ->whereIn('email', array_unique($legacy))
            ->delete();

        AdminUser::query()->create([
            'email' => $email,
            'password' => $password,
            'name' => 'SecurLed Admin',
            'role' => 'admin',
        ]);
    }
}
