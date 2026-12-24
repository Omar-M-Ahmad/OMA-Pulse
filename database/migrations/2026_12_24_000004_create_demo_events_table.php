<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('projects', function (Blueprint $table): void {
            $table->boolean('is_demo')->default(false)->index();
        });

        Schema::create('demo_events', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('project_id')->constrained()->cascadeOnDelete();
            $table->string('event_name', 160);
            $table->string('severity', 16)->index();
            $table->string('source', 120);
            $table->string('message', 500);
            $table->json('payload')->nullable();
            $table->timestamp('occurred_at')->index();
            $table->boolean('is_simulated')->default(true);
            $table->timestamps();
            $table->index(['project_id', 'occurred_at']);
            $table->index(['project_id', 'severity', 'occurred_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('demo_events');
        Schema::table('projects', function (Blueprint $table): void {
            $table->dropIndex(['is_demo']);
            $table->dropColumn('is_demo');
        });
    }
};
