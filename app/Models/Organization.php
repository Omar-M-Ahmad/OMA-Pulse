<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
class Organization extends Model {
    protected $fillable = ['owner_id', 'name', 'slug'];
    public function owner(): BelongsTo { return $this->belongsTo(User::class, 'owner_id'); }
    public function projects(): HasMany { return $this->hasMany(Project::class); }
    public function events(): HasMany { return $this->hasMany(TelemetryEvent::class); }
    public function incidents(): HasMany { return $this->hasMany(AlertIncident::class); }
}
