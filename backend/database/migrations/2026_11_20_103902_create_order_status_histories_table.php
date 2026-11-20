<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('order_status_histories', function (Blueprint $table) {
            $table->id();

            // Relasi ke pesanan
            $table->foreignId('order_id')
                ->constrained('orders')
                ->restrictOnDelete();

            // Status sebelum dan sesudah perubahan
            $table->string('from_status', 12)
                ->nullable();

            $table->string('to_status', 12);

            // Pengguna yang mengubah status
            $table->foreignId('actor_user_id')
                ->constrained('users')
                ->restrictOnDelete();

            // Alasan atau catatan perubahan
            $table->text('reason')->nullable();

            // Waktu perubahan
            $table->timestampTz('created_at')
                ->useCurrent();

            // Index untuk pencarian riwayat
            $table->index(['order_id', 'created_at']);
        });

        // Validasi status pesanan
        DB::statement("
            ALTER TABLE order_status_histories
            ADD CONSTRAINT order_histories_status_check
            CHECK (
                (from_status IS NULL OR
                    from_status IN (
                        'pending',
                        'accepted',
                        'scheduled',
                        'rejected',
                        'completed',
                        'cancelled'
                    )
                )
                AND
                to_status IN (
                    'pending',
                    'accepted',
                    'scheduled',
                    'rejected',
                    'completed',
                    'cancelled'
                )
            )
        ");
    }

    public function down(): void
    {
        Schema::dropIfExists('order_status_histories');
    }
};
