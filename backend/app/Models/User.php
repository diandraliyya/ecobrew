<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    /**
     * Kolom yang boleh diisi melalui mass assignment.
     */
    protected $fillable = [
        'name',
        'email',
        'password',
        'phone',
        'address',
        'latitude',
        'longitude',
    ];

    /**
     * Kolom yang disembunyikan dari response JSON.
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Konversi tipe data otomatis.
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'approved_at' => 'datetime',
            'password' => 'hashed',
            'latitude' => 'decimal:7',
            'longitude' => 'decimal:7',
        ];
    }

    /**
     * Relasi satu Penjual dengan satu profil usaha.
     */
    public function sellerProfile(): HasOne
    {
        return $this->hasOne(SellerProfile::class);
    }

    /** Dokumen verifikasi usaha yang pernah diajukan penjual. */
    public function verificationDocuments(): HasMany
    {
        return $this->hasMany(SellerVerificationDocument::class)
            ->orderByDesc('submitted_at');
    }

    /**
     * Relasi Penjual dengan seluruh listing miliknya.
     */
    public function listings()
    {
        return $this->hasMany(Listing::class, 'seller_id');
    }

    /**
     * Relasi Pembeli dengan seluruh pesanannya.
     */
    public function orders()
    {
        return $this->hasMany(Order::class, 'buyer_id');
    }

    /**
     * Percakapan sebagai Pembeli.
     */
    public function buyerConversations(): HasMany
    {
        return $this->hasMany(
            Conversation::class,
            'buyer_id'
        );
    }

    /**
     * Percakapan sebagai Penjual.
     */
    public function sellerConversations(): HasMany
    {
        return $this->hasMany(
            Conversation::class,
            'seller_id'
        );
    }

    /**
     * Seluruh pesan yang dikirim pengguna.
     */
    public function sentMessages(): HasMany
    {
        return $this->hasMany(
            Message::class,
            'sender_id'
        );
    }

}
