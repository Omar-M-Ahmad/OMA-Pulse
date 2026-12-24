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
        $projects = $organization->projects()->whereRaw('is_demo IS TRUE')->get(['id', 'name']);

        return response()->json([
            'data' => [
                'project_id' => $project->id,
                'name' => $project->name,
                'projects_count' => $projects->count(),
                'events_count' => DB::table('demo_events')->whereIn('project_id', $projects->pluck('id'))->count(),
            ],
            'message' => 'تم تجهيز أربعة مشاريع عرض ببيانات محاكاة منفصلة عن بيانات الاستقبال الفعلية.',
        ], 201);
    }

    public function overview(Request $request, DemoWorkspaceProvisioner $provisioner): JsonResponse
    {
        $organization = $request->user()->organization;
        abort_unless($organization, 403);

        $projects = $organization->projects()->whereRaw('is_demo IS TRUE')->get(['id', 'name', 'environment']);
        if ($projects->count() < DemoWorkspaceProvisioner::PROJECT_COUNT) {
            $provisioner->provision($organization);
            $projects = $organization->projects()->whereRaw('is_demo IS TRUE')->get(['id', 'name', 'environment']);
        }

        $projectIds = $projects->pluck('id');
        $base = DemoEvent::query()->whereIn('project_id', $projectIds);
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
                'project' => $projects->first(),
                'projects' => $projects,
                'metrics' => [
                    'projects' => $projects->count(),
                    'total' => (int) $counts->total,
                    'errors' => (int) $counts->errors,
                    'critical' => (int) $counts->critical,
                    'warnings' => (int) $counts->warnings,
                    'sources' => (clone $base)->distinct('source')->count('source'),
                    'alerts' => DB::table('alert_rules')->whereIn('project_id', $projectIds)->whereRaw('enabled IS TRUE')->count(),
                ],
                'timeline' => $timeline,
                'recent_events' => (clone $base)->latest('occurred_at')->limit(8)->get(['id', 'event_name', 'severity', 'source', 'message', 'occurred_at', 'is_simulated', 'project_id']),
            ],
        ]);
    }

    public function events(Request $request, DemoWorkspaceProvisioner $provisioner): JsonResponse
    {
        $organization = $request->user()->organization;
        abort_unless($organization, 403);

        $projects = $organization->projects()->whereRaw('is_demo IS TRUE')->get(['id', 'name']);
        if ($projects->count() < DemoWorkspaceProvisioner::PROJECT_COUNT) {
            $provisioner->provision($organization);
            $projects = $organization->projects()->whereRaw('is_demo IS TRUE')->get(['id', 'name']);
        }
        if ($projects->isEmpty()) {
            return response()->json(['available' => false, 'data' => []]);
        }

        $events = DB::table('demo_events')
            ->join('projects', 'projects.id', '=', 'demo_events.project_id')
            ->whereIn('demo_events.project_id', $projects->pluck('id'))
            ->select('demo_events.*', 'projects.name as project_name')
            ->orderByDesc('demo_events.occurred_at')
            ->paginate(30);

        return response()->json([
            'available' => true,
            'data' => $events->items(),
            'meta' => [
                'current_page' => $events->currentPage(),
                'last_page' => $events->lastPage(),
                'total' => $events->total(),
                'projects_count' => $projects->count(),
            ],
        ]);
    }
}
