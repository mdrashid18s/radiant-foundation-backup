<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ActivityLog extends Model
{
    use HasFactory;

    protected $table = 'activity_logs';

    protected $fillable = [
        'session_id',
        'user_type',
        'donor_id',
        'email',
        'name',
        'phone',
        'page_url',
        'page_title',
        'referrer',
        'event_category',
        'event_action',
        'event_label',
        'event_data',
        'step_number',
        'status',
        'error_message',
        'ip_address',
        'user_agent',
        'device_type',
    ];

    protected function casts(): array
    {
        return [
            'event_data' => 'array',
            'step_number' => 'integer',
            'created_at' => 'datetime',
            'updated_at' => 'datetime',
        ];
    }

    public function donor(): BelongsTo
    {
        return $this->belongsTo(Donor::class);
    }

    /**
     * Quick helper to record an activity event safely from backend code.
     */
    public static function log(array $attributes): ?self
    {
        try {
            if (empty($attributes['session_id'])) {
                $attributes['session_id'] = session()->getId() ?: 'srv_' . bin2hex(random_bytes(8));
            }
            if (empty($attributes['ip_address']) && request()) {
                $attributes['ip_address'] = request()->ip();
            }
            if (empty($attributes['user_agent']) && request()) {
                $attributes['user_agent'] = request()->userAgent();
            }
            return self::create($attributes);
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::warning('ActivityLog failed: ' . $e->getMessage());
            return null;
        }
    }
}
