<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('listings', function (Blueprint $table) {
            $table->string('contribution_scheme', 10)
                ->default('free');
        });

        // Sesuaikan data listing lama berdasarkan harga.
        DB::table('listings')
            ->where('price_per_kg', '>', 0)
            ->update([
                'contribution_scheme' => 'paid',
            ]);

        DB::statement("
            ALTER TABLE listings
            ADD CONSTRAINT listings_contribution_scheme_check
            CHECK (
                contribution_scheme IN ('free', 'paid')
            )
        ");
    }

    public function down(): void
    {
        DB::statement("
            ALTER TABLE listings
            DROP CONSTRAINT IF EXISTS
            listings_contribution_scheme_check
        ");

        Schema::table('listings', function (Blueprint $table) {
            $table->dropColumn('contribution_scheme');
        });
    }
};