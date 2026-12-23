<?php
namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Models\AlertRule;
use App\Models\Project;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
class AlertRuleController extends Controller {
    public function index(Request $request, Project $project): JsonResponse {
        $this->authorizeProject($request, $project);
        return response()->json(['data' => $project->alertRules()->latest()->get()]);
    }
    public function store(Request $request, Project $project): JsonResponse {
        $this->authorizeProject($request, $project);
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'event_name' => ['required', 'string', 'max:160'],
            'threshold' => ['required', 'integer', 'min:1', 'max:1000000'],
            'window_minutes' => ['required', 'integer', 'min:1', 'max:1440'],
            'enabled' => ['sometimes', 'boolean'],
        ]);
        return response()->json(['data' => $project->alertRules()->create($data)], 201);
    }
    public function update(Request $request, Project $project, AlertRule $rule): JsonResponse {
        $this->authorizeProject($request, $project);
        abort_unless($rule->project_id === $project->id, 404);
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:120'],
            'event_name' => ['sometimes', 'string', 'max:160'],
            'threshold' => ['sometimes', 'integer', 'min:1', 'max:1000000'],
            'window_minutes' => ['sometimes', 'integer', 'min:1', 'max:1440'],
            'enabled' => ['sometimes', 'boolean'],
        ]);
        $rule->update($data);
        return response()->json(['data' => $rule->refresh()]);
    }
    public function destroy(Request $request, Project $project, AlertRule $rule): JsonResponse {
        $this->authorizeProject($request, $project);
        abort_unless($rule->project_id === $project->id, 404);
        $rule->delete();
        return response()->json(['message' => 'تم حذف قاعدة التنبيه.']);
    }
    private function authorizeProject(Request $request, Project $project): void {
        abort_unless($request->user()->organization?->id === $project->organization_id, 404);
    }
}
