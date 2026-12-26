<?php

use Illuminate\\Database\\Migrations\\Migration;
use Illuminate\\Database\\Schema\\Blueprint;
use Illuminate\\Support\\Facades\\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('events', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignId('project_id')->constrained()->cascadeOnDelete();
            $table->string('event_name', 160);
            $table->string('source', 120);
            $table->string('severity', 16)->default('info');
            $table->timestampTz('occurred_at');
            $table->timestampTz('received_at')->useCurrent();
            $table->jsonb('attributes')->default('{}');
            $table->string('idempotency_key', 128)->nullable();
            $table->timestampsTz();

            $table->index(['organization_id', 'received_at']);
            $table->index(['project_id', 'received_at']);
            $table->index(['project_id', 'event_name', 'received_at']);
            $table->unique(['project_id', 'idempotency_key']);
        });

        Schema::create('alert_incidents', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignId('project_id')->constrained()->cascadeOnDelete();
            $table->foreignId('alert_rule_id')->constrained('alert_rules')->cascadeOnDelete();
            $table->string('event_name', 160);
            $table->unsignedInteger('threshold');
            $table->unsignedInteger('observed_count');
            $table->timestampTz('window_started_at');
            $table->timestampTz('triggered_at')->useCurrent();
            $table->timestampTz('acknowledged_at')->nullable();
            $table->timestampsTz();

            $table->unique(['alert_rule_id', 'window_started_at']);
            $table->index(['organization_id', 'triggered_at']);
            $table->index(['project_id', 'acknowledged_at', 'triggered_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('alert_incidents');
        Schema::dropIfExists('events');
    }
};
