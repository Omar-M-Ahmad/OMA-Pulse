<?php

namespace Tests\Feature;

use Tests\TestCase;

class HomepageTest extends TestCase
{
    public function test_homepage_returns_successful_response(): void
    {
        $this->get('/')->assertOk();
    }
}
