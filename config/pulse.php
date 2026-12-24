<?php

return [
    'control_plane_enabled' => (bool) env('PULSE_CONTROL_PLANE_ENABLED', false),
    'demo_account' => [
        'email' => env('PULSE_DEMO_EMAIL', 'demo@omapulse.app'),
        'password' => env('PULSE_DEMO_PASSWORD', 'PulseDemo2026!'),
    ],
];
