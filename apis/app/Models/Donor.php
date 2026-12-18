<?php

namespace App\Models;

use App\Casts\AesEncryptedCast;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Laravel\Sanctum\HasApiTokens;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Donor extends Model
{
    use HasApiTokens, HasFactory;

    protected $table = 'donors';

    protected $fillable = [
        'name',
        'email',
        'phone',
        'pan',
        'pan_masked',
        'address',
        'otp_code',
        'otp_expires_at',
        'welcome_email_sent_at',
        'last_login_at',
    ];

    protected $hidden = [
        'otp_code',
        'pan',
    ];

    protected function casts(): array
    {
        return [
            'pan' => AesEncryptedCast::class,
            'address' => AesEncryptedCast::class,
            'otp_expires_at' => 'datetime',
            'welcome_email_sent_at' => 'datetime',
            'last_login_at' => 'datetime',
        ];
    }

    /**
     * Relationship: Get all donations made by this donor via donor_id foreign key.
     */
    public function donations(): HasMany
    {
        return $this->hasMany(Donation::class, 'donor_id', 'id');
    }

    /**
     * Relationship: Get all enquiries/messages submitted by this donor.
     */
    public function enquiries(): HasMany
    {
        return $this->hasMany(Enquiry::class, 'donor_id', 'id');
    }
}
