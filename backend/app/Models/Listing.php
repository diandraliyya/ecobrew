<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Listing extends Model
{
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
        'contribution_scheme',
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

    public function seller(): BelongsTo
    {
        return $this->belongsTo(User::class, 'seller_id');
    }

    public function images(): HasMany
    {
        return $this->hasMany(ListingImage::class);
    }

    public function batches(): HasMany
    {
        return $this->hasMany(ListingBatch::class);
    }

    /**
     * Seluruh percakapan pada listing ini.
     */
    public function conversations(): HasMany
    {
        return $this->hasMany(
            Conversation::class,
            'listing_id'
        );
    }

}
