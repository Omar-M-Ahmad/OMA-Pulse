<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Models\ProjectApiKey;
use App\Services\DemoWorkspaceProvisioner;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class ProjectController extends Controller
{
    public function index(Request $request, DemoWorkspaceProvisioner $provisioner): JsonResponse
    {
        $organization = $request->user()->organization;
        abort_unless($organization, 403);

        $demoProjectsCount = $organization->projects()
            ->whereRaw('is_demo IS TRUE')
            ->count();

        if ($demoProjectsCount < DemoWorkspaceProvisioner::PROJECT_COUNT) {
            $provisioner->provision($organization);
        }

        $projects = $organization->projects()
            ->withCount('alertRules')
            ->with([
                'apiKeys' => fn ($query) => $query
                    ->whereNull('revoked_at')
                    ->select('id', 'project_id', 'name', 'key_prefix', 'last_used_at', 'created_at'),
            ])
            ->latest()
            ->get();

        return response()->json(['data' => $projects]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'environment' => ['required', 'in:development,staging,production'],
        ]);

        $organization = $request->user()->organization;
        abort_unless($organization, 403);

        [$project, $plainKey] = DB::transaction(function () use ($organization, $data): array {
            $project = $organization->projects()->create($data);
            $plainKey = 'pulse_live_'.Str::random(48);

            $project->apiKeys()->create([
                'name' => 'Default',
                'key_prefix' => substr($plainKey, 0, 20),
                'key_hash' => hash('sha256', $plainKey),
            ]);

            return [$project, $plainKey];
        });

        return response()->json([
            'data' => $project->load('apiKeys:id,project_id,name,key_prefix,created_at'),
            'secret' => $plainKey,
            'warning' => 'يظهر المفتاح الكامل مرة واحدة فقط. خزّنه في مدير أسرار آمن.',
        ], 201);
    }

    public function update(Request $request, Project $project): JsonResponse
    {
        $this->authorizeProject($request, $project);
        abort_unless(! $project->is_demo, 422, 'لا يمكن تعديل مشاريع المحاكاة.');

        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'environment' => ['required', 'in:development,staging,production'],
        ]);

        $project->update($data);

        return response()->json(['data' => $project->refresh()]);
    }

    public function rotateKey(Request $request, Project $project): JsonResponse
    {
        $this->authorizeProject($request, $project);
        abort_unless(! $project->is_demo, 422, 'لا يمكن تدوير مفاتيح مشاريع المحاكاة.');

        $plainKey = 'pulse_live_'.Str::random(48);

        $key = DB::transaction(function () use ($project, $plainKey): ProjectApiKey {
            $project->apiKeys()->whereNull('revoked_at')->update(['revoked_at' => now()]);

            return $project->apiKeys()->create([
                'name' => 'Rotated key',
                'key_prefix' => substr($plainKey, 0, 20),
                'key_hash' => hash('sha256', $plainKey),
            ]);
        });

        return response()->json([
            'data' => $key->only('id', 'name', 'key_prefix', 'created_at'),
            'secret' => $plainKey,
            'warning' => 'لن يمكن عرض هذا المفتاح مرة أخرى.',
        ], 201);
    }

    public function destroy(Request $request, Project $project): JsonResponse
    {
        $this->authorizeProject($request, $project);
        abort_unless(! $project->is_demo, 422, 'لا يمكن حذف مشاريع المحاكاة.');
        $project->delete();

        return response()->json(['message' => 'تم حذف المشروع ومفاتيحه وقواعده المرتبطة.']);
    }

    private function authorizeProject(Request $request, Project $project): void
    {
        abort_unless($request->user()->organization?->id === $project->organization_id, 404);
    }
}
