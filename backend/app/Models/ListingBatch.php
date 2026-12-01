<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ListingBatch extends Model
{
    /**
     * Data awal ketika Penjual mencatat batch baru.
     * Status dan jumlah reservasi dikelola backend.
     */
    protected $fillable = [
        'collected_on',
        'quantity_total_kg',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'collected_on' => 'date',
            'quantity_total_kg' => 'decimal:2',
            'quantity_reserved_kg' => 'decimal:2',
            'quantity_distributed_kg' => 'decimal:2',
        ];
    }

    /**
     * Setiap batch milik satu listing.
     */
    public function listing(): BelongsTo
    {
        return $this->belongsTo(Listing::class);
    }

    public function orders(): HasMany
    {
        return $this->hasMany(
            Order::class,
            'listing_batch_id'
        );
    }
}
