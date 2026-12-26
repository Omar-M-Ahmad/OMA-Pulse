<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
class Project extends Model {
    protected $fillable = ['organization_id', 'name', 'environment', 'is_demo'];
    protected function casts(): array { return ['is_demo' => 'boolean']; }
    public function organization(): BelongsTo { return $this->belongsTo(Organization::class); }
    public function apiKeys(): HasMany { return $this->hasMany(ProjectApiKey::class); }
    public function alertRules(): HasMany { return $this->hasMany(AlertRule::class); }
    public function events(): HasMany { return $this->hasMany(TelemetryEvent::class); }
    public function incidents(): HasMany { return $this->hasMany(AlertIncident::class); }
}
