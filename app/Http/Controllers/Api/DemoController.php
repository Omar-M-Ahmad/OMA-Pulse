<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\DemoEvent;
use App\Services\DemoWorkspaceProvisioner;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DemoController extends Controller
{
    public function activate(Request $request, DemoWorkspaceProvisioner $provisioner): JsonResponse
    {
        $organization = $request->user()->organization;
        abort_unless($organization, 403);
        $project = $provisioner->provision($organization);

        return response()->json([
            'data' => ['project_id' => $project->id, 'name' => $project->name, 'events_count' => DB::table('demo_events')->where('project_id', $project->id)->count()],
            'message' => 'تم تجهيز بيئة العرض ببيانات محاكاة منفصلة عن بيانات الاستقبال الفعلية.',
        ], 201);
    }

    public function overview(Request $request, DemoWorkspaceProvisioner $provisioner): JsonResponse
    {
        $organization = $request->user()->organization;
        abort_unless($organization, 403);
        $project = $organization->projects()->whereRaw('is_demo IS TRUE')->first();
        if (! $project) $project = $provisioner->provision($organization);

        $base = DemoEvent::query()->where('project_id', $project->id);
        $counts = (clone $base)->selectRaw('COUNT(*) as total')
            ->selectRaw("SUM(CASE WHEN severity = 'error' THEN 1 ELSE 0 END) as errors")
            ->selectRaw("SUM(CASE WHEN severity = 'critical' THEN 1 ELSE 0 END) as critical")
            ->selectRaw("SUM(CASE WHEN severity = 'warning' THEN 1 ELSE 0 END) as warnings")->first();

        $hourly = (clone $base)->where('occurred_at', '>=', now()->subHours(24))
            ->orderBy('occurred_at')->get(['occurred_at']);
        $timeline = $hourly->groupBy(fn ($event) => $event->occurred_at->format('H:00'))
            ->map(fn ($events, $hour) => ['hour' => $hour, 'total' => $events->count()])->values();

        return response()->json([
            'available' => true,
            'data' => [
                'project' => $project->only('id', 'name', 'environment'),
                'metrics' => [
                    'total' => (int) $counts->total, 'errors' => (int) $counts->errors,
                    'critical' => (int) $counts->critical, 'warnings' => (int) $counts->warnings,
                    'sources' => (clone $base)->distinct('source')->count('source'),
                    'alerts' => $project->alertRules()->whereRaw('enabled IS TRUE')->count(),
                ],
                'timeline' => $timeline,
                'recent_events' => (clone $base)->latest('occurred_at')->limit(8)->get(['id', 'event_name', 'severity', 'source', 'message', 'occurred_at', 'is_simulated']),
            ],
        ]);
    }

    public function events(Request $request): JsonResponse
    {
        $organization = $request->user()->organization;
        abort_unless($organization, 403);
        $project = $organization->projects()->whereRaw('is_demo IS TRUE')->first();
        if (! $project) return response()->json(['available' => false, 'data' => []]);
        $events = DemoEvent::query()->where('project_id', $project->id)->latest('occurred_at')->paginate(30);
        return response()->json(['available' => true, 'data' => $events->items(), 'meta' => [
            'current_page' => $events->currentPage(), 'last_page' => $events->lastPage(), 'total' => $events->total(),
        ]]);
    }
}
