<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('usage_profiles', function (Blueprint $table) {
            $table->id();

            // Identitas tujuan penggunaan
            $table->string('slug', 40)->unique();
            $table->string('name', 100);

            // Karakteristik ampas ideal
            $table->string('ideal_purity', 20);
            $table->string('ideal_moisture', 10);

            // Batas umur ampas (hari)
            $table->smallInteger('max_age_days');

            // Toleransi material campuran
            $table->boolean('allow_organic_mix')
                ->default(false);

            // Material yang tidak diperbolehkan
            $table->jsonb('forbidden_materials');

            // Informasi pengolahan
            $table->text('processing_tips')->nullable();

            // Status aturan rekomendasi
            $table->boolean('is_active')->default(true);

            // Timestamp
            $table->timestampsTz();
        });

        // Validasi nilai pemilahan ideal
        DB::statement("
            ALTER TABLE usage_profiles
            ADD CONSTRAINT usage_profiles_purity_check
            CHECK (
                ideal_purity IN (
                    'pure',
                    'mixed_organic',
                    'any'
                )
            )
        ");

        // Validasi kondisi ideal
        DB::statement("
            ALTER TABLE usage_profiles
            ADD CONSTRAINT usage_profiles_moisture_check
            CHECK (
                ideal_moisture IN (
                    'wet',
                    'dry',
                    'any'
                )
            )
        ");

        // Batas umur harus positif
        DB::statement("
            ALTER TABLE usage_profiles
            ADD CONSTRAINT usage_profiles_age_check
            CHECK (max_age_days > 0)
        ");

        // Material terlarang harus berupa JSON array
        DB::statement("
            ALTER TABLE usage_profiles
            ADD CONSTRAINT usage_profiles_materials_check
            CHECK (
                jsonb_typeof(forbidden_materials) = 'array'
            )
        ");
    }

    public function down(): void
    {
        Schema::dropIfExists('usage_profiles');
    }
};
