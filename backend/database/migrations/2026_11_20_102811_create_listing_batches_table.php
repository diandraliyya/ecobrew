<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('listing_batches', function (Blueprint $table) {
            $table->id();

            // Relasi ke listing
            $table->foreignId('listing_id')
                ->constrained('listings')
                ->restrictOnDelete();

            // Tanggal pengumpulan ampas
            $table->date('collected_on');

            // Jumlah stok dalam kilogram
            $table->decimal('quantity_total_kg', 10, 2);

            $table->decimal('quantity_reserved_kg', 10, 2)
                ->default(0);

            $table->decimal('quantity_distributed_kg', 10, 2)
                ->default(0);

            // Status batch
            $table->string('status', 12)
                ->default('available');

            // Catatan tambahan
            $table->text('notes')->nullable();

            // Timestamp
            $table->timestampsTz();

            // Index pencarian batch
            $table->index(['listing_id', 'status']);
            $table->index('collected_on');

            $table->unique(
                ['id', 'listing_id'],
                'listing_batches_id_listing_unique'
            );
        });

        // Menjaga jumlah stok tetap valid
        DB::statement("
            ALTER TABLE listing_batches
            ADD CONSTRAINT listing_batches_quantity_check
            CHECK (
                quantity_total_kg > 0
                AND quantity_reserved_kg >= 0
                AND quantity_distributed_kg >= 0
                AND (
                    quantity_reserved_kg
                    + quantity_distributed_kg
                ) <= quantity_total_kg
            )
        ");

        // Membatasi nilai status
        DB::statement("
            ALTER TABLE listing_batches
            ADD CONSTRAINT listing_batches_status_check
            CHECK (
                status IN (
                    'available',
                    'closed',
                    'expired'
                )
            )
        ");
    }

    public function down(): void
    {
        Schema::dropIfExists('listing_batches');
    }
};
