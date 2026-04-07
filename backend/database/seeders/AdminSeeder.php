<?php

namespace Database\Seeders;

use App\Models\AdminUser;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class AdminSeeder extends Seeder
{
    public function run(): void
    {
        AdminUser::query()->where('email', 'admin@opticprecision.test')->delete();

        AdminUser::create([
            'email' => 'admin@opticprecision.test',
            'password' => Hash::make('admin123'),
            'name' => 'Operations Admin',
            'role' => 'super_admin',
        ]);
    }
}
