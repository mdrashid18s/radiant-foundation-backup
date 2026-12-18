<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class GiftPay extends Model
{
    use SoftDeletes;

    protected $table = 'gift_pays';

    protected $fillable = [
        'amount',
        'covers',
        'covers_hi',
        'programme_slug',
        'status',
        'sort_order',
    ];

    protected $casts = [
        'amount' => 'integer',
        'sort_order' => 'integer',
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
        'deleted_at' => 'datetime',
    ];

    public function scopeActive($query)
    {
        return $query->where('status', 'active');
    }

    public function scopeOrdered($query)
    {
        return $query->orderBy('sort_order', 'asc')->orderBy('amount', 'asc')->orderBy('id', 'asc');
    }
}
