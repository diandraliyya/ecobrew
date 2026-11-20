<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Listing extends Model
{
    /**
     * Data yang boleh diisi melalui mass assignment.
     * seller_id dan status diatur langsung oleh backend.
     */
    protected $fillable = [
        'title',
        'description',
        'purity',
        'moisture_condition',
        'mixture_materials',
        'moisture_percent',
        'accumulation_cycle',
        'nominal_quantity_kg',
        'price_per_kg',
        'pickup_address',
        'pickup_latitude',
        'pickup_longitude',
        'pickup_days',
        'pickup_time_from',
        'pickup_time_to',
        'pickup_note',
    ];

    protected function casts(): array
    {
        return [
            'mixture_materials' => 'array',
            'pickup_days' => 'array',
            'moisture_percent' => 'decimal:2',
            'nominal_quantity_kg' => 'decimal:2',
            'price_per_kg' => 'integer',
            'pickup_latitude' => 'decimal:7',
            'pickup_longitude' => 'decimal:7',
            'published_at' => 'datetime',
        ];
    }

    /**
     * Satu listing dimiliki satu Penjual.
     */
    public function seller(): BelongsTo
    {
        return $this->belongsTo(User::class, 'seller_id');
    }

    /**
     * Satu listing dapat memiliki banyak batch stok.
     */
    public function batches(): HasMany
    {
        return $this->hasMany(ListingBatch::class);
    }
}
