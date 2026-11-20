<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('transactions', function (Blueprint $table) {
            $table->id();

            // Relasi ke pesanan yang selesai
            $table->foreignId('order_id')
                ->unique()
                ->constrained('orders')
                ->restrictOnDelete();

            // Jumlah ampas yang berhasil disalurkan
            $table->decimal('delivered_quantity_kg', 10, 2);

            // Waktu penyaluran selesai
            $table->timestampTz('completed_at');

            // Penjual yang mengonfirmasi penyelesaian
            $table->foreignId('completed_by')
                ->constrained('users')
                ->restrictOnDelete();

            // Catatan akhir penyaluran
            $table->text('notes')->nullable();

            // Timestamp Laravel
            $table->timestampsTz();
        });

        // Jumlah penyaluran harus lebih dari nol
        DB::statement("
            ALTER TABLE transactions
            ADD CONSTRAINT transactions_quantity_check
            CHECK (delivered_quantity_kg > 0)
        ");
    }

    public function down(): void
    {
        Schema::dropIfExists('transactions');
    }
};
