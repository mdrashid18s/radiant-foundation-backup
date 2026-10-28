<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Donation extends Model
{
    use HasFactory;

    protected $table = 'donations';

    protected $fillable = [
        'donor_id',
        'reference',
        'amount',
        'currency',
        'designation',
        'wants_80g',
        'pan_masked',
        'donor_address',
        'is_indian_citizen',
        'consent_updates',
        'payment_status',
        'payment_method',
        'transaction_id',
        'receipt_number',
        'verified_by',
        'verified_at',
        'receipt_sent_at',
        'admin_notes',
        'ip_address',
        'user_agent',
    ];

    protected $appends = [
        'donor_name',
        'donor_email',
        'donor_phone',
        'name',
        'email',
        'phone',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'decimal:2',
            'wants_80g' => 'boolean',
            'is_indian_citizen' => 'boolean',
            'consent_updates' => 'boolean',
            'verified_at' => 'datetime',
            'receipt_sent_at' => 'datetime',
            'created_at' => 'datetime',
            'updated_at' => 'datetime',
        ];
    }

    /**
     * Relationship: A donation belongs to a registered donor.
     */
    public function donor(): BelongsTo
    {
        return $this->belongsTo(Donor::class, 'donor_id');
    }

    /**
     * Relationship: Admin user who verified this donation.
     */
    public function verifier(): BelongsTo
    {
        return $this->belongsTo(User::class, 'verified_by');
    }

    // Accessors for backward compatibility and clean JSON serialization
    public function getDonorNameAttribute(): ?string
    {
        return $this->donor?->name ?? 'Supporter';
    }

    public function getNameAttribute(): ?string
    {
        return $this->donor?->name ?? 'Supporter';
    }

    public function getDonorEmailAttribute(): ?string
    {
        return $this->donor?->email;
    }

    public function getEmailAttribute(): ?string
    {
        return $this->donor?->email;
    }

    public function getDonorPhoneAttribute(): ?string
    {
        return $this->donor?->phone;
    }

    public function getPhoneAttribute(): ?string
    {
        return $this->donor?->phone;
    }

    public function getStatusAttribute(): string
    {
        return $this->payment_status ?? 'pledged';
    }

    /**
     * Scope a query for payment status.
     */
    public function scopePaymentStatus($query, ?string $status)
    {
        if ($status && $status !== 'all') {
            return $query->where('payment_status', $status);
        }
        return $query;
    }

    /**
     * Scope a query for designation / cause.
     */
    public function scopeDesignation($query, ?string $designation)
    {
        if ($designation && $designation !== 'all') {
            return $query->where('designation', $designation);
        }
        return $query;
    }

    /**
     * Scope a query for searching by donor or reference.
     */
    public function scopeSearch($query, ?string $term)
    {
        if ($term) {
            $cleaned = trim($term);
            return $query->where(function ($q) use ($cleaned) {
                $q->where('reference', 'like', "%{$cleaned}%")
                  ->orWhere('receipt_number', 'like', "%{$cleaned}%")
                  ->orWhereHas('donor', function ($sub) use ($cleaned) {
                      $sub->where('name', 'like', "%{$cleaned}%")
                          ->orWhere('email', 'like', "%{$cleaned}%")
                          ->orWhere('phone', 'like', "%{$cleaned}%");
                  });
            });
        }
        return $query;
    }
}
