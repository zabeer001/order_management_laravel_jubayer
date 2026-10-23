<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class UserSeeder extends Seeder
{
    /**
     * Seed the application's users table.
     */
    public function run(): void
    {
        User::updateOrCreate(
            ['email' => 'test@example.com'],
            [
                'name' => 'Test User',
                'role' => 'user',
                'password' => Hash::make('password'),
            ]
        );

        User::updateOrCreate(
            ['email' => 'binzabirtareq@gmail.com'],
            [
                'name' => 'Admin User',
                'role' => 'admin',
                'password' => Hash::make('jabirasgoeaskdkjfvndsvasd353@'),
            ]
        );

        foreach ([
            ['name' => 'Operations Manager', 'email' => 'operations@example.com', 'role' => 'editor'],
            ['name' => 'Accounts Officer', 'email' => 'accounts@example.com', 'role' => 'editor'],
            ['name' => 'Sales Coordinator', 'email' => 'sales@example.com', 'role' => 'user'],
            ['name' => 'Commercial Officer', 'email' => 'commercial@example.com', 'role' => 'user'],
            ['name' => 'Store Officer', 'email' => 'store@example.com', 'role' => 'user'],
            ['name' => 'Super Administrator', 'email' => 'superadmin@example.com', 'role' => 'superadmin'],
        ] as $user) {
            User::updateOrCreate(
                ['email' => $user['email']],
                [
                    'name' => $user['name'],
                    'role' => $user['role'],
                    'status' => 'active',
                    'email_verified_at' => now(),
                    'password' => Hash::make('password'),
                ]
            );
        }
    }
}
