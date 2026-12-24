<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\DemoAccountSeeder;
use Inertia\Testing\AssertableInertia as Assert;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class WorkspacePagesDataTest extends TestCase
{
    use RefreshDatabase;

    public function test_alerts_and_settings_pages_render_for_authenticated_users(): void
    {
        $user = User::create([
            'name' => 'Workspace Owner',
            'email' => 'owner@example.com',
            'password' => 'a-secure-password',
        ]);
        $user->organization()->create(['name' => 'Owner Workspace', 'slug' => 'owner-workspace']);

        $this->actingAs($user)->get('/app/alerts')->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('App/Placeholder', false)->where('kind', 'alerts')->where('isDemo', false));
        $this->actingAs($user)->get('/app/settings')->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('App/Placeholder', false)->where('kind', 'settings')->where('auth.user.email', 'owner@example.com'));
    }

    public function test_demo_alert_rules_are_available_through_the_project_api(): void
    {
        $this->seed(DemoAccountSeeder::class);
        $this->postJson('/api/login', config('pulse.demo_account'))->assertOk();

        $projectId = auth()->user()->organization->projects()->whereRaw('is_demo IS TRUE')->value('id');

        $this->getJson("/api/projects/{$projectId}/alert-rules")
            ->assertOk()
            ->assertJsonCount(3, 'data')
            ->assertJsonPath('data.0.enabled', true);
    }



    public function test_customers_can_update_their_profile_and_workspace_settings(): void
    {
        $user = User::create([
            'name' => 'Old Name',
            'email' => 'old@example.com',
            'password' => 'a-secure-password',
        ]);
        $organization = $user->organization()->create([
            'name' => 'Old Workspace',
            'slug' => 'old-workspace',
        ]);

        $this->actingAs($user)->patchJson('/api/settings/profile', [
            'name' => 'New Name',
            'email' => 'NEW@example.com',
        ])->assertOk()
            ->assertJsonPath('data.name', 'New Name')
            ->assertJsonPath('data.email', 'new@example.com');

        $this->patchJson('/api/settings/organization', [
            'name' => 'New Workspace',
        ])->assertOk()->assertJsonPath('data.name', 'New Workspace');

        $this->assertDatabaseHas('users', ['id' => $user->id, 'name' => 'New Name', 'email' => 'new@example.com']);
        $this->assertDatabaseHas('organizations', ['id' => $organization->id, 'name' => 'New Workspace']);
    }

    public function test_customers_can_create_and_toggle_alert_rules(): void
    {
        $user = User::create([
            'name' => 'Alert Owner',
            'email' => 'alerts@example.com',
            'password' => 'a-secure-password',
        ]);
        $organization = $user->organization()->create(['name' => 'Alert Workspace', 'slug' => 'alert-workspace']);
        $project = $organization->projects()->create(['name' => 'Alert Project', 'environment' => 'staging']);

        $this->actingAs($user)->postJson("/api/projects/{$project->id}/alert-rules", [
            'name' => 'Payment failures',
            'event_name' => 'payment.failed',
            'threshold' => 4,
            'window_minutes' => 10,
            'enabled' => true,
        ])->assertCreated()->assertJsonPath('data.enabled', true);

        $ruleId = $project->alertRules()->value('id');

        $this->patchJson("/api/projects/{$project->id}/alert-rules/{$ruleId}", ['enabled' => false])
            ->assertOk()->assertJsonPath('data.enabled', false);

        $this->patchJson("/api/projects/{$project->id}/alert-rules/{$ruleId}", ['enabled' => true])
            ->assertOk()->assertJsonPath('data.enabled', true);
    }

    public function test_public_shell_exposes_favicon_and_social_metadata(): void
    {
        $this->get('/')->assertOk()
            ->assertSee('/favicon.svg')
            ->assertSee('og:description')
            ->assertSee('canonical');
    }
}
