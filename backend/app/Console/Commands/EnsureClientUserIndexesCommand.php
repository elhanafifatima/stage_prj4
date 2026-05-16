<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;

/**
 * Run `php artisan clients:dedupe` first if duplicate emails exist, otherwise index creation may fail.
 */
class EnsureClientUserIndexesCommand extends Command
{
    protected $signature = 'clients:ensure-indexes';

    protected $description = 'Ensure MongoDB indexes on client users (unique email for storefront accounts).';

    public function handle(): int
    {
        $collection = User::raw(static fn ($col) => $col);

        try {
            $collection->createIndex(
                ['email' => 1],
                [
                    'name' => 'uniq_users_email_client',
                    'unique' => true,
                    'background' => true,
                    'partialFilterExpression' => ['role' => 'client'],
                ]
            );
            $this->info('Client email unique index ensured (partial: role=client).');

            $collection->createIndex(
                ['phone' => 1],
                [
                    'name' => 'uniq_users_phone_client_nonempty',
                    'unique' => true,
                    'background' => true,
                    'partialFilterExpression' => [
                        'role' => 'client',
                        'phone' => ['$exists' => true, '$type' => 'string', '$gt' => ''],
                    ],
                ]
            );
            $this->info('Client phone unique index ensured (partial: non-empty phone, role=client).');

            return self::SUCCESS;
        } catch (\Throwable $e) {
            $this->error('Could not create index: '.$e->getMessage());
            $this->warn('If duplicate client emails exist, run: php artisan clients:dedupe');

            return self::FAILURE;
        }
    }
}
