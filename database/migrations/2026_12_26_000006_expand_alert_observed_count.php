<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    public function up(): void
    {
        if (DB::getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE alert_incidents ALTER COLUMN observed_count TYPE BIGINT USING observed_count::BIGINT');
        }
    }

    public function down(): void
    {
        if (DB::getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE alert_incidents ALTER COLUMN observed_count TYPE INTEGER USING observed_count::INTEGER');
        }
    }
};
