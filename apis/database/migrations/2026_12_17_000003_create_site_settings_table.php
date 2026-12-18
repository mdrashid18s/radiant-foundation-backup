<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('site_settings')) {
            Schema::create('site_settings', function (Blueprint $table) {
                $table->id();
                $table->string('key', 100)->unique();
                $table->json('value');
                $table->timestamps();
            });
        }

        $exists = DB::table('site_settings')->where('key', 'receipt_and_trust')->exists();
        if (!$exists) {
            DB::table('site_settings')->insert([
                'key' => 'receipt_and_trust',
                'value' => json_encode([
                    'org_name' => 'Radiant India Foundation',
                    'org_subtitle' => 'Charitable Trust & Welfare Society',
                    'legal_form' => 'Registered Public Charitable Trust',
                    'address' => 'At Gairpur, Post Loam, Via Muria, District Darbhanga, Bihar 847115',
                    'phone' => '+91 98100 00000',
                    'email' => 'hello@radiantfoundation.org',
                    'pan' => 'AAATR0000K',
                    'registration_no' => 'IV-1402/2014 (Sub-Registrar, Darbhanga)',
                    'section_12a' => 'AAATR0000KE20214',
                    'section_80g' => 'AAATR0000KF20214',
                    'darpan' => 'BR/2014/0000000',
                    'csr1' => 'CSR00000000',
                    'bank_branch' => 'SBI Darbhanga Main Branch',
                    'authorized_signatory' => 'M. Faishal',
                    'signatory_title' => 'Authorized Signatory',
                    'trustees' => [
                        ['name' => 'Md Ragbar Bedar', 'name_hi' => 'मो. रगबर बेदार', 'role' => 'Chairman', 'role_hi' => 'चेयरमैन'],
                        ['name' => 'Faisal Hasan', 'name_hi' => 'फैसल हसन', 'role' => 'President', 'role_hi' => 'अध्यक्ष'],
                        ['name' => 'Rambabu Sharma', 'name_hi' => 'रामबाबू शर्मा', 'role' => 'Member', 'role_hi' => 'सदस्य'],
                    ],
                ], JSON_UNESCAPED_UNICODE),
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('site_settings');
    }
};
