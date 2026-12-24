<?php

namespace Tests\Feature;

use PHPUnit\Framework\TestCase;

class DatabaseConnectionConfigurationTest extends TestCase
{
    public function test_postgresql_uses_emulated_prepares_for_pgbouncer_pooling(): void
    {
        $options = require base_path('config/database.php');
        self::assertTrue($options['connections']['pgsql']['options'][\PDO::ATTR_EMULATE_PREPARES]);
    }
}
