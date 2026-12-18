<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (!Schema::hasTable('gift_pays')) {
            Schema::create('gift_pays', function (Blueprint $table) {
                $table->id();
                $table->unsignedInteger('amount');
                $table->string('covers', 500);
                $table->string('covers_hi', 500)->nullable();
                $table->string('programme_slug', 100)->default('education');
                $table->enum('status', ['active', 'inactive'])->default('active');
                $table->integer('sort_order')->default(0);
                $table->timestamps();
                $table->softDeletes();

                $table->index(['status', 'sort_order']);
            });
        }

        if (DB::table('gift_pays')->count() === 0) {
            $now = now();
            DB::table('gift_pays')->insert([
                [
                    'amount' => 500,
                    'covers' => 'Medicines for one diabetic patient for a month',
                    'covers_hi' => 'एक मधुमेह रोगी के लिए एक महीने की दवाइयाँ',
                    'programme_slug' => 'health',
                    'status' => 'active',
                    'sort_order' => 1,
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
                [
                    'amount' => 2500,
                    'covers' => 'A complete school kit: uniform, shoes, bag and books',
                    'covers_hi' => 'एक बच्चे की पूरी स्कूल किट: यूनिफॉर्म, जूते, बैग और किताबें',
                    'programme_slug' => 'education',
                    'status' => 'active',
                    'sort_order' => 2,
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
                [
                    'amount' => 6000,
                    'covers' => "One child's school fees and learning-centre place for a year",
                    'covers_hi' => 'एक बच्चे की पूरे साल की स्कूल फीस और शिक्षण केंद्र सहायता',
                    'programme_slug' => 'education',
                    'status' => 'active',
                    'sort_order' => 3,
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
                [
                    'amount' => 9500,
                    'covers' => 'A sewing machine for a woman starting her own work',
                    'covers_hi' => 'अपना काम शुरू करने वाली एक महिला के लिए सिलाई मशीन',
                    'programme_slug' => 'livelihoods',
                    'status' => 'active',
                    'sort_order' => 4,
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
            ]);
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('gift_pays');
    }
};
