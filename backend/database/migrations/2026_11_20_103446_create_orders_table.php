<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('orders', function (Blueprint $table) {
            $table->id();

            // Kode unik permintaan
            $table->string('request_code', 32)->unique();

            // Relasi ke listing ampas kopi
            $table->foreignId('listing_id')
                ->constrained('listings')
                ->restrictOnDelete();

            // Relasi ke batch stok aktual
            $table->foreignId('listing_batch_id')
                ->constrained('listing_batches')
                ->restrictOnDelete();

            // Relasi ke Pembeli
            $table->foreignId('buyer_id')
                ->constrained('users')
                ->restrictOnDelete();

            // Tujuan pemanfaatan ampas
            $table->foreignId('usage_profile_id')
                ->constrained('usage_profiles')
                ->restrictOnDelete();

            // Jumlah ampas yang diminta
            $table->decimal('requested_quantity_kg', 10, 2);

            // Status permintaan
            $table->string('status', 12)
                ->default('pending');

            // Usulan jadwal dari Pembeli
            $table->date('requested_pickup_date');

            $table->time('requested_time_from')
                ->nullable();

            $table->time('requested_time_to')
                ->nullable();

            // Catatan dan alasan penolakan
            $table->text('buyer_note')->nullable();
            $table->text('seller_note')->nullable();
            $table->text('rejection_reason')->nullable();

            // Jadwal final dari Penjual
            $table->timestampTz('confirmed_start_at')
                ->nullable();

            $table->timestampTz('confirmed_end_at')
                ->nullable();

            $table->text('confirmed_handoff_point')
                ->nullable();

            $table->text('seller_instructions')
                ->nullable();

            // Riwayat waktu perubahan status
            $table->timestampTz('accepted_at')->nullable();
            $table->timestampTz('scheduled_at')->nullable();
            $table->timestampTz('rejected_at')->nullable();
            $table->timestampTz('cancelled_at')->nullable();
            $table->timestampTz('completed_at')->nullable();

            // Timestamp Laravel
            $table->timestampsTz();

            // Index untuk pencarian pesanan
            $table->index([
                'buyer_id',
                'status',
                'created_at'
            ]);

            $table->index([
                'listing_id',
                'status'
            ]);
        });

        // Memastikan batch berasal dari listing
        // yang sama dengan pesanan
        Schema::table('orders', function (Blueprint $table) {
            $table->foreign(
                ['listing_batch_id', 'listing_id'],
                'orders_batch_listing_fk'
            )
            ->references(['id', 'listing_id'])
            ->on('listing_batches')
            ->restrictOnDelete();
        });

        // Jumlah permintaan harus lebih dari 0
        DB::statement("
            ALTER TABLE orders
            ADD CONSTRAINT orders_quantity_check
            CHECK (requested_quantity_kg > 0)
        ");

        // Membatasi status pesanan
        DB::statement("
            ALTER TABLE orders
            ADD CONSTRAINT orders_status_check
            CHECK (
                status IN (
                    'pending',
                    'accepted',
                    'scheduled',
                    'rejected',
                    'completed',
                    'cancelled'
                )
            )
        ");

        // Validasi rentang jadwal final
        DB::statement("
            ALTER TABLE orders
            ADD CONSTRAINT orders_schedule_check
            CHECK (
                (
                    confirmed_start_at IS NULL
                    AND confirmed_end_at IS NULL
                )
                OR
                (
                    confirmed_start_at IS NOT NULL
                    AND confirmed_end_at IS NOT NULL
                    AND confirmed_end_at > confirmed_start_at
                )
            )
        ");
    }

    public function down(): void
    {
        Schema::dropIfExists('orders');
    }
};
