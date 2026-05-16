<?php

namespace App\Console\Commands;

use App\Models\AdminUser;
use Illuminate\Console\Command;
class EnsureAdminUserCommand extends Command
{
    protected $signature = 'admin:ensure
                            {--email= : Override admin email}
                            {--password= : Override admin password (plain text, will be hashed)}';

    protected $description = 'Create or update the default SecurLed administrator (MongoDB users collection).';

    public function handle(): int
    {
        $email = strtolower(trim((string) (
            $this->option('email')
            ?: config('optic.default_admin_email', 'admin@gmail.com')
        )));

        $password = (string) (
            $this->option('password')
            ?: config('optic.default_admin_password', 'Admin123@')
        );

        if ($email === '' || $password === '') {
            $this->error('Email and password are required.');

            return self::FAILURE;
        }

        $admins = AdminUser::query()->whereIn('role', ['admin', 'super_admin'])->orderBy('_id')->get();
        $keeper = null;
        foreach ($admins as $row) {
            $rowEmail = strtolower(trim((string) ($row->email ?? '')));
            if ($rowEmail === $email) {
                $keeper ??= $row;
                if ($keeper->getKey() !== $row->getKey()) {
                    $row->delete();
                }
                continue;
            }
            $row->delete();
        }

        $admin = $keeper;

        if ($admin) {
            $admin->email = $email;
            $admin->password = $password;
            $admin->name = 'SecurLed Admin';
            $admin->role = 'admin';
            $admin->refresh_token = null;
            $admin->refresh_token_expires_at = null;
            $admin->save();
            $this->info("Updated administrator: {$email}");
        } else {
            AdminUser::query()->create([
                'email' => $email,
                'password' => $password,
                'name' => 'SecurLed Admin',
                'role' => 'admin',
            ]);
            $this->info("Created administrator: {$email}");
        }

        $this->line('Allowed admin emails (ADMIN_EMAILS): '.implode(', ', config('optic.admin_emails', [])));

        return self::SUCCESS;
    }
}
