<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
return new class extends Migration {
    public function up(): void {
        Schema::create('organizations', function (Blueprint $table): void {
            $table->id(); $table->foreignId('owner_id')->unique()->constrained('users')->cascadeOnDelete();
            $table->string('name'); $table->string('slug')->unique(); $table->timestamps();
        });
        Schema::create('projects', function (Blueprint $table): void {
            $table->id(); $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->string('name'); $table->string('environment')->default('production');
            $table->timestamps(); $table->index(['organization_id', 'created_at']);
        });
        Schema::create('project_api_keys', function (Blueprint $table): void {
            $table->id(); $table->foreignId('project_id')->constrained()->cascadeOnDelete();
            $table->string('name')->default('Default'); $table->string('key_prefix', 32);
            $table->char('key_hash', 64)->unique(); $table->timestamp('last_used_at')->nullable();
            $table->timestamp('revoked_at')->nullable(); $table->timestamps();
            $table->index(['project_id', 'revoked_at']);
        });
        Schema::create('alert_rules', function (Blueprint $table): void {
            $table->id(); $table->foreignId('project_id')->constrained()->cascadeOnDelete();
            $table->string('name'); $table->string('event_name'); $table->unsignedInteger('threshold');
            $table->unsignedInteger('window_minutes')->default(5); $table->boolean('enabled')->default(true);
            $table->timestamps(); $table->index(['project_id', 'enabled']);
        });
    }
    public function down(): void {
        Schema::dropIfExists('alert_rules'); Schema::dropIfExists('project_api_keys');
        Schema::dropIfExists('projects'); Schema::dropIfExists('organizations');
    }
};
