<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
class ProjectApiKey extends Model {
    protected $fillable = ['project_id', 'name', 'key_prefix', 'key_hash', 'last_used_at', 'revoked_at'];
    protected $hidden = ['key_hash'];
    protected function casts(): array { return ['last_used_at' => 'datetime', 'revoked_at' => 'datetime']; }
    public function project(): BelongsTo { return $this->belongsTo(Project::class); }
}
