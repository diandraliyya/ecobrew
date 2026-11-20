<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use RuntimeException;

class AdminUserSeeder extends Seeder
{
    public function run(): void
    {
        $email = strtolower(trim(
            (string) env('ECOBREW_ADMIN_EMAIL')
        ));

        $password = (string) env('ECOBREW_ADMIN_PASSWORD');

        if (
            !filter_var($email, FILTER_VALIDATE_EMAIL) ||
            strlen($password) < 12
        ) {
            throw new RuntimeException(
                'Atur ECOBREW_ADMIN_EMAIL dan ' .
                'ECOBREW_ADMIN_PASSWORD (minimal 12 karakter) di .env.'
            );
        }

        $admin = User::firstOrNew([
            'email' => $email,
        ]);

        if ($admin->exists && $admin->role !== 'admin') {
            throw new RuntimeException(
                'Email sudah digunakan akun non-Admin.'
            );
        }

        $admin->name = 'Admin EcoBrew';
        $admin->email = $email;
        $admin->role = 'admin';
        $admin->account_status = 'active';

        if (!$admin->exists) {
            // User model otomatis melakukan hashing password
            $admin->password = $password;
        }

        $admin->save();

        $this->command?->info(
            'Akun Admin EcoBrew siap. ID: ' . $admin->id
        );
    }
}
