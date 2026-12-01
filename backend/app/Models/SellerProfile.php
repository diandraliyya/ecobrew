<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SellerProfile extends Model
{
    protected $fillable = [
        'user_id',
        'business_name',
        'description',
        'business_address',
        'business_latitude',
        'business_longitude',
        'operating_days',
        'opens_at',
        'closes_at',
        'collection_start_time',
        'collection_end_time',
        'average_daily_kg',
        'handoff_point',
        'container_type',
        'cover_image_path',
    ];

    protected function casts(): array
    {
        return [
            'business_latitude' => 'decimal:7',
            'business_longitude' => 'decimal:7',
            'operating_days' => 'array',
            'average_daily_kg' => 'decimal:2',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
