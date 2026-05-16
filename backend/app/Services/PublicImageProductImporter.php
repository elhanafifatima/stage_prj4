<?php

namespace App\Services;

/**
 * @deprecated Use CatalogProductSynchronizer via `products:import-from-public-images`.
 */
final class PublicImageProductImporter
{
    public function __construct(
        private CatalogProductSynchronizer $sync = new CatalogProductSynchronizer,
    ) {}

    /**
     * @return array{created: int, skipped: int, failed: int, errors: list<string>}
     */
    public function run(string $frontendPublicRoot, ?string $backendPublicRoot, bool $dryRun): array
    {
        $result = $this->sync->run($frontendPublicRoot, $dryRun, 60, 8, true);

        return [
            'created' => $result['created'],
            'skipped' => $result['skipped'],
            'failed' => $result['failed'],
            'errors' => $result['errors'],
        ];
    }
}
