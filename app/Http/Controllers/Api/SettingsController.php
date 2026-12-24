<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class SettingsController extends Controller
{
    public function updateProfile(Request $request): JsonResponse
    {
        if (is_string($request->input('email'))) {
            $request->merge(['email' => mb_strtolower(trim($request->input('email')))]);
        }

        $user = $request->user();

        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
        ]);

        if ($data['email'] !== $user->email) {
            $user->email_verified_at = null;
        }

        $user->fill($data)->save();

        return response()->json([
            'data' => $user->only('id', 'name', 'email'),
            'message' => 'تم تحديث بيانات الحساب.',
        ]);
    }

    public function updateOrganization(Request $request): JsonResponse
    {
        $organization = $request->user()->organization;
        abort_unless($organization, 404);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
        ]);

        $organization->update($data);

        return response()->json([
            'data' => $organization->only('id', 'name', 'slug'),
            'message' => 'تم تحديث اسم مساحة العمل.',
        ]);
    }
}
