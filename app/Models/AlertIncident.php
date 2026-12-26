<?php

namespace App\\Models;

use Illuminate\\Database\\Eloquent\\Model;
use Illuminate\\Database\\Eloquent\\Relations\\BelongsTo;

class AlertIncident extends Model
{
    protected $fillable = [
        'organization_id', 'project_id', 'alert_rule_id', 'event_name',
        'threshold', 'observed_count', 'window_started_at', 'triggered_at',
        'acknowledged_at',
    ];

    protected function casts(): array
    {
        return [
            'window_started_at' => 'immutable_datetime',
            'triggered_at' => 'immutable_datetime',
            'acknowledged_at' => 'immutable_datetime',
        ];
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    public function rule(): BelongsTo
    {
        return $this->belongsTo(AlertRule::class, 'alert_rule_id');
    }
}
