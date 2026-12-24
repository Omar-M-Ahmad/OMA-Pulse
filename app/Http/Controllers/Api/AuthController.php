<?php
namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Models\Organization;
use App\Models\User;
use App\Services\DemoWorkspaceProvisioner;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
class AuthController extends Controller {
    public function register(Request $request, DemoWorkspaceProvisioner $demo): JsonResponse {
        if (is_string($request->input('email'))) {
            $request->merge(['email' => Str::lower(trim($request->input('email')))]);
        }
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:12', 'confirmed'],
            'organization' => ['required', 'string', 'max:120'],
        ]);
        $user = DB::transaction(function () use ($data, $demo): User {
            $user = User::create(['name' => $data['name'], 'email' => $data['email'], 'password' => $data['password']]);
            $organization = Organization::create([
                'owner_id' => $user->id, 'name' => $data['organization'],
                'slug' => Str::slug($data['organization']).'-'.Str::lower(Str::random(6)),
            ]);
            $demo->provision($organization);
            return $user;
        });
        Auth::login($user);
        $request->session()->regenerate();
        return response()->json(['user' => $user->only('id', 'name', 'email'), 'message' => 'تم إنشاء الحساب ومساحة العمل وتجهيز بيئة عرض توضيحية.'], 201);
    }
    public function login(Request $request): JsonResponse {
        if (is_string($request->input('email'))) {
            $request->merge(['email' => Str::lower(trim($request->input('email')))]);
        }
        $credentials = $request->validate(['email' => ['required', 'email'], 'password' => ['required', 'string']]);
        if (! Auth::attempt(['email' => $credentials['email'], 'password' => $credentials['password']], $request->boolean('remember'))) {
            return response()->json(['message' => 'بيانات الدخول غير صحيحة.'], 422);
        }
        $request->session()->regenerate();
        return response()->json(['user' => $request->user()->only('id', 'name', 'email')]);
    }
    public function logout(Request $request): JsonResponse {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();
        return response()->json(['message' => 'تم تسجيل الخروج.']);
    }
    public function me(Request $request): JsonResponse {
        return response()->json([
            'user' => $request->user()->only('id', 'name', 'email'),
            'organization' => $request->user()->organization()->first(['id', 'name', 'slug']),
        ]);
    }
}
