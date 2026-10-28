<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SiteStat extends Model
{
    public $timestamps = false;
    protected $table = 'site_stats';

    protected $fillable = [
        'stat_key',
        'stat_value',
        'last_updated_at',
    ];

    protected function casts(): array
    {
        return [
            'stat_value' => 'integer',
            'last_updated_at' => 'datetime',
        ];
    }

    public static function incrementStat(string $key, int $by = 1): int
    {
        $stat = self::firstOrCreate(
            ['stat_key' => $key],
            ['stat_value' => 0, 'last_updated_at' => now()]
        );
        $stat->increment('stat_value', $by);
        $stat->update(['last_updated_at' => now()]);
        return $stat->stat_value;
    }
}
