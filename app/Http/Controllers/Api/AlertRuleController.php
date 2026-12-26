<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AlertRule;
use App\Models\Project;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AlertRuleController extends Controller
{
    public function index(Request $request, Project $project): JsonResponse
    {
        $this->authorizeProject($request, $project);

        return response()->json(['data' => $project->alertRules()->latest()->get()]);
    }

    public function store(Request $request, Project $project): JsonResponse
    {
        $this->authorizeProject($request, $project);
        abort_unless(! $project->is_demo, 422, 'لا يمكن ربط قواعد فعلية بمشاريع المحاكاة.');

        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'event_name' => ['required', 'string', 'max:160'],
            'threshold' => ['required', 'integer', 'min:1', 'max:1000000'],
            'window_minutes' => ['required', 'integer', 'min:1', 'max:1440'],
            'enabled' => ['sometimes', 'boolean'],
        ]);

        $enabled = $data['enabled'] ?? null;
        unset($data['enabled']);

        $rule = $project->alertRules()->create($data);

        if ($enabled !== null) {
            DB::table('alert_rules')
                ->where('id', $rule->id)
                ->update(['enabled' => DB::raw($enabled ? 'true' : 'false')]);
            $rule->refresh();
        }

        return response()->json(['data' => $rule], 201);
    }

    public function update(Request $request, Project $project, AlertRule $rule): JsonResponse
    {
        $this->authorizeProject($request, $project);
        abort_unless($rule->project_id === $project->id, 404);
        abort_unless(! $project->is_demo, 422, 'لا يمكن تعديل قواعد مشاريع المحاكاة.');

        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:120'],
            'event_name' => ['sometimes', 'string', 'max:160'],
            'threshold' => ['sometimes', 'integer', 'min:1', 'max:1000000'],
            'window_minutes' => ['sometimes', 'integer', 'min:1', 'max:1440'],
            'enabled' => ['sometimes', 'boolean'],
        ]);

        $enabled = $data['enabled'] ?? null;
        unset($data['enabled']);

        if ($data !== []) {
            $rule->update($data);
        }

        if ($enabled !== null) {
            DB::table('alert_rules')
                ->where('id', $rule->id)
                ->update(['enabled' => DB::raw($enabled ? 'true' : 'false')]);
        }

        return response()->json(['data' => $rule->refresh()]);
    }

    public function destroy(Request $request, Project $project, AlertRule $rule): JsonResponse
    {
        $this->authorizeProject($request, $project);
        abort_unless($rule->project_id === $project->id, 404);
        abort_unless(! $project->is_demo, 422, 'لا يمكن حذف قواعد مشاريع المحاكاة.');

        $rule->delete();

        return response()->json(['message' => 'تم حذف قاعدة التنبيه.']);
    }

    private function authorizeProject(Request $request, Project $project): void
    {
        abort_unless($request->user()->organization?->id === $project->organization_id, 404);
    }
}
