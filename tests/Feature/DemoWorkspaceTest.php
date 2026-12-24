<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DemoWorkspaceTest extends TestCase
{
    use RefreshDatabase;

    public function test_new_registration_receives_an_isolated_demo_project_and_realistic_sample_events(): void
    {
        $this->postJson('/api/register', [
            'name' => 'Demo Customer',
            'email' => 'demo@example.com',
            'password' => 'a-secure-password',
            'password_confirmation' => 'a-secure-password',
            'organization' => 'Demo Customer Workspace',
        ])->assertCreated();

        $user = User::where('email', 'demo@example.com')->firstOrFail();
        $project = $user->organization->projects()->where('is_demo', true)->firstOrFail();

        $this->assertSame(240, $project->getConnection()->table('demo_events')->where('project_id', $project->id)->count());
        $this->assertSame(3, $project->alertRules()->count());
        $this->assertDatabaseHas('demo_events', ['project_id' => $project->id, 'is_simulated' => true]);
    }

    public function test_existing_customer_gets_demo_data_on_first_dashboard_overview_and_activation_is_idempotent(): void
    {
        $user = User::create(['name' => 'Existing', 'email' => 'existing@example.com', 'password' => 'a-secure-password']);
        $user->organization()->create(['name' => 'Existing Workspace', 'slug' => 'existing-workspace']);

        $this->actingAs($user)->getJson('/api/demo/overview')->assertOk()
            ->assertJsonPath('available', true)
            ->assertJsonPath('data.metrics.total', 600);

        $projectCount = $user->organization->projects()->count();
        $this->postJson('/api/demo/activate')->assertCreated();
        $this->assertSame($projectCount, $user->organization->projects()->count());
    }


    public function test_existing_customer_gets_all_demo_projects_when_loading_the_projects_api_directly(): void
    {
        $user = User::create(['name' => 'Projects Owner', 'email' => 'projects@example.com', 'password' => 'a-secure-password']);
        $organization = $user->organization()->create(['name' => 'Projects Workspace', 'slug' => 'projects-workspace']);
        $organization->projects()->create(['name' => 'Customer Production', 'environment' => 'production']);

        $response = $this->actingAs($user)->getJson('/api/projects')->assertOk();
        $this->assertSame(5, count($response->json('data')));
        $this->assertSame(4, $organization->projects()->whereRaw('is_demo IS TRUE')->count());
        $this->assertSame(600, $organization->projects()->whereRaw('is_demo IS TRUE')->get()->sum(
            fn ($project) => $project->getConnection()->table('demo_events')->where('project_id', $project->id)->count()
        ));
    }

    public function test_demo_events_are_scoped_to_the_authenticated_users_organization(): void
    {
        $first = User::create(['name' => 'First', 'email' => 'first@example.com', 'password' => 'a-secure-password']);
        $first->organization()->create(['name' => 'First Workspace', 'slug' => 'first-workspace']);
        $this->actingAs($first)->getJson('/api/demo/overview')->assertOk();

        $second = User::create(['name' => 'Second', 'email' => 'second@example.com', 'password' => 'a-secure-password']);
        $second->organization()->create(['name' => 'Second Workspace', 'slug' => 'second-workspace']);
        $firstDemoIds = $first->organization->projects()->whereRaw('is_demo IS TRUE')->pluck('id')->all();

        $response = $this->actingAs($second)->getJson('/api/demo/events')->assertOk()
            ->assertJsonPath('available', true)
            ->assertJsonPath('meta.total', 600)
            ->assertJsonPath('meta.projects_count', 4);

        $this->assertNotContains($response->json('data.0.project_id'), $firstDemoIds);
        $this->assertSame(4, $second->organization->projects()->whereRaw('is_demo IS TRUE')->count());
    }
}
