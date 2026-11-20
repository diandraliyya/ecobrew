<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('users', function (Blueprint $table) {
            $table->id();

            // Informasi akun
            $table->string('name', 120);
            $table->string('email')->unique();
            $table->string('password');

            // Role dan status akun EcoBrew
            $table->string('role', 12);
            $table->string('account_status', 20);

            // Kontak dan lokasi
            $table->string('phone', 30)->nullable();
            $table->text('address')->nullable();
            $table->decimal('latitude', 10, 7)->nullable();
            $table->decimal('longitude', 10, 7)->nullable();

            // Verifikasi akun
            $table->timestampTz('email_verified_at')->nullable();
            $table->timestampTz('approved_at')->nullable();

            $table->foreignId('approved_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->text('rejection_reason')->nullable();

            // Fitur bawaan Laravel
            $table->rememberToken();
            $table->timestampsTz();

            // Index pencarian
            $table->index(['role', 'account_status']);
        });

        // Batasi role pengguna EcoBrew
        DB::statement("
            ALTER TABLE users
            ADD CONSTRAINT users_role_check
            CHECK (
                role IN ('buyer', 'seller', 'admin')
            )
        ");

        // Batasi status akun EcoBrew
        DB::statement("
            ALTER TABLE users
            ADD CONSTRAINT users_account_status_check
            CHECK (
                account_status IN (
                    'pending_approval',
                    'active',
                    'rejected',
                    'disabled'
                )
            )
        ");

        Schema::create('password_reset_tokens', function (Blueprint $table) {
            $table->string('email')->primary();
            $table->string('token');
            $table->timestamp('created_at')->nullable();
        });

        Schema::create('sessions', function (Blueprint $table) {
            $table->string('id')->primary();
            $table->foreignId('user_id')->nullable()->index();
            $table->string('ip_address', 45)->nullable();
            $table->text('user_agent')->nullable();
            $table->longText('payload');
            $table->integer('last_activity')->index();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('users');
        Schema::dropIfExists('password_reset_tokens');
        Schema::dropIfExists('sessions');
    }
};
