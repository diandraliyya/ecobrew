<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('conversations', function (Blueprint $table) {
            $table->id();

            // Listing yang sedang dibicarakan
            $table->foreignId('listing_id')
                ->constrained('listings')
                ->restrictOnDelete();

            // Akun Pembeli
            $table->foreignId('buyer_id')
                ->constrained('users')
                ->restrictOnDelete();

            // Akun Penjual
            $table->foreignId('seller_id')
                ->constrained('users')
                ->restrictOnDelete();

            // Status percakapan
            $table->string('status', 12)
                ->default('active');

            // Waktu pesan terakhir
            $table->timestampTz('last_message_at')
                ->nullable();

            // Timestamp Laravel
            $table->timestampsTz();

            // Satu Pembeli hanya memiliki satu
            // percakapan per listing
            $table->unique(
                ['listing_id', 'buyer_id']
            );

            // Index untuk daftar chat
            $table->index([
                'buyer_id',
                'last_message_at'
            ]);

            $table->index([
                'seller_id',
                'last_message_at'
            ]);
        });

        // Validasi status percakapan
        DB::statement("
            ALTER TABLE conversations
            ADD CONSTRAINT conversations_status_check
            CHECK (
                status IN ('active', 'closed')
            )
        ");

        // Pembeli dan Penjual harus berbeda
        DB::statement("
            ALTER TABLE conversations
            ADD CONSTRAINT conversations_participants_check
            CHECK (buyer_id <> seller_id)
        ");
    }

    public function down(): void
    {
        Schema::dropIfExists('conversations');
    }
};
