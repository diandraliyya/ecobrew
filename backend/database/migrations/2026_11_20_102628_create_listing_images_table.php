<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('listing_images', function (Blueprint $table) {
            $table->id();

            // Relasi ke listing ampas kopi
            $table->foreignId('listing_id')
                ->constrained('listings')
                ->cascadeOnDelete();

            // Lokasi file di Supabase Storage
            $table->string('storage_path', 500);

            // Deskripsi gambar untuk aksesibilitas
            $table->string('alt_text', 200)
                ->nullable();

            // Penanda foto utama listing
            $table->boolean('is_primary')
                ->default(false);

            // Urutan tampilan foto
            $table->smallInteger('sort_order')
                ->default(0);

            // Timestamp
            $table->timestampsTz();

            // Mempercepat pengambilan foto listing
            $table->index(['listing_id', 'sort_order']);
        });

        // Maksimal satu foto utama per listing
        DB::statement("
            CREATE UNIQUE INDEX listing_images_one_primary
            ON listing_images (listing_id)
            WHERE is_primary = TRUE
        ");

        // Urutan foto tidak boleh negatif
        DB::statement("
            ALTER TABLE listing_images
            ADD CONSTRAINT listing_images_sort_order_check
            CHECK (sort_order >= 0)
        ");
    }

    public function down(): void
    {
        Schema::dropIfExists('listing_images');
    }
};
