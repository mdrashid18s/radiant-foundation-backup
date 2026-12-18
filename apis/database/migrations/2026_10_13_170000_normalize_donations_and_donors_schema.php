<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // 1. Ensure donors table exists
        if (!Schema::hasTable('donors')) {
            Schema::create('donors', function (Blueprint $table) {
                $table->id();
                $table->string('name', 120)->nullable();
                $table->string('email', 150)->unique();
                $table->string('phone', 30)->nullable();
                $table->string('pan', 20)->nullable();
                $table->string('pan_masked', 20)->nullable();
                $table->text('address')->nullable();
                $table->string('otp_code', 255)->nullable();
                $table->timestamp('otp_expires_at')->nullable();
                $table->timestamp('welcome_email_sent_at')->nullable();
                $table->timestamp('last_login_at')->nullable();
                $table->timestamps();
            });
        }

        // 2. Add donor_id to donations if missing
        if (!Schema::hasColumn('donations', 'donor_id')) {
            Schema::table('donations', function (Blueprint $table) {
                $table->unsignedBigInteger('donor_id')->nullable()->after('id');
            });

            // Populate donor_id by matching email
            DB::statement("UPDATE donations d JOIN donors don ON (don.email = d.email OR don.email = d.donor_email) SET d.donor_id = don.id");

            Schema::table('donations', function (Blueprint $table) {
                $table->unsignedBigInteger('donor_id')->nullable(false)->change();
                $table->foreign('donor_id')->references('id')->on('donors')->onDelete('restrict')->onUpdate('cascade');
                $table->index('donor_id');
            });
        }

        // 3. Add donor_id to enquiries if missing
        if (!Schema::hasColumn('enquiries', 'donor_id')) {
            Schema::table('enquiries', function (Blueprint $table) {
                $table->unsignedBigInteger('donor_id')->nullable()->after('id');
                $table->foreign('donor_id')->references('id')->on('donors')->onDelete('set null')->onUpdate('cascade');
                $table->index('donor_id');
            });

            DB::statement("UPDATE enquiries e JOIN donors don ON (don.email = e.email) SET e.donor_id = don.id");
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasColumn('enquiries', 'donor_id')) {
            Schema::table('enquiries', function (Blueprint $table) {
                $table->dropForeign(['donor_id']);
                $table->dropColumn('donor_id');
            });
        }

        if (Schema::hasColumn('donations', 'donor_id')) {
            Schema::table('donations', function (Blueprint $table) {
                $table->dropForeign(['donor_id']);
                $table->dropColumn('donor_id');
            });
        }
    }
};
