<?php

namespace Tests\Feature;

use App\Models\Donation;
use App\Models\Donor;
use App\Models\Program;
use App\Support\AesCipher;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use RuntimeException;
use Tests\TestCase;

class SecurityAndAesTest extends TestCase
{
    public function test_aes_256_gcm_roundtrip_aad_and_tamper_detection(): void
    {
        $secret = 'ABCDE1234F';
        $cipher = AesCipher::encrypt($secret, 'donor:pan');

        $this->assertNotNull($cipher);
        $this->assertStringStartsWith(AesCipher::PREFIX, $cipher);
        $this->assertStringNotContainsString($secret, $cipher);
        $this->assertSame($secret, AesCipher::decrypt($cipher, 'donor:pan'));

        // Legacy plaintext continues to decode transparently
        $this->assertSame('LEGACY1234Z', AesCipher::decrypt('LEGACY1234Z'));

        // Wrong AAD fails authentication tag check
        $this->expectException(RuntimeException::class);
        AesCipher::decrypt($cipher, 'donor:wrong');
    }

    public function test_aes_256_gcm_rejects_tampered_ciphertext(): void
    {
        $cipher = AesCipher::encrypt('Sensitive Darbhanga Address');
        $raw = base64_decode(substr($cipher, strlen(AesCipher::PREFIX)), true);
        $this->assertNotFalse($raw);

        // Flip a byte in the ciphertext / tag
        $tamperedBinary = $raw;
        $tamperedBinary[strlen($tamperedBinary) - 1] = chr(ord($tamperedBinary[strlen($tamperedBinary) - 1]) ^ 0xFF);
        $tampered = AesCipher::PREFIX . base64_encode($tamperedBinary);

        $this->expectException(RuntimeException::class);
        AesCipher::decrypt($tampered);
    }

    public function test_donor_and_donation_sensitive_fields_are_aes_encrypted_at_rest(): void
    {
        if (!Schema::hasTable('donors') || !Schema::hasTable('donations')) {
            $this->markTestSkipped('Database tables not initialized.');
        }

        DB::beginTransaction();
        try {
            $donor = Donor::create([
                'name' => 'Asha Kumari',
                'email' => 'asha-aes-test-' . uniqid() . '@example.com',
                'phone' => '9876543210',
                'pan' => 'ABCDE1234F',
                'pan_masked' => '••••••234F',
                'address' => 'Darbhanga, Bihar 846004',
            ]);

            $donation = Donation::create([
                'donor_id' => $donor->id,
                'reference' => 'DN-20261218-' . strtoupper(substr(uniqid(), -6)),
                'amount' => 1500,
                'currency' => 'INR',
                'designation' => 'education',
                'wants_80g' => true,
                'pan_masked' => '••••••234F',
                'donor_address' => 'Darbhanga, Bihar 846004',
                'is_indian_citizen' => true,
                'payment_status' => 'verified',
            ]);

            $rawDonor = DB::table('donors')->where('id', $donor->id)->first();
            $rawDonation = DB::table('donations')->where('id', $donation->id)->first();

            $this->assertStringStartsWith(AesCipher::PREFIX, (string) $rawDonor->pan);
            $this->assertStringStartsWith(AesCipher::PREFIX, (string) $rawDonor->address);
            $this->assertStringStartsWith(AesCipher::PREFIX, (string) $rawDonation->donor_address);
            $this->assertStringNotContainsString('ABCDE1234F', (string) $rawDonor->pan);

            $freshDonor = Donor::findOrFail($donor->id);
            $freshDonation = Donation::findOrFail($donation->id);

            $this->assertSame('ABCDE1234F', $freshDonor->pan);
            $this->assertSame('Darbhanga, Bihar 846004', $freshDonor->address);
            $this->assertSame('Darbhanga, Bihar 846004', $freshDonation->donor_address);
        } finally {
            DB::rollBack();
        }
    }

    public function test_api_responses_include_security_headers(): void
    {
        $res = $this->getJson('/api/v1/health');
        $res->assertOk()
            ->assertHeader('X-Content-Type-Options', 'nosniff')
            ->assertHeader('X-Frame-Options', 'DENY')
            ->assertHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    }

    public function test_program_search_escapes_sql_like_wildcards(): void
    {
        if (!Schema::hasTable('programms')) {
            $this->markTestSkipped('Programms table not initialized.');
        }

        // Literal '%' must not act as a wildcard returning everything
        $res = $this->getJson('/api/v1/programs?search=%25%25%25');
        $res->assertOk();
        $this->assertSame(0, $res->json('count'));
    }
}
