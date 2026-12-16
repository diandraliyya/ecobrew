<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Jalankan seeder utama EcoBrew.
        $this->call([
            UsageProfileSeeder::class,
            AdminUserSeeder::class,
        ]);

        // Buat akun pengujian hanya pada database SQLite lokal.
        // Hindari membuat akun dengan password default
        // pada database Supabase atau production.
        if (
            app()->environment(['local', 'testing']) &&
            config('database.default') === 'sqlite'
        ) {
            User::firstOrCreate(
                ['email' => 'test@example.com'],
                [
                    'name' => 'Test User',
                    'password' => 'password',
                    'role' => 'buyer',
                    'account_status' => 'active',
                ]
            );
        }
    }
}
