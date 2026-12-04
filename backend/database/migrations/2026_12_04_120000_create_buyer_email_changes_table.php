
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('buyer_email_changes', function (Blueprint $table) {

            $table->id();

            // Pemilik akun Buyer
            $table->foreignId('user_id')
                ->unique()
                ->constrained('users')
                ->cascadeOnDelete();

            // Email baru yang belum diverifikasi
            $table->string('new_email', 255);

            // Kode OTP disimpan dalam bentuk hash
            $table->string('otp_hash', 255);

            // Batas percobaan verifikasi
            $table->unsignedTinyInteger('attempts')
                ->default(0);

            // Waktu kedaluwarsa kode OTP
            $table->timestampTz('expires_at');

            // Waktu terakhir pengiriman OTP
            $table->timestampTz('last_sent_at');

            $table->timestampsTz();

        });
    }

    public function down(): void
    {
        Schema::dropIfExists('buyer_email_changes');
    }
};