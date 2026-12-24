<?php

namespace Database\Seeders;

use App\Models\Organization;
use App\Models\User;
use App\Services\DemoWorkspaceProvisioner;
use Illuminate\Database\Seeder;

class DemoAccountSeeder extends Seeder
{
    public function run(DemoWorkspaceProvisioner $provisioner): void
    {
        $credentials = config('pulse.demo_account');

        $user = User::updateOrCreate(
            ['email' => $credentials['email']],
            ['name' => 'زائر نبض', 'password' => $credentials['password']],
        );

        $organization = Organization::updateOrCreate(
            ['owner_id' => $user->id],
            ['name' => 'مساحة عرض نبض', 'slug' => 'oma-pulse-demo'],
        );

        $provisioner->provision($organization);
    }
}
