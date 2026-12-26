<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AlertIncident;
use App\Models\TelemetryEvent;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TelemetryController extends Controller
{
    public function overview(Request $request): JsonResponse
    {
        $organizationId = $request->user()->organization?->id;
        abort_unless($organizationId, 403);

        $base = TelemetryEvent::query()->where('organization_id', $organizationId);
        $recent = (clone $base)->with('project:id,name')->latest('received_at')->limit(10)->get();
        $lastDay = (clone $base)->where('received_at', '>=', now()->subDay())->get(['received_at']);
        $timeline = $lastDay->groupBy(fn ($event) => $event->received_at->format('H:00'))
            ->map(fn ($events, $hour) => ['hour' => $hour, 'total' => $events->count()])
            ->values();

        return response()->json([
            'data' => [
                'metrics' => [
                    'projects' => $request->user()->organization->projects()->whereRaw('is_demo IS FALSE')->count(),
                    'total' => (clone $base)->count(),
                    'errors' => (clone $base)->whereIn('severity', ['error', 'critical'])->count(),
                    'critical' => (clone $base)->where('severity', 'critical')->count(),
                    'warnings' => (clone $base)->where('severity', 'warning')->count(),
                    'sources' => (clone $base)->distinct()->count('source'),
                    'alerts' => AlertIncident::query()->where('organization_id', $organizationId)->whereNull('acknowledged_at')->count(),
                ],
                'timeline' => $timeline,
                'recent_events' => $recent->map(fn ($event) => [
                    'id' => $event->id,
                    'event_name' => $event->event_name,
                    'severity' => $event->severity,
                    'source' => $event->source,
                    'message' => $event->attributes['message'] ?? $event->event_name,
                    'occurred_at' => $event->occurred_at,
                    'received_at' => $event->received_at,
                    'project_name' => $event->project?->name,
                    'is_simulated' => false,
                ]),
            ],
        ]);
    }

    public function events(Request $request): JsonResponse
    {
        $organizationId = $request->user()->organization?->id;
        abort_unless($organizationId, 403);

        $events = TelemetryEvent::query()
            ->with('project:id,name')
            ->where('organization_id', $organizationId)
            ->when($request->filled('project_id'), fn ($query) => $query->where('project_id', $request->integer('project_id')))
            ->when($request->filled('severity'), fn ($query) => $query->where('severity', $request->string('severity')->toString()))
            ->when($request->filled('event_name'), fn ($query) => $query->where('event_name', 'like', '%'.$request->string('event_name')->toString().'%'))
            ->latest('received_at')
            ->paginate(50);

        return response()->json([
            'data' => $events->getCollection()->map(fn ($event) => [
                'id' => $event->id,
                'event_name' => $event->event_name,
                'severity' => $event->severity,
                'source' => $event->source,
                'message' => $event->attributes['message'] ?? $event->event_name,
                'attributes' => $event->attributes,
                'occurred_at' => $event->occurred_at,
                'received_at' => $event->received_at,
                'project_id' => $event->project_id,
                'project_name' => $event->project?->name,
                'is_simulated' => false,
            ]),
            'meta' => [
                'current_page' => $events->currentPage(),
                'last_page' => $events->lastPage(),
                'total' => $events->total(),
            ],
        ]);
    }

    public function incidents(Request $request): JsonResponse
    {
        $organizationId = $request->user()->organization?->id;
        abort_unless($organizationId, 403);

        $incidents = AlertIncident::query()
            ->with(['project:id,name', 'rule:id,name'])
            ->where('organization_id', $organizationId)
            ->latest('triggered_at')
            ->paginate(30);

        return response()->json([
            'data' => $incidents->getCollection()->map(fn ($incident) => [
                'id' => $incident->id,
                'event_name' => $incident->event_name,
                'threshold' => $incident->threshold,
                'observed_count' => $incident->observed_count,
                'window_started_at' => $incident->window_started_at,
                'triggered_at' => $incident->triggered_at,
                'acknowledged_at' => $incident->acknowledged_at,
                'project_name' => $incident->project?->name,
                'rule_name' => $incident->rule?->name,
            ]),
            'meta' => ['current_page' => $incidents->currentPage(), 'total' => $incidents->total()],
        ]);
    }

    public function acknowledge(Request $request, AlertIncident $incident): JsonResponse
    {
        abort_unless($incident->organization_id === $request->user()->organization?->id, 404);
        $incident->forceFill(['acknowledged_at' => now()])->save();

        return response()->json(['message' => 'تم تأكيد استلام التنبيه.', 'data' => [
            'id' => $incident->id,
            'acknowledged_at' => $incident->acknowledged_at,
        ]]);
    }
}
