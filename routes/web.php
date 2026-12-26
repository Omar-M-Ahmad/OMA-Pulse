<?php

use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DemoDashboardController;
use App\Http\Controllers\Api\AlertRuleController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\DemoController;
use App\Http\Controllers\Api\IngestController;
use App\Http\Controllers\Api\TelemetryController;
use App\Http\Controllers\Api\ProjectController;
use App\Http\Controllers\Api\SettingsController;
use App\Http\Middleware\EnsureControlPlaneEnabled;
use App\Http\Middleware\EnsureDemoAccountReadOnly;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', DashboardController::class)->name('home');
Route::get('/demo', DemoDashboardController::class)->name('dashboard.demo');
Route::get('/dashboard', fn () => auth()->check() ? redirect('/app') : redirect('/login'))->name('dashboard');

Route::middleware('guest')->group(function (): void {
    Route::get('/login', fn () => Inertia::render('Auth/Login', [
        'demoAccount' => config('pulse.demo_account'),
    ]))->name('login');
    Route::get('/register', fn () => Inertia::render('Auth/Register'))->name('register');
});

Route::middleware('auth')->prefix('app')->group(function (): void {
    $shared = fn () => [
        'auth' => ['user' => auth()->user()->only('id', 'name', 'email')],
        'organization' => auth()->user()->organization?->only('name'),
        'isDemo' => auth()->user()->email === config('pulse.demo_account.email'),
    ];
    Route::get('/', fn () => Inertia::render('App/Dashboard', $shared()))->name('app.dashboard');
    Route::get('/projects', fn () => Inertia::render('App/Projects', $shared()))->name('app.projects');
    Route::get('/events', fn () => Inertia::render('App/Placeholder', [...$shared(), 'kind' => 'events']))->name('app.events');
    Route::get('/alerts', fn () => Inertia::render('App/Placeholder', [...$shared(), 'kind' => 'alerts']))->name('app.alerts');
    Route::get('/settings', fn () => Inertia::render('App/Placeholder', [...$shared(), 'kind' => 'settings']))->name('app.settings');
});

Route::prefix('api')->middleware(EnsureControlPlaneEnabled::class)->group(function (): void {
    Route::post('/ingest/v1/events', [IngestController::class, 'store'])
        ->withoutMiddleware([
            \Illuminate\Foundation\Http\Middleware\ValidateCsrfToken::class,
        ])
        ->middleware('throttle:120,1');
    Route::middleware('guest')->group(function (): void {
        Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:5,1');
        Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1');
    });
    Route::middleware(['auth', EnsureDemoAccountReadOnly::class])->group(function (): void {
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::get('/me', [AuthController::class, 'me']);
        Route::get('/overview', [TelemetryController::class, 'overview']);
        Route::get('/events', [TelemetryController::class, 'events']);
        Route::get('/alerts/incidents', [TelemetryController::class, 'incidents']);
        Route::post('/alerts/incidents/{incident}/acknowledge', [TelemetryController::class, 'acknowledge']);
        Route::patch('/settings/profile', [SettingsController::class, 'updateProfile']);
        Route::patch('/settings/organization', [SettingsController::class, 'updateOrganization']);
        Route::get('/projects', [ProjectController::class, 'index']);
        Route::post('/projects', [ProjectController::class, 'store']);
        Route::patch('/projects/{project}', [ProjectController::class, 'update']);
        Route::delete('/projects/{project}', [ProjectController::class, 'destroy']);
        Route::post('/projects/{project}/keys/rotate', [ProjectController::class, 'rotateKey']);
        Route::get('/projects/{project}/alert-rules', [AlertRuleController::class, 'index']);
        Route::post('/projects/{project}/alert-rules', [AlertRuleController::class, 'store']);
        Route::patch('/projects/{project}/alert-rules/{rule}', [AlertRuleController::class, 'update']);
        Route::delete('/projects/{project}/alert-rules/{rule}', [AlertRuleController::class, 'destroy']);
        Route::post('/demo/activate', [DemoController::class, 'activate']);
        Route::get('/demo/overview', [DemoController::class, 'overview']);
        Route::get('/demo/events', [DemoController::class, 'events']);
    });
});
