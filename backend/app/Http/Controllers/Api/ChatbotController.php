<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\ChatbotProductSerializer;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * Proxies store chat to the Flask NLP service (single integration point for React).
 */
class ChatbotController extends Controller
{
    public function chat(Request $request, ChatbotProductSerializer $productSerializer)
    {
        $validated = $request->validate([
            'message' => ['required', 'string', 'min:1', 'max:2000'],
        ]);

        $base = rtrim((string) config('services.chatbot.url', 'http://127.0.0.1:5000'), '/');
        $url = $base.'/chat';
        $message = (string) $validated['message'];
        $started = microtime(true);

        try {
            $res = Http::connectTimeout(2)
                ->timeout(6)
                ->retry(1, 120)
                ->acceptJson()
                ->asJson()
                ->post($url, ['message' => $message]);

            if (! $res->successful()) {
                Log::warning('Chatbot upstream HTTP error', [
                    'status' => $res->status(),
                    'url' => $url,
                    'body' => $res->body(),
                    'elapsed_ms' => (int) ((microtime(true) - $started) * 1000),
                ]);

                return response()->json([
                    'response' => 'Assistant service is temporarily unavailable. Please retry in a moment.',
                    'reply' => 'Assistant service is temporarily unavailable. Please retry in a moment.',
                    'intent' => 'error',
                    'confidence' => 0.0,
                    'extracted_query' => null,
                    'product' => null,
                    'products' => [],
                ], 502);
            }

            $payload = $res->json();
            if (! is_array($payload)) {
                return response()->json([
                    'response' => 'Invalid response from assistant.',
                    'reply' => 'Invalid response from assistant.',
                    'intent' => 'error',
                    'confidence' => 0.0,
                    'extracted_query' => null,
                    'product' => null,
                    'products' => [],
                ], 502);
            }

            $payload = $this->enrichChatbotPayload($payload, $productSerializer);

            Log::debug('Chatbot upstream success', [
                'url' => $url,
                'intent' => $payload['intent'] ?? null,
                'products_count' => is_array($payload['products'] ?? null) ? count($payload['products']) : 0,
                'elapsed_ms' => (int) ((microtime(true) - $started) * 1000),
            ]);

            return response()->json($payload);
        } catch (ConnectionException $e) {
            Log::warning('Chatbot connection timeout', [
                'error' => $e->getMessage(),
                'url' => $url,
                'elapsed_ms' => (int) ((microtime(true) - $started) * 1000),
            ]);

            return response()->json([
                'response' => 'Could not reach chatbot service. Ensure Flask is running on port 5000.',
                'reply' => 'Could not reach chatbot service. Ensure Flask is running on port 5000.',
                'intent' => 'error',
                'confidence' => 0.0,
                'extracted_query' => null,
                'product' => null,
                'products' => [],
            ], 504);
        } catch (\Throwable $e) {
            Log::error('Chatbot proxy exception', ['error' => $e->getMessage(), 'url' => $url]);

            return response()->json([
                'response' => 'Could not reach the assistant. Start Flask on port 5000 and set CHATBOT_SERVICE_URL in Laravel .env.',
                'reply' => 'Could not reach the assistant. Start Flask on port 5000 and set CHATBOT_SERVICE_URL in Laravel .env.',
                'intent' => 'error',
                'confidence' => 0.0,
                'extracted_query' => null,
                'product' => null,
                'products' => [],
            ], 502);
        }
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    private function enrichChatbotPayload(array $payload, ChatbotProductSerializer $productSerializer): array
    {
        $products = $payload['products'] ?? null;
        if (! is_array($products) || $products === []) {
            return $payload;
        }

        $productSerializer->resetRotationState();
        $enriched = [];
        foreach ($products as $idx => $row) {
            if (! is_array($row)) {
                continue;
            }
            $enriched[] = $productSerializer->matchOrSerialize($row, (int) $idx);
        }
        $payload['products'] = $enriched;

        if (isset($payload['product']) && is_array($payload['product'])) {
            $payload['product'] = $productSerializer->matchOrSerialize($payload['product'], 0);
        } elseif ($enriched !== []) {
            $payload['product'] = $enriched[0];
        }

        return $payload;
    }
}
