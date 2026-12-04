<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Menambahkan informasi profil tambahan Buyer.
     */
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('bio', 200)->nullable();

            $table->string('profile_photo_path', 255)
                ->nullable();
        });
    }

    /**
     * Menghapus kolom tambahan profil Buyer.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn([
                'bio',
                'profile_photo_path',
            ]);
        });
    }
};
