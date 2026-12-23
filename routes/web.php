<?php

use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DemoDashboardController;
use Illuminate\Support\Facades\Route;

Route::get('/', DashboardController::class)->name('home');
Route::get('/dashboard', DemoDashboardController::class)->name('dashboard.demo');
