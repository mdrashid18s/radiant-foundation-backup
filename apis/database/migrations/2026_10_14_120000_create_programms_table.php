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
        if (!Schema::hasTable('programms')) {
            Schema::create('programms', function (Blueprint $table) {
                $table->id();
                $table->string('slug', 100)->unique();
                $table->string('title', 255);
                $table->string('tagline', 255);
                $table->text('summary');
                $table->text('problem')->nullable();
                $table->json('approach')->nullable();
                $table->string('where_location', 255)->nullable();
                $table->string('since_year', 50)->nullable();
                $table->string('image', 500)->nullable();
                $table->string('image_alt', 255)->nullable();
                $table->json('gallery')->nullable();
                $table->json('facts')->nullable();
                $table->json('gift_examples')->nullable();
                $table->json('story')->nullable();
                $table->enum('status', ['active', 'inactive'])->default('active');
                $table->integer('sort_order')->default(0);
                $table->timestamps();
                $table->softDeletes();

                $table->index(['status', 'sort_order']);
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('programms');
    }
};
