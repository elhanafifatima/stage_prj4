<?php

namespace App\Console\Commands;

use App\Services\ProductCatalogOrganizer;
use Illuminate\Console\Command;

class OrganizeProductCatalogCommand extends Command
{
    protected $signature = 'products:organize-catalog
                            {--dry-run : Analyze only without writing}
                            {--allow-delete-duplicates : Permanently DELETE extra rows that share SKU or name (off by default)}
                            {--report= : Report base name (without extension)}';

    protected $description = 'Deduplicate, normalize categories/images, and emit professional catalog reports.';

    public function handle(ProductCatalogOrganizer $organizer): int
    {
        $dryRun = (bool) $this->option('dry-run');
        $reportBase = trim((string) ($this->option('report') ?: 'product_organization_report'));
        if ($reportBase === '') {
            $reportBase = 'product_organization_report';
        }

        $this->info($dryRun ? 'Running in dry-run mode.' : 'Running in write mode.');
        $allowDelete = (bool) $this->option('allow-delete-duplicates');
        if (! $allowDelete) {
            $this->warn('Duplicate product rows will NOT be deleted (pass --allow-delete-duplicates to enable).');
        }
        $result = $organizer->run($dryRun, $allowDelete);

        $dir = storage_path('app/reports');
        if (! is_dir($dir) && ! mkdir($dir, 0777, true) && ! is_dir($dir)) {
            $this->error('Could not create reports directory.');

            return self::FAILURE;
        }

        $jsonPath = $dir.DIRECTORY_SEPARATOR.$reportBase.'.json';
        $csvPath = $dir.DIRECTORY_SEPARATOR.$reportBase.'.csv';
        file_put_contents($jsonPath, json_encode($result['report'], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));
        $this->writeCsv($csvPath, $result['report']);

        $this->info("Deduplicated: {$result['deduplicated']}");
        $this->info("Products normalized: {$result['updated']}");
        $this->info("Categories created: {$result['categories_created']}");
        $this->info("JSON report: {$jsonPath}");
        $this->info("CSV report: {$csvPath}");

        return self::SUCCESS;
    }

    /**
     * @param  list<array<string,mixed>>  $rows
     */
    private function writeCsv(string $path, array $rows): void
    {
        $h = fopen($path, 'wb');
        if ($h === false) {
            return;
        }

        fputcsv($h, ['id', 'name', 'category', 'category_key', 'image_filename', 'image_url', 'missing_image']);
        foreach ($rows as $row) {
            fputcsv($h, [
                (string) ($row['id'] ?? ''),
                (string) ($row['name'] ?? ''),
                (string) ($row['category'] ?? ''),
                (string) ($row['category_key'] ?? ''),
                (string) ($row['image_filename'] ?? ''),
                (string) ($row['image_url'] ?? ''),
                (int) (! empty($row['missing_image'])),
            ]);
        }

        fclose($h);
    }
}
