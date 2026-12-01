<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class UsageProfile extends Model
{
    public function orders(): HasMany
    {
        return $this->hasMany(
            Order::class,
            'usage_profile_id'
        );
    }
}
