<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\DemoAccountSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DemoAccountSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_seeded_demo_account_can_log_in_and_view_its_sample_telemetry(): void
    {
        $this->seed(DemoAccountSeeder::class);

        $credentials = config('pulse.demo_account');
        $this->postJson('/api/login', $credentials)->assertOk();

        $this->getJson('/api/demo/overview')->assertOk()
            ->assertJsonPath('available', true)
            ->assertJsonPath('data.metrics.total', 600)
            ->assertJsonPath('data.metrics.projects', 4)
            ->assertJsonPath('data.metrics.alerts', 12);

        $this->getJson('/api/demo/events')->assertOk()
            ->assertJsonPath('available', true)
            ->assertJsonPath('meta.total', 600)
            ->assertJsonPath('meta.projects_count', 4);
    }

    public function test_demo_account_is_read_only_but_can_log_out(): void
    {
        $this->seed(DemoAccountSeeder::class);
        $this->postJson('/api/login', config('pulse.demo_account'))->assertOk();

        $this->postJson('/api/projects', [
            'name' => 'Should not be created',
            'environment' => 'production',
        ])->assertForbidden();

        $this->postJson('/api/logout')->assertOk();
    }

    public function test_existing_customer_keeps_their_project_and_gets_a_separate_demo_project(): void
    {
        $user = User::create(['name' => 'Customer', 'email' => 'customer@example.com', 'password' => 'a-secure-password']);
        $organization = $user->organization()->create(['name' => 'Customer Org', 'slug' => 'customer-org']);
        $customerProject = $organization->projects()->create(['name' => 'My first project', 'environment' => 'production']);

        $this->actingAs($user)->getJson('/api/demo/overview')->assertOk()
            ->assertJsonPath('data.metrics.total', 600);

        $this->assertDatabaseHas('projects', ['id' => $customerProject->id, 'is_demo' => false]);
        $this->assertSame(5, $organization->projects()->count());
        $this->assertSame(4, $organization->projects()->whereRaw('is_demo IS TRUE')->count());
    }
}
