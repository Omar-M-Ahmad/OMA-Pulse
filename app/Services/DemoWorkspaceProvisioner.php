<?php

namespace App\Services;

use App\Models\Organization;
use App\Models\Project;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class DemoWorkspaceProvisioner
{
    public const PROJECT_COUNT = 4;
    /**
     * Keep the demo workspace deterministic and safe to run on every deploy.
     * Existing customer projects and existing demo telemetry are never rewritten.
     */
    public function provision(Organization $organization): Project
    {
        return DB::transaction(function () use ($organization): Project {
            $definitions = [
                [
                    'name' => 'متجر إلكتروني تجريبي',
                    'environment' => 'staging',
                    'event_count' => 240,
                    'rules' => [
                        ['name' => 'ارتفاع أخطاء الدفع', 'event_name' => 'payment.failed', 'threshold' => 5, 'window_minutes' => 10],
                        ['name' => 'تراجع إتمام الطلبات', 'event_name' => 'checkout.completed', 'threshold' => 3, 'window_minutes' => 15],
                        ['name' => 'زمن استجابة مرتفع', 'event_name' => 'http.request.slow', 'threshold' => 8, 'window_minutes' => 5],
                    ],
                    'events' => [
                        ['http.request.completed', 'info', 'api-gateway', 'اكتمل طلب HTTP بنجاح', '/api/v1/products'],
                        ['user.session.started', 'info', 'identity-service', 'بدأ المستخدم جلسة جديدة', '/auth/session'],
                        ['cart.item.added', 'info', 'commerce-api', 'أُضيف منتج إلى سلة التسوق', '/cart/items'],
                        ['checkout.completed', 'info', 'checkout-service', 'اكتملت عملية الطلب بنجاح', '/checkout/complete'],
                        ['http.request.slow', 'warning', 'api-gateway', 'زمن استجابة أعلى من الحد المتوقع', '/api/v1/search'],
                        ['inventory.sync.delayed', 'warning', 'inventory-worker', 'تأخر تحديث مخزون المنتجات', 'jobs/inventory-sync'],
                        ['payment.failed', 'error', 'payment-service', 'فشل تأكيد عملية دفع تجريبية', '/payments/confirm'],
                        ['database.query.timeout', 'critical', 'catalog-service', 'تجاوز استعلام قاعدة البيانات مهلة التنفيذ', 'postgres/catalog'],
                    ],
                ],
                [
                    'name' => 'تطبيق توصيل تجريبي',
                    'environment' => 'staging',
                    'event_count' => 120,
                    'rules' => [
                        ['name' => 'تأخر تعيين السائق', 'event_name' => 'delivery.assignment.delayed', 'threshold' => 4, 'window_minutes' => 10],
                        ['name' => 'فشل تحديث الموقع', 'event_name' => 'driver.location.failed', 'threshold' => 6, 'window_minutes' => 5],
                        ['name' => 'ارتفاع إلغاء الطلبات', 'event_name' => 'delivery.cancelled', 'threshold' => 5, 'window_minutes' => 15],
                    ],
                    'events' => [
                        ['delivery.created', 'info', 'delivery-api', 'تم إنشاء طلب توصيل جديد', '/deliveries'],
                        ['driver.assigned', 'info', 'dispatch-service', 'تم تعيين سائق للطلب', '/dispatch/assign'],
                        ['driver.location.updated', 'info', 'location-service', 'تم تحديث موقع السائق', '/drivers/location'],
                        ['delivery.assignment.delayed', 'warning', 'dispatch-service', 'تأخر تعيين سائق للطلب', '/dispatch/queue'],
                        ['driver.location.failed', 'error', 'location-service', 'تعذر تحديث موقع السائق', '/drivers/location'],
                        ['delivery.cancelled', 'warning', 'delivery-api', 'تم إلغاء طلب توصيل تجريبي', '/deliveries/cancel'],
                        ['route.calculation.failed', 'critical', 'routing-engine', 'فشل حساب مسار التوصيل', '/routes/estimate'],
                    ],
                ],
                [
                    'name' => 'منصة SaaS تجريبية',
                    'environment' => 'development',
                    'event_count' => 120,
                    'rules' => [
                        ['name' => 'ارتفاع أخطاء المصادقة', 'event_name' => 'auth.login.failed', 'threshold' => 8, 'window_minutes' => 5],
                        ['name' => 'فشل مهام الخلفية', 'event_name' => 'job.failed', 'threshold' => 3, 'window_minutes' => 10],
                        ['name' => 'تجاوز حد API', 'event_name' => 'api.rate_limited', 'threshold' => 10, 'window_minutes' => 5],
                    ],
                    'events' => [
                        ['auth.login.succeeded', 'info', 'auth-service', 'تم تسجيل الدخول بنجاح', '/auth/login'],
                        ['workspace.created', 'info', 'workspace-api', 'تم إنشاء مساحة عمل تجريبية', '/workspaces'],
                        ['subscription.renewed', 'info', 'billing-service', 'تم تجديد الاشتراك التجريبي', '/billing/renew'],
                        ['auth.login.failed', 'warning', 'auth-service', 'محاولة تسجيل دخول غير ناجحة', '/auth/login'],
                        ['api.rate_limited', 'warning', 'api-gateway', 'تم تطبيق حد الطلبات على API', '/api/v1'],
                        ['job.failed', 'error', 'queue-worker', 'فشلت مهمة خلفية تجريبية', 'jobs/worker'],
                        ['database.connection.lost', 'critical', 'database-proxy', 'انقطع اتصال قاعدة البيانات مؤقتاً', 'postgres/connection'],
                    ],
                ],
                [
                    'name' => 'نظام حجوزات تجريبي',
                    'environment' => 'staging',
                    'event_count' => 120,
                    'rules' => [
                        ['name' => 'فشل تأكيد الحجز', 'event_name' => 'booking.confirmation.failed', 'threshold' => 3, 'window_minutes' => 10],
                        ['name' => 'تعارض المواعيد', 'event_name' => 'booking.slot.conflict', 'threshold' => 2, 'window_minutes' => 5],
                        ['name' => 'تأخر إرسال التذكير', 'event_name' => 'notification.reminder.delayed', 'threshold' => 5, 'window_minutes' => 15],
                    ],
                    'events' => [
                        ['booking.created', 'info', 'booking-api', 'تم إنشاء حجز جديد', '/bookings'],
                        ['booking.confirmed', 'info', 'booking-service', 'تم تأكيد الحجز', '/bookings/confirm'],
                        ['calendar.slot.released', 'info', 'calendar-service', 'تم تحرير موعد متاح', '/calendar/slots'],
                        ['booking.slot.conflict', 'warning', 'calendar-service', 'حدث تعارض في موعد الحجز', '/calendar/availability'],
                        ['notification.reminder.delayed', 'warning', 'notification-worker', 'تأخر إرسال تذكير الحجز', 'jobs/reminders'],
                        ['booking.confirmation.failed', 'error', 'booking-service', 'فشل تأكيد الحجز التجريبي', '/bookings/confirm'],
                        ['payment.capture.failed', 'critical', 'payment-service', 'فشل تحصيل دفعة الحجز', '/payments/capture'],
                    ],
                ],
            ];

            $primaryProject = null;

            foreach ($definitions as $definition) {
                $project = $organization->projects()
                    ->whereRaw('is_demo IS TRUE')
                    ->where('name', $definition['name'])
                    ->first();

                if (! $project) {
                    $project = $organization->projects()->create([
                        'name' => $definition['name'],
                        'environment' => $definition['environment'],
                        'is_demo' => DB::raw('true'),
                    ]);
                }

                if ($project->alertRules()->count() === 0) {
                    foreach ($definition['rules'] as $rule) {
                        $project->alertRules()->create($rule);
                    }
                }

                if (! DB::table('demo_events')->where('project_id', $project->id)->exists()) {
                    $this->seedEvents($project, $definition['events'], $definition['event_count']);
                }

                $primaryProject ??= $project;
            }

            return $primaryProject;
        });
    }

    /**
     * @param array<int, array{0:string,1:string,2:string,3:string,4:string}> $templates
     */
    private function seedEvents(Project $project, array $templates, int $count): void
    {
        $now = Carbon::now();
        $rows = [];

        for ($i = 0; $i < $count; $i++) {
            [$event, $severity, $source, $message, $path] = $templates[($i * 7 + intdiv($i, 9)) % count($templates)];
            $occurredAt = $now->copy()->subMinutes(($count - 1 - $i) * 6)->subSeconds(($i * 37) % 59);

            $rows[] = [
                'project_id' => $project->id,
                'event_name' => $event,
                'severity' => $severity,
                'source' => $source,
                'message' => $message,
                'payload' => json_encode([
                    'http_path' => $path,
                    'status_code' => match ($severity) {
                        'error' => 502,
                        'critical' => 504,
                        default => 200,
                    },
                    'duration_ms' => 35 + (($i * 53) % 940),
                    'region' => ['eu-central-1', 'eu-west-1', 'me-central-1'][$i % 3],
                    'request_id' => 'demo_'.$project->id.'_'.str_pad((string) $i, 6, '0', STR_PAD_LEFT),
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
    }
}
