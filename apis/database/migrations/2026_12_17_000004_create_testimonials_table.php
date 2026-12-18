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
        if (!Schema::hasTable('testimonials')) {
            Schema::create('testimonials', function (Blueprint $table) {
                $table->id();
                $table->string('name', 120);
                $table->string('name_hi', 120)->nullable();
                $table->string('role', 180);
                $table->string('role_hi', 180)->nullable();
                $table->text('quote');
                $table->text('quote_hi')->nullable();
                $table->enum('status', ['active', 'inactive'])->default('active');
                $table->integer('sort_order')->default(0);
                $table->timestamps();
                $table->softDeletes();

                $table->index(['status', 'sort_order']);
            });
        }

        if (DB::table('testimonials')->count() === 0) {
            $now = now();
            DB::table('testimonials')->insert([
                [
                    'name' => 'Priya Nair',
                    'name_hi' => 'प्रिया नायर',
                    'role' => 'Donor since 2021',
                    'role_hi' => 'दाता (2021 से)',
                    'quote' => 'I get a short update every quarter with photos and numbers from the centre my donation supports. That is why I keep giving.',
                    'quote_hi' => 'मुझे हर तीन महीने में उस सेंटर की वास्तविक तस्वीरों और प्रगति रिपोर्ट के साथ अपडेट मिलता है जिसे मेरा दान समर्थित करता है। इसीलिए मैं हर साल दान देती हूँ।',
                    'status' => 'active',
                    'sort_order' => 1,
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
                [
                    'name' => 'CSR Lead',
                    'name_hi' => 'CSR प्रमुख',
                    'role' => 'Manufacturing company, Patna',
                    'role_hi' => 'विनिर्माण उद्योग, पटना',
                    'quote' => 'Their utilisation reports were the clearest of any partner we funded that year. Every rupee was accounted for, down to the village.',
                    'quote_hi' => 'जिन भी संस्थाओं को हमने CSR फंड दिया, उनमें इनकी यूटिलाइज़ेशन रिपोर्ट सबसे पारदर्शी और सटीक थी। एक-एक रुपये का गाँव स्तर तक हिसाब था।',
                    'status' => 'active',
                    'sort_order' => 2,
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
                [
                    'name' => 'Karan Malhotra',
                    'name_hi' => 'करण मल्होत्रा',
                    'role' => 'Volunteer teacher',
                    'role_hi' => 'स्वयंसेवक शिक्षक',
                    'quote' => 'I teach English at the Benipur centre every Saturday. The children are sharp, and the team treats volunteers as part of the staff.',
                    'quote_hi' => 'मैं हर शनिवार को बेनीपुर सेंटर पर बच्चों को अंग्रेज़ी पढ़ाता हूँ। बच्चे बहुत होनहार हैं और संस्था स्वयंसेवकों का परिवार की तरह सम्मान करती है।',
                    'status' => 'active',
                    'sort_order' => 3,
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
                [
                    'name' => 'Dr. Shalini Verma',
                    'name_hi' => 'डॉ. शालिनी वर्मा',
                    'role' => 'Ophthalmologist, volunteer doctor',
                    'role_hi' => 'नेत्र रोग विशेषज्ञ, वॉलंटियर डॉक्टर',
                    'quote' => 'I volunteer at the eye camps twice a year. The field team does the groundwork so well that we can see 150 patients in a day without anyone waiting in the sun.',
                    'quote_hi' => 'मैं साल में दो बार इनके नेत्र शिविरों में सेवा देती हूँ। ज़मीनी टीम व्यवस्था इतनी सुव्यवस्थित रखती है कि एक दिन में 150 मरीज़ों की जांच बिना धूप में खड़े हुए हो जाती है।',
                    'status' => 'active',
                    'sort_order' => 4,
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
                [
                    'name' => 'Ankit Sharma',
                    'name_hi' => 'अंकित शर्मा',
                    'role' => 'Workplace fundraiser, Gurugram',
                    'role_hi' => 'वर्कप्लेस फंडरेज़र, गुरुग्राम',
                    'quote' => 'We ran a Diwali collection in our office and funded 60 school kits. Two months later we got photographs of the children in their new uniforms.',
                    'quote_hi' => 'हमने अपने ऑफिस में दीवाली पर फंड जुटाकर 60 बच्चों के स्कूल किट स्पॉन्सर किए। दो महीने बाद बच्चों की नई यूनिफॉर्म में मुस्कुराती तस्वीरें मिलीं।',
                    'status' => 'active',
                    'sort_order' => 5,
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
                [
                    'name' => 'Sunil Gupta',
                    'name_hi' => 'सुनील गुप्ता',
                    'role' => 'Donor since 2019',
                    'role_hi' => 'दाता (2019 से)',
                    'quote' => 'My official receipt arrived within a week, and I was sent the audited accounts the same day I asked for them. That is rare.',
                    'quote_hi' => 'मेरी दान रसीद एक हफ़्ते में आ गई और जब मैंने ऑडिट रिपोर्ट माँगी, उसी दिन मुझे पूरी बैलेंस शीट भेज दी गई। ऐसी पारदर्शिता दुर्लभ है।',
                    'status' => 'active',
                    'sort_order' => 6,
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
        Schema::dropIfExists('testimonials');
    }
};
