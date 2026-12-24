<?php

namespace App\Services;

use App\Models\Organization;
use App\Models\Project;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class DemoWorkspaceProvisioner
{
    public function provision(Organization $organization): Project
    {
        return DB::transaction(function () use ($organization): Project {
            // PostgreSQL requires a boolean literal; binding PHP true through the
            // generic where() builder can become integer 1 and fail on Neon.
            $existing = $organization->projects()->whereRaw('is_demo IS TRUE')->first();
            if ($existing) {
                return $existing;
            }

            $project = $organization->projects()->create([
                'name' => 'متجر إلكتروني تجريبي',
                'environment' => 'staging',
                'is_demo' => DB::raw('true'),
            ]);

            $rules = [
                ['name' => 'ارتفاع أخطاء الدفع', 'event_name' => 'payment.failed', 'threshold' => 5, 'window_minutes' => 10],
                ['name' => 'تراجع إتمام الطلبات', 'event_name' => 'checkout.completed', 'threshold' => 3, 'window_minutes' => 15],
                ['name' => 'زمن استجابة مرتفع', 'event_name' => 'http.request.slow', 'threshold' => 8, 'window_minutes' => 5],
            ];
            foreach ($rules as $rule) {
                // Let PostgreSQL apply the boolean column default instead of binding 1.
                $project->alertRules()->create($rule);
            }

            $templates = [
                ['event' => 'http.request.completed', 'severity' => 'info', 'source' => 'api-gateway', 'message' => 'اكتمل طلب HTTP بنجاح', 'path' => '/api/v1/products'],
                ['event' => 'user.session.started', 'severity' => 'info', 'source' => 'identity-service', 'message' => 'بدأ المستخدم جلسة جديدة', 'path' => '/auth/session'],
                ['event' => 'cart.item.added', 'severity' => 'info', 'source' => 'commerce-api', 'message' => 'أُضيف منتج إلى سلة التسوق', 'path' => '/cart/items'],
                ['event' => 'checkout.completed', 'severity' => 'info', 'source' => 'checkout-service', 'message' => 'اكتملت عملية الطلب بنجاح', 'path' => '/checkout/complete'],
                ['event' => 'http.request.slow', 'severity' => 'warning', 'source' => 'api-gateway', 'message' => 'زمن استجابة أعلى من الحد المتوقع', 'path' => '/api/v1/search'],
                ['event' => 'inventory.sync.delayed', 'severity' => 'warning', 'source' => 'inventory-worker', 'message' => 'تأخر تحديث مخزون المنتجات', 'path' => 'jobs/inventory-sync'],
                ['event' => 'payment.failed', 'severity' => 'error', 'source' => 'payment-service', 'message' => 'فشل تأكيد عملية دفع تجريبية', 'path' => '/payments/confirm'],
                ['event' => 'database.query.timeout', 'severity' => 'critical', 'source' => 'catalog-service', 'message' => 'تجاوز استعلام قاعدة البيانات مهلة التنفيذ', 'path' => 'postgres/catalog'],
            ];

            $now = Carbon::now();
            $rows = [];
            for ($i = 0; $i < 240; $i++) {
                $template = $templates[($i * 7 + intdiv($i, 9)) % count($templates)];
                $occurredAt = $now->copy()->subMinutes((239 - $i) * 6)->subSeconds(($i * 37) % 59);
                $rows[] = [
                    'project_id' => $project->id,
                    'event_name' => $template['event'],
                    'severity' => $template['severity'],
                    'source' => $template['source'],
                    'message' => $template['message'],
                    'payload' => json_encode([
                        'http_path' => $template['path'],
                        'status_code' => $template['severity'] === 'error' ? 502 : ($template['severity'] === 'critical' ? 504 : 200),
                        'duration_ms' => 35 + (($i * 53) % 940),
                        'region' => ['eu-central-1', 'eu-west-1', 'me-central-1'][$i % 3],
                        'request_id' => 'demo_'.str_pad((string) $i, 6, '0', STR_PAD_LEFT),
                        'simulation' => true,
                    ], JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR),
                    'occurred_at' => $occurredAt,
                    'created_at' => $occurredAt,
                    'updated_at' => $occurredAt,
                ];
            }

            foreach (array_chunk($rows, 80) as $chunk) {
                DB::table('demo_events')->insert($chunk);
            }

            return $project->refresh();
        });
    }
}
