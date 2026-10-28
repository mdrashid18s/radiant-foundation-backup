<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('activity_logs', function (Blueprint $table) {
            $table->id();
            $table->string('session_id', 100)->index();
            $table->string('user_type', 50)->default('guest')->index();
            $table->foreignId('donor_id')->nullable()->constrained('donors')->nullOnDelete();
            $table->string('email', 150)->nullable()->index();
            $table->string('name', 150)->nullable();
            $table->string('phone', 50)->nullable();
            $table->string('page_url', 500);
            $table->string('page_title', 255)->nullable();
            $table->string('referrer', 500)->nullable();
            $table->string('event_category', 100)->index();
            $table->string('event_action', 100)->index();
            $table->string('event_label', 255)->nullable();
            $table->json('event_data')->nullable();
            $table->integer('step_number')->nullable();
            $table->string('status', 50)->default('info')->index(); // success, failed, dropped_off, warning, info
            $table->text('error_message')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->text('user_agent')->nullable();
            $table->string('device_type', 50)->nullable();
            $table->timestamps();

            $table->index(['session_id', 'created_at']);
            $table->index(['email', 'created_at']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('activity_logs');
    }
};
