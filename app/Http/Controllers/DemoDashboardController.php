<?php

namespace App\Http\Controllers;

use Inertia\Inertia;
use Inertia\Response;

class DemoDashboardController
{
    public function __invoke(): Response
    {
        return Inertia::render('DemoDashboard');
    }
}
