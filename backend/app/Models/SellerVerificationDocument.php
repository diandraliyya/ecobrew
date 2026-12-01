<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SellerVerificationDocument extends Model
{
    protected $fillable = [
        'user_id',
        'storage_path',
        'original_filename',
        'mime_type',
        'file_size_bytes',
        'submitted_at',
        'status',
        'reviewed_by',
        'reviewed_at',
        'review_checklist',
        'review_notes',
    ];

    protected function casts(): array
    {
        return [
            'file_size_bytes' => 'integer',
            'submitted_at' => 'datetime',
            'reviewed_at' => 'datetime',
            'review_checklist' => 'array',
        ];
    }

    public function seller(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }
}
