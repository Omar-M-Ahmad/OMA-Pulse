<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\Vite;
use Tests\TestCase;

class HomepageTest extends TestCase
{
    public function test_homepage_returns_successful_response(): void
    {
        Vite::fake();

        $this->get('/')->assertOk();
    }
}
