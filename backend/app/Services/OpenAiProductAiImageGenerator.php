<?php

namespace App\Services;

use App\Contracts\ProductAiImageGenerator;
use Illuminate\Support\Facades\Http;
use RuntimeException;

final class OpenAiProductAiImageGenerator implements ProductAiImageGenerator
{
    /** @param  array<string, mixed>  $cfg */
    public function __construct(
        private array $cfg,
        private bool $verifySsl = true,
    ) {}

    public function generate(string $prompt): string
    {
        $key = trim((string) ($this->cfg['api_key'] ?? ''));
        if ($key === '') {
            throw new RuntimeException('OPENAI_API_KEY is not set.');
        }

        $base = (string) ($this->cfg['base_url'] ?? 'https://api.openai.com/v1');
        $model = (string) ($this->cfg['model'] ?? 'dall-e-3');
        $size = (string) ($this->cfg['size'] ?? '1024x1024');
        $quality = (string) ($this->cfg['quality'] ?? 'hd');
        $timeout = (int) ($this->cfg['timeout'] ?? 180);

        $response = Http::withToken($key)
            ->acceptJson()
            ->timeout($timeout)
            ->withOptions(['verify' => $this->verifySsl])
            ->post("{$base}/images/generations", [
                'model' => $model,
                'prompt' => $prompt,
                'n' => 1,
                'size' => $size,
                'quality' => $quality,
                'response_format' => 'url',
            ]);

        if (! $response->successful()) {
            throw new RuntimeException('OpenAI images error '.$response->status().': '.$response->body());
        }

        $url = $response->json('data.0.url');
        if (! is_string($url) || $url === '') {
            throw new RuntimeException('OpenAI response missing image URL.');
        }

        $bin = Http::timeout($timeout)
            ->withOptions(['verify' => $this->verifySsl])
            ->get($url);

        if (! $bin->successful()) {
            throw new RuntimeException('Failed to download generated image (HTTP '.$bin->status().').');
        }

        $raw = $bin->body();
        if ($raw === '') {
            throw new RuntimeException('Downloaded image is empty.');
        }

        return $raw;
    }
}
