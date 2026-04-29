<?php

namespace App\Console\Commands;

use App\Models\ShopCart;
use App\Models\ShopOrder;
use App\Models\User;
use Illuminate\Console\Command;

class DedupeClientsCommand extends Command
{
    protected $signature = 'clients:dedupe {--dry-run : Preview without writing}';

    protected $description = 'Remove duplicate clients by email/phone/username and re-link orders/carts to canonical records.';

    public function handle(): int
    {
        $dry = (bool) $this->option('dry-run');
        $clients = User::query()->where(function ($q) {
            $q->where('role', 'client')->orWhereNull('role');
        })->orderBy('created_at')->get();

        $seenEmail = [];
        $seenPhone = [];
        $seenUsername = [];
        $canonicalById = [];
        $drop = [];

        foreach ($clients as $client) {
            $id = (string) $client->getKey();
            $email = strtolower(trim((string) ($client->email ?? '')));
            $phone = trim((string) ($client->phone ?? ''));
            $username = strtolower(trim((string) ($client->username ?? '')));

            $canonical = null;
            if ($email !== '' && isset($seenEmail[$email])) {
                $canonical = $seenEmail[$email];
            } elseif ($phone !== '' && isset($seenPhone[$phone])) {
                $canonical = $seenPhone[$phone];
            } elseif ($username !== '' && isset($seenUsername[$username])) {
                $canonical = $seenUsername[$username];
            }

            if ($canonical !== null) {
                $drop[$id] = $canonical;
                continue;
            }

            $canonicalById[$id] = $id;
            if ($email !== '') {
                $seenEmail[$email] = $id;
            }
            if ($phone !== '') {
                $seenPhone[$phone] = $id;
            }
            if ($username !== '') {
                $seenUsername[$username] = $id;
            }
        }

        $relinked = 0;
        foreach ($drop as $duplicateId => $canonicalId) {
            $duplicate = User::find($duplicateId);
            $canonical = User::find($canonicalId);
            if (! $duplicate || ! $canonical) {
                continue;
            }

            if (! $dry) {
                ShopOrder::query()->where('user_id', $duplicateId)->update(['user_id' => $canonicalId, 'client_id' => $canonicalId]);
                ShopOrder::query()->where('client_id', $duplicateId)->update(['user_id' => $canonicalId, 'client_id' => $canonicalId]);
                ShopOrder::query()
                    ->where('client_email', strtolower(trim((string) ($duplicate->email ?? ''))))
                    ->update([
                        'user_id' => $canonicalId,
                        'client_id' => $canonicalId,
                        'client_name' => (string) ($canonical->display_name ?? $canonical->name ?? ''),
                        'client_email' => strtolower(trim((string) ($canonical->email ?? ''))),
                    ]);
                ShopCart::query()->where('client_id', $duplicateId)->update(['client_id' => $canonicalId]);
                $duplicate->delete();
            }

            $relinked++;
        }

        $this->info(($dry ? 'Would relink/delete: ' : 'Relinked/deleted: ').$relinked);

        return self::SUCCESS;
    }
}
