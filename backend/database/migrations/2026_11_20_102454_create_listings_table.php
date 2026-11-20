<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('listings', function (Blueprint $table) {
            $table->id();

            // Relasi ke Penjual
            $table->foreignId('seller_id')
                ->constrained('users')
                ->restrictOnDelete();

            // Informasi dasar listing
            $table->string('title', 160);
            $table->text('description')->nullable();

            // Karakteristik ampas kopi
            $table->string('purity', 10);
            $table->string('moisture_condition', 10);
            $table->jsonb('mixture_materials');
            $table->decimal('moisture_percent', 5, 2)
                ->nullable();

            // Informasi jumlah dan siklus
            $table->string('accumulation_cycle', 12);
            $table->decimal('nominal_quantity_kg', 10, 2);

            // Harga dalam Rupiah per kg
            $table->bigInteger('price_per_kg')
                ->default(0);

            // Lokasi pengambilan
            $table->text('pickup_address');
            $table->decimal('pickup_latitude', 10, 7);
            $table->decimal('pickup_longitude', 10, 7);

            // Jadwal pengambilan
            $table->jsonb('pickup_days')->nullable();
            $table->time('pickup_time_from');
            $table->time('pickup_time_to');
            $table->text('pickup_note')->nullable();

            // Status publikasi listing
            $table->string('status', 12)
                ->default('inactive');
            $table->timestampTz('published_at')
                ->nullable();

            // Timestamp
            $table->timestampsTz();

            // Index untuk pencarian
            $table->index(['seller_id', 'status']);
        });

        // Constraint untuk menjaga integritas data
        DB::statement("
            ALTER TABLE listings
            ADD CONSTRAINT listings_quantity_check
            CHECK (nominal_quantity_kg > 0)
        ");

        DB::statement("
            ALTER TABLE listings
            ADD CONSTRAINT listings_price_check
            CHECK (price_per_kg >= 0)
        ");

        DB::statement("
            ALTER TABLE listings
            ADD CONSTRAINT listings_values_check
            CHECK (
                purity IN ('pure', 'mixed')
                AND moisture_condition IN ('wet', 'dry')
                AND accumulation_cycle IN ('daily', 'per_batch')
                AND status IN ('active', 'inactive', 'archived')
            )
        ");

        DB::statement("
            ALTER TABLE listings
            ADD CONSTRAINT listings_coordinates_check
            CHECK (
                pickup_latitude BETWEEN -90 AND 90
                AND pickup_longitude BETWEEN -180 AND 180
            )
        ");
    }

    public function down(): void
    {
        Schema::dropIfExists('listings');
    }
};
