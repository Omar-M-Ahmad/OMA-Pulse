<?php

namespace App\\Models;

use Illuminate\\Database\\Eloquent\\Model;
use Illuminate\\Database\\Eloquent\\Relations\\BelongsTo;

class TelemetryEvent extends Model
{
    public $incrementing = false;

    protected $table = 'events';

    protected $keyType = 'string';

    protected $fillable = [
        'id', 'organization_id', 'project_id', 'event_name', 'source',
        'severity', 'occurred_at', 'received_at', 'attributes', 'idempotency_key',
    ];

    protected function casts(): array
    {
        return [
            'occurred_at' => 'immutable_datetime',
            'received_at' => 'immutable_datetime',
            'attributes' => 'array',
        ];
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }
}
