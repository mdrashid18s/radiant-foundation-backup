<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Enquiry extends Model
{
    use HasFactory;

    protected $table = 'enquiries';

    protected $fillable = [
        'donor_id',
        'type',
        'name',
        'email',
        'phone',
        'message',
        'status',
        'admin_notes',
        'ip_address',
        'user_agent',
        'consent_given',
        'resolved_by',
        'resolved_at',
    ];

    protected function casts(): array
    {
        return [
            'consent_given' => 'boolean',
            'resolved_at' => 'datetime',
            'created_at' => 'datetime',
            'updated_at' => 'datetime',
        ];
    }

    /**
     * Relationship: Optional registered donor who submitted this enquiry.
     */
    public function donor(): BelongsTo
    {
        return $this->belongsTo(Donor::class, 'donor_id');
    }

    /**
     * Admin user who resolved this enquiry.
     */
    public function resolver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'resolved_by');
    }

    /**
     * Scope a query to only include enquiries of a given status.
     */
    public function scopeStatus($query, ?string $status)
    {
        if ($status && $status !== 'all') {
            return $query->where('status', $status);
        }
        return $query;
    }

    /**
     * Scope a query to search across name, email, or message.
     */
    public function scopeSearch($query, ?string $term)
    {
        if ($term) {
            $cleaned = addcslashes(trim($term), '%_\\');
            return $query->where(function ($q) use ($cleaned) {
                $q->where('name', 'like', "%{$cleaned}%")
                  ->orWhere('email', 'like', "%{$cleaned}%")
                  ->orWhere('phone', 'like', "%{$cleaned}%")
                  ->orWhere('message', 'like', "%{$cleaned}%");
            });
        }
        return $query;
    }
}
