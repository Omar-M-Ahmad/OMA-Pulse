<?php

namespace Tests\Feature;

use Tests\TestCase;

class DatabaseConnectionConfigurationTest extends TestCase
{
    public function test_postgresql_uses_emulated_prepares_for_pgbouncer_pooling(): void
    {
        $options = config('database.connections.pgsql.options');
        self::assertTrue($options[\PDO::ATTR_EMULATE_PREPARES]);
    }
}
