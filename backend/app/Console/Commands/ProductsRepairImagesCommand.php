<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;

class ProductsRepairImagesCommand extends Command
{
    protected $signature = 'products:repair-images {--dry-run : Preview changes without saving}';

    protected $description = 'Alias for products:restore-catalog (conservative image + catalog repair).';

    public function handle(): int
    {
        return $this->call('products:restore-catalog', [
            '--dry-run' => $this->option('dry-run'),
        ]);
    }
}
