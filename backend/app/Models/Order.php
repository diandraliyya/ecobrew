<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Order extends Model
{
    public const STATUS_PENDING = 'pending';
    public const STATUS_ACCEPTED = 'accepted';
    public const STATUS_SCHEDULED = 'scheduled';
    public const STATUS_REJECTED = 'rejected';
    public const STATUS_COMPLETED = 'completed';
    public const STATUS_CANCELLED = 'cancelled';

    protected $fillable = [
        'request_code',
        'listing_id',
        'listing_batch_id',
        'buyer_id',
        'usage_profile_id',
        'requested_quantity_kg',
        'status',
        'requested_pickup_date',
        'requested_time_from',
        'requested_time_to',
        'buyer_note',
        'seller_note',
        'rejection_reason',
        'confirmed_start_at',
        'confirmed_end_at',
        'confirmed_handoff_point',
        'seller_instructions',
        'accepted_at',
        'scheduled_at',
        'rejected_at',
        'cancelled_at',
        'completed_at',
    ];

    protected function casts(): array
    {
        return [
            'requested_quantity_kg' => 'decimal:2',
            'requested_pickup_date' => 'date',
            'confirmed_start_at' => 'datetime',
            'confirmed_end_at' => 'datetime',
            'accepted_at' => 'datetime',
            'scheduled_at' => 'datetime',
            'rejected_at' => 'datetime',
            'cancelled_at' => 'datetime',
            'completed_at' => 'datetime',
        ];
    }

    public function listing(): BelongsTo
    {
        return $this->belongsTo(Listing::class);
    }

    public function batch(): BelongsTo
    {
        return $this->belongsTo(
            ListingBatch::class,
            'listing_batch_id'
        );
    }

    public function buyer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'buyer_id');
    }

    public function usageProfile(): BelongsTo
    {
        return $this->belongsTo(
            UsageProfile::class,
            'usage_profile_id'
        );
    }

    public function transaction(): HasOne
    {
        return $this->hasOne(Transaction::class);
    }

    public function statusHistories(): HasMany
    {
        return $this->hasMany(OrderStatusHistory::class)
            ->orderBy('created_at');
    }
}
