<?php

namespace Tests\Feature;

use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AuthenticationPagesTest extends TestCase
{
    public function test_guests_can_open_login_and_registration_pages(): void
    {
        $this->get('/login')->assertOk()->assertInertia(fn (Assert $page) => $page->component('Auth/Login', false)->where('demoAccount.email', 'demo@omapulse.app')->where('demoAccount.password', 'PulseDemo2026!'));
        $this->get('/register')->assertOk()->assertInertia(fn (Assert $page) => $page->component('Auth/Register', false));
    }

    public function test_workspace_pages_require_authentication(): void
    {
        $this->get('/app')->assertRedirect('/login');
        $this->get('/app/projects')->assertRedirect('/login');
    }

    public function test_legacy_dashboard_redirects_guests_to_login(): void
    {
        $this->get('/dashboard')->assertRedirect('/login');
    }
}
