<?php
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DemoDashboardController;
use App\Http\Controllers\Api\AlertRuleController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ProjectController;
use App\Http\Middleware\EnsureControlPlaneEnabled;
use Illuminate\Support\Facades\Route;
Route::get('/', DashboardController::class)->name('home');
Route::get('/dashboard', DemoDashboardController::class)->name('dashboard.demo');

Route::prefix('api')->middleware(EnsureControlPlaneEnabled::class)->group(function (): void {
    Route::middleware('guest')->group(function (): void {
        Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:5,1');
        Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1');
    });
    Route::middleware('auth')->group(function (): void {
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::get('/me', [AuthController::class, 'me']);
        Route::get('/projects', [ProjectController::class, 'index']);
        Route::post('/projects', [ProjectController::class, 'store']);
        Route::delete('/projects/{project}', [ProjectController::class, 'destroy']);
        Route::post('/projects/{project}/keys/rotate', [ProjectController::class, 'rotateKey']);
        Route::get('/projects/{project}/alert-rules', [AlertRuleController::class, 'index']);
        Route::post('/projects/{project}/alert-rules', [AlertRuleController::class, 'store']);
        Route::patch('/projects/{project}/alert-rules/{rule}', [AlertRuleController::class, 'update']);
        Route::delete('/projects/{project}/alert-rules/{rule}', [AlertRuleController::class, 'destroy']);
    });
});
