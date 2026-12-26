<?php

return [
    'control_plane_enabled' => (bool) env('PULSE_CONTROL_PLANE_ENABLED', false),
    'engine_url' => env('PULSE_ENGINE_URL', 'http://127.0.0.1:8081'),
    'demo_account' => [
        'email' => env('PULSE_DEMO_EMAIL', 'demo@omapulse.app'),
        'password' => env('PULSE_DEMO_PASSWORD', 'PulseDemo2026!'),
    ],
];
