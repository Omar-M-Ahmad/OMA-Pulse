<?php

namespace Tests\Feature;

use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class DemoDashboardTest extends TestCase
{
    public function test_demo_dashboard_renders_the_expected_inertia_page(): void
    {
        $this->get('/dashboard')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('DemoDashboard', false));
    }
}
