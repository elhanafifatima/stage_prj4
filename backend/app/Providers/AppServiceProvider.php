<?php

namespace App\Providers;

use App\Contracts\ProductAiImageGenerator;
use App\Services\OpenAiProductAiImageGenerator;
use App\Services\StubProductAiImageGenerator;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->bind(ProductAiImageGenerator::class, function (): ProductAiImageGenerator {
            $provider = strtolower(trim((string) config('product_ai_images.provider', 'openai')));
            $verify = (bool) config('product_ai_images.http_verify', true);

            return match ($provider) {
                'stub' => new StubProductAiImageGenerator(512),
                default => new OpenAiProductAiImageGenerator(
                    (array) config('product_ai_images.openai', []),
                    $verify,
                ),
            };
        });
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        //
    }
}
