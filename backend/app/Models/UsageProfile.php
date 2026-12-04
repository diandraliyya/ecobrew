
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class UsageProfile extends Model
{
    protected $fillable = [
        'slug',
        'name',
        'ideal_purity',
        'ideal_moisture',
        'max_age_days',
        'allow_organic_mix',
        'forbidden_materials',
        'processing_tips',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'max_age_days' => 'integer',
            'allow_organic_mix' => 'boolean',
            'forbidden_materials' => 'array',
            'is_active' => 'boolean',
        ];
    }

    /**
     * Pesanan yang menggunakan profil pemanfaatan ini.
     */
    public function orders(): HasMany
    {
        return $this->hasMany(
            Order::class,
            'usage_profile_id'
        );
    }
}