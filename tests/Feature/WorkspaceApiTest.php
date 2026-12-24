<?php
namespace Tests\Feature;
use App\Models\Project;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;
class WorkspaceApiTest extends TestCase {
    use RefreshDatabase;
    public function test_registration_creates_a_user_and_an_organization(): void {
        $this->postJson('/api/register', [
            'name' => 'Omar Ahmad', 'email' => 'OMAR@example.com',
            'password' => 'a-secure-password', 'password_confirmation' => 'a-secure-password',
            'organization' => 'OMA Labs',
        ])->assertCreated()->assertJsonPath('user.email', 'omar@example.com');
        $this->assertDatabaseHas('organizations', ['name' => 'OMA Labs']);
    }
    public function test_project_creation_returns_a_one_time_secret_and_stores_only_its_hash(): void {
        $user = User::create(['name' => 'Owner', 'email' => 'owner@example.com', 'password' => 'a-secure-password']);
        $organization = $user->organization()->create(['name' => 'Owner Org', 'slug' => 'owner-org']);
        $this->actingAs($user);
        $response = $this->postJson('/api/projects', ['name' => 'Web API', 'environment' => 'production']);
        $response->assertCreated();
        $secret = $response->json('secret');
        $this->assertIsString($secret);
        $project = Project::firstOrFail();
        $this->assertDatabaseHas('project_api_keys', ['project_id' => $project->id, 'key_hash' => hash('sha256', $secret)]);
        $this->assertDatabaseMissing('project_api_keys', ['key_hash' => $secret]);
        $this->assertSame($organization->id, $project->organization_id);
    }

    public function test_project_api_key_rotation_revokes_the_previous_key_and_returns_a_new_one_time_secret(): void {
        $user = User::create(['name' => 'Key Owner', 'email' => 'keys@example.com', 'password' => 'a-secure-password']);
        $organization = $user->organization()->create(['name' => 'Key Workspace', 'slug' => 'key-workspace']);
        $project = $organization->projects()->create(['name' => 'Key Project', 'environment' => 'production']);
        $this->actingAs($user);

        $created = $this->postJson('/api/projects', ['name' => 'Another Project', 'environment' => 'staging'])->assertCreated();
        $projectId = $created->json('data.id');
        $oldSecret = $created->json('secret');

        $rotated = $this->postJson('/api/projects/'.$projectId.'/keys/rotate')->assertCreated();
        $newSecret = $rotated->json('secret');

        $this->assertNotSame($oldSecret, $newSecret);
        $this->assertDatabaseHas('project_api_keys', [
            'project_id' => $projectId,
            'key_hash' => hash('sha256', $oldSecret),
        ]);
        $this->assertDatabaseHas('project_api_keys', [
            'project_id' => $projectId,
            'key_hash' => hash('sha256', $newSecret),
            'revoked_at' => null,
        ]);
        $this->assertDatabaseMissing('project_api_keys', [
            'project_id' => $projectId,
            'key_hash' => hash('sha256', $oldSecret),
            'revoked_at' => null,
        ]);
    }

    public function test_users_cannot_delete_another_organizations_project(): void {
        $owner = User::create(['name' => 'Owner', 'email' => 'owner@example.com', 'password' => 'a-secure-password']);
        $ownerOrg = $owner->organization()->create(['name' => 'Owner Org', 'slug' => 'owner-org']);
        $project = $ownerOrg->projects()->create(['name' => 'Private project', 'environment' => 'production']);
        $other = User::create(['name' => 'Other', 'email' => 'other@example.com', 'password' => 'a-secure-password']);
        $other->organization()->create(['name' => 'Other Org', 'slug' => 'other-org']);
        $this->actingAs($other)->deleteJson('/api/projects/'.$project->id)->assertNotFound();
        $this->assertDatabaseHas('projects', ['id' => $project->id]);
    }
    public function test_guests_cannot_access_workspace_endpoints(): void {
        $this->getJson('/api/projects')->assertUnauthorized();
    }
    public function test_control_plane_is_disabled_without_durable_storage_configuration(): void {
        config(['pulse.control_plane_enabled' => false]);
        $this->postJson('/api/register', [])->assertServiceUnavailable()
            ->assertJsonPath('error', 'control_plane_unavailable');
    }
}
