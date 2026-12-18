<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Widen donors.pan to TEXT so AES-256-GCM encrypted PAN values fit cleanly.
     */
    public function up(): void
    {
        if (Schema::hasTable('donors') && Schema::hasColumn('donors', 'pan')) {
            Schema::table('donors', function (Blueprint $table) {
                $table->text('pan')->nullable()->change();
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('donors') && Schema::hasColumn('donors', 'pan')) {
            Schema::table('donors', function (Blueprint $table) {
                $table->string('pan', 255)->nullable()->change();
            });
        }
    }
};
