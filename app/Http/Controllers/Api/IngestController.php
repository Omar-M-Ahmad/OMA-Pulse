<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

class IngestController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $authorization = $request->header('Authorization');
        abort_unless(is_string($authorization) && str_starts_with($authorization, 'Bearer '), 401);

        try {
            $headers = ['Authorization' => $authorization];
            if ($request->hasHeader('Idempotency-Key')) {
                $headers['Idempotency-Key'] = (string) $request->header('Idempotency-Key');
            }

            $response = Http::acceptJson()
                ->withHeaders($headers)
                ->timeout(8)
                ->post(rtrim((string) config('pulse.engine_url'), '/').'/v1/events', $request->json()->all());

            return response()->json($response->json() ?? [
                'error' => 'engine_error',
                'message' => 'تعذر معالجة الحدث.',
            ], $response->status());
        } catch (\Illuminate\Http\Client\ConnectionException) {
            return response()->json([
                'error' => 'engine_unavailable',
                'message' => 'محرك استقبال الأحداث غير متاح حالياً.',
            ], 503);
        }
    }
}
