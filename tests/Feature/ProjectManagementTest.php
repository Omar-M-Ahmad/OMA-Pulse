<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProjectManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_project_owner_can_edit_alert_rule_configuration(): void
    {
        $user = User::create([
            'name' => 'Rule Owner',
            'email' => 'rules@example.com',
            'password' => 'a-secure-password',
        ]);
        $organization = $user->organization()->create([
            'name' => 'Rules Workspace',
            'slug' => 'rules-workspace',
        ]);
        $project = $organization->projects()->create([
            'name' => 'Checkout',
            'environment' => 'production',
        ]);
        $rule = $project->alertRules()->create([
            'name' => 'Payment errors',
            'event_name' => 'payment.failed',
            'threshold' => 5,
            'window_minutes' => 10,
        ]);

        $this->actingAs($user)
            ->patchJson('/api/projects/'.$project->id.'/alert-rules/'.$rule->id, [
                'name' => 'Critical payment errors',
                'event_name' => 'payment.declined',
                'threshold' => 3,
                'window_minutes' => 15,
                'enabled' => false,
            ])
            ->assertOk()
            ->assertJsonPath('data.name', 'Critical payment errors')
            ->assertJsonPath('data.event_name', 'payment.declined')
            ->assertJsonPath('data.threshold', 3)
            ->assertJsonPath('data.window_minutes', 15)
            ->assertJsonPath('data.enabled', false);

        $this->assertDatabaseHas('alert_rules', [
            'id' => $rule->id,
            'project_id' => $project->id,
            'name' => 'Critical payment errors',
            'event_name' => 'payment.declined',
            'threshold' => 3,
            'window_minutes' => 15,
            'enabled' => false,
        ]);
    }

    public function test_project_owner_can_rename_project_and_change_environment(): void
    {
        $user = User::create([
            'name' => 'Project Editor',
            'email' => 'project-editor@example.com',
            'password' => 'a-secure-password',
        ]);
        $organization = $user->organization()->create([
            'name' => 'Editor Workspace',
            'slug' => 'editor-workspace',
        ]);
        $project = $organization->projects()->create([
            'name' => 'Old project name',
            'environment' => 'development',
        ]);

        $this->actingAs($user)
            ->patchJson('/api/projects/'.$project->id, [
                'name' => 'Production Checkout',
                'environment' => 'production',
            ])
            ->assertOk()
            ->assertJsonPath('data.name', 'Production Checkout')
            ->assertJsonPath('data.environment', 'production');

        $this->assertDatabaseHas('projects', [
            'id' => $project->id,
            'name' => 'Production Checkout',
            'environment' => 'production',
        ]);
    }

    public function test_demo_project_alert_rules_cannot_be_used_as_live_rules(): void
    {
        $user = User::create([
            'name' => 'Demo Project Owner',
            'email' => 'demo-project@example.com',
            'password' => 'a-secure-password',
        ]);
        $organization = $user->organization()->create([
            'name' => 'Demo Workspace',
            'slug' => 'demo-workspace',
        ]);
        $project = $organization->projects()->create([
            'name' => 'Simulated project',
            'environment' => 'staging',
            'is_demo' => true,
        ]);

        $this->actingAs($user)
            ->postJson('/api/projects/'.$project->id.'/alert-rules', [
                'name' => 'Payment errors',
                'event_name' => 'payment.failed',
                'threshold' => 2,
                'window_minutes' => 5,
            ])
            ->assertStatus(422);

        $this->assertDatabaseMissing('alert_rules', ['project_id' => $project->id]);
    }

    public function test_project_owner_can_delete_a_project_and_its_dependent_records(): void
    {
        $user = User::create([
            'name' => 'Project Owner',
            'email' => 'projects@example.com',
            'password' => 'a-secure-password',
        ]);
        $organization = $user->organization()->create([
            'name' => 'Projects Workspace',
            'slug' => 'projects-workspace',
        ]);
        $project = $organization->projects()->create([
            'name' => 'Temporary project',
            'environment' => 'development',
        ]);
        $project->alertRules()->create([
            'name' => 'Temporary rule',
            'event_name' => 'temporary.event',
            'threshold' => 2,
            'window_minutes' => 5,
        ]);
        $project->apiKeys()->create([
            'name' => 'Default',
            'key_prefix' => 'pulse_live_test',
            'key_hash' => hash('sha256', 'one-time-test-secret'),
        ]);

        $this->actingAs($user)
            ->deleteJson('/api/projects/'.$project->id)
            ->assertOk();

        $this->assertDatabaseMissing('projects', ['id' => $project->id]);
        $this->assertDatabaseMissing('alert_rules', ['project_id' => $project->id]);
        $this->assertDatabaseMissing('project_api_keys', ['project_id' => $project->id]);
    }
}
