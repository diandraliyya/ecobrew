<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('seller_profiles', function (Blueprint $table) {
            $table->id();

            // Relasi ke akun Penjual
            $table->foreignId('user_id')
                ->unique()
                ->constrained('users')
                ->cascadeOnDelete();

            // Informasi usaha
            $table->string('business_name', 160);
            $table->text('description')->nullable();
            $table->text('business_address');

            // Koordinat lokasi usaha
            $table->decimal('business_latitude', 10, 7)
                ->nullable();
            $table->decimal('business_longitude', 10, 7)
                ->nullable();

            // Jadwal operasional
            $table->jsonb('operating_days')->nullable();
            $table->time('opens_at')->nullable();
            $table->time('closes_at')->nullable();

            // Informasi pengumpulan ampas
            $table->time('collection_start_time')->nullable();
            $table->time('collection_end_time')->nullable();
            $table->decimal('average_daily_kg', 10, 2)
                ->nullable();

            // Informasi serah terima
            $table->text('handoff_point')->nullable();
            $table->string('container_type', 120)->nullable();

            // Foto usaha
            $table->string('cover_image_path', 500)->nullable();

            // Timestamp
            $table->timestampsTz();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('seller_profiles');
    }
};
