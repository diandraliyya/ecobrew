<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('messages', function (Blueprint $table) {
            $table->id();

            // Relasi ke ruang percakapan
            $table->foreignId('conversation_id')
                ->constrained('conversations')
                ->cascadeOnDelete();

            // Pengguna yang mengirim pesan
            $table->foreignId('sender_id')
                ->constrained('users')
                ->restrictOnDelete();

            // Isi pesan teks
            $table->text('body');

            // Waktu pesan dibaca penerima
            $table->timestampTz('read_at')
                ->nullable();

            // Timestamp Laravel
            $table->timestampsTz();

            // Mempercepat pengambilan riwayat chat
            $table->index([
                'conversation_id',
                'created_at'
            ]);
        });

        // Pesan tidak boleh kosong
        DB::statement("
            ALTER TABLE messages
            ADD CONSTRAINT messages_body_check
            CHECK (
                char_length(trim(body)) > 0
                AND char_length(body) <= 5000
            )
        ");
    }

    public function down(): void
    {
        Schema::dropIfExists('messages');
    }
};
