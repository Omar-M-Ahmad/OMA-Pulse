<?php

namespace Tests\Feature;

use App\Models\AlertIncident;
use App\Models\Project;
use App\Models\TelemetryEvent;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request as ClientRequest;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class TelemetryPipelineTest extends TestCase
{
    use RefreshDatabase;

    private function workspace(string $email): array
    {
        $user = User::create([
            'name' => 'Telemetry Owner',
            'email' => $email,
            'password' => 'a-secure-password',
        ]);
        $organization = $user->organization()->create([
            'name' => 'Telemetry Workspace',
            'slug' => str_replace('@', '-', $email),
        ]);
        $project = $organization->projects()->create([
            'name' => 'Production API',
            'environment' => 'production',
        ]);

        return [$user, $organization, $project];
    }

    public function test_ingestion_endpoint_forwards_project_credentials_and_event_to_rust_engine(): void
    {
        config(['pulse.engine_url' => 'http://127.0.0.1:8081']);
        Http::fake([
            '127.0.0.1:8081/v1/events' => Http::response([
                'accepted' => true,
                'duplicate' => false,
                'event_id' => '9f2c6d4c-12a5-4db5-9c76-04c6425e6e1a',
                'triggered_alerts' => 0,
            ], 202),
        ]);

        $response = $this->postJson('/api/ingest/v1/events', [
            'event_name' => 'checkout.completed',
            'source' => 'store-api',
            'occurred_at' => now()->toIso8601String(),
            'attributes' => ['order_id' => 'ord_123'],
        ], ['Authorization' => 'Bearer pulse_live_test_key']);

        $response->assertStatus(202)->assertJsonPath('accepted', true);
        Http::assertSent(fn (ClientRequest $request): bool =>
            $request->hasHeader('Authorization', 'Bearer pulse_live_test_key')
            && $request['event_name'] === 'checkout.completed'
        );
    }

    public function test_ingestion_endpoint_returns_service_unavailable_when_engine_is_down(): void
    {
        config(['pulse.engine_url' => 'http://127.0.0.1:8081']);
        Http::fake([
            '127.0.0.1:8081/v1/events' => Http::response(['error' => 'database_unavailable'], 503),
        ]);

        $this->postJson('/api/ingest/v1/events', [
            'event_name' => 'checkout.completed',
            'source' => 'store-api',
            'occurred_at' => now()->toIso8601String(),
        ], ['Authorization' => 'Bearer pulse_live_test_key'])
            ->assertStatus(503)
            ->assertJsonPath('error', 'database_unavailable');
    }

    public function test_events_and_overview_are_scoped_to_the_authenticated_organization(): void
    {
        [$first, $organization, $project] = $this->workspace('first-telemetry@example.com');
        $demoProject = $organization->projects()->create([
            'name' => 'Demo only',
            'environment' => 'staging',
            'is_demo' => true,
        ]);
        TelemetryEvent::create([
            'id' => '9f2c6d4c-12a5-4db5-9c76-04c6425e6e1a',
            'organization_id' => $organization->id,
            'project_id' => $project->id,
            'event_name' => 'payment.failed',
            'source' => 'payments',
            'severity' => 'critical',
            'occurred_at' => now(),
            'received_at' => now(),
            'attributes' => ['message' => 'Payment gateway timeout'],
        ]);

        [$second] = $this->workspace('second-telemetry@example.com');

        $response = $this->actingAs($first)->getJson('/api/events')->assertOk();
        $response->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.project_name', 'Production API');

        $this->actingAs($first)->getJson('/api/overview')->assertOk()
            ->assertJsonPath('data.metrics.total', 1)
            ->assertJsonPath('data.metrics.projects', 1)
            ->assertJsonPath('data.metrics.critical', 1);

        $this->actingAs($second)->getJson('/api/events')->assertOk()
            ->assertJsonPath('meta.total', 0);

        $this->assertDatabaseHas('projects', ['id' => $demoProject->id, 'is_demo' => true]);
    }

    public function test_incidents_are_listed_and_can_only_be_acknowledged_by_their_organization(): void
    {
        [$owner, $organization, $project] = $this->workspace('incident-owner@example.com');
        $rule = $project->alertRules()->create([
            'name' => 'Payment failures',
            'event_name' => 'payment.failed',
            'threshold' => 3,
            'window_minutes' => 5,
        ]);
        $incident = AlertIncident::create([
            'organization_id' => $organization->id,
            'project_id' => $project->id,
            'alert_rule_id' => $rule->id,
            'event_name' => 'payment.failed',
            'threshold' => 3,
            'observed_count' => 3,
            'window_started_at' => now()->startOfMinute(),
            'triggered_at' => now(),
        ]);

        [$other] = $this->workspace('incident-other@example.com');

        $this->actingAs($other)
            ->postJson('/api/alerts/incidents/'.$incident->id.'/acknowledge')
            ->assertNotFound();

        $this->actingAs($owner)
            ->getJson('/api/alerts/incidents')
            ->assertOk()
            ->assertJsonPath('data.0.rule_name', 'Payment failures');

        $this->actingAs($owner)
            ->postJson('/api/alerts/incidents/'.$incident->id.'/acknowledge')
            ->assertOk()
            ->assertJsonPath('data.id', $incident->id);

        $this->assertDatabaseMissing('alert_incidents', [
            'id' => $incident->id,
            'acknowledged_at' => null,
        ]);
    }
}
