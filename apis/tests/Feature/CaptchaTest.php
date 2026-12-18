<?php

namespace Tests\Feature;

use App\Support\Captcha;
use App\Support\PersonRules;
use Illuminate\Support\Facades\Crypt;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

/** Every request here is refused before it reaches the database or sends an email. */
class CaptchaTest extends TestCase
{
    private function solved(): array
    {
        $token = $this->getJson('/api/v1/captcha')->assertOk()->json('data.token');

        return [
            'captcha_token' => $token,
            'captcha_answer' => json_decode(Crypt::decryptString($token), true)['answer'],
        ];
    }

    public static function protectedForms(): array
    {
        return [
            ['/enquiries'], ['/donations'], ['/donations/cashfree-order'], ['/donations/razorpay-order'],
        ];
    }

    #[DataProvider('protectedForms')]
    public function test_form_is_refused_without_a_captcha(string $path): void
    {
        $this->postJson("/api/v1{$path}", [])->assertStatus(422)->assertJsonStructure(['errors' => ['captcha']]);
    }

    public function test_solved_captcha_lets_the_request_through_once(): void
    {
        $body = ['name' => 'Test 123', 'phone' => '12345', 'email' => 'bad'] + $this->solved();

        $errors = $this->postJson('/api/v1/enquiries', $body)->assertStatus(422)->json('errors');
        $this->assertArrayNotHasKey('captcha', $errors);
        $this->assertSame(PersonRules::MESSAGES['name.regex'], $errors['name'][0]);
        $this->assertSame(PersonRules::MESSAGES['phone.regex'], $errors['phone'][0]);

        $this->assertArrayHasKey('captcha', $this->postJson('/api/v1/enquiries', $body)->json('errors'));
    }

    public function test_capital_and_small_letters_matter_and_a_wrong_try_spends_the_picture(): void
    {
        $solved = $this->solved();

        $this->assertFalse(Captcha::verify($solved['captcha_token'], strtoupper($solved['captcha_answer'])));
        $this->assertFalse(Captcha::verify($solved['captcha_token'], $solved['captcha_answer']));
    }

    public function test_captcha_expires(): void
    {
        $solved = $this->solved();
        $this->travel(21)->minutes();

        $this->assertFalse(Captcha::verify($solved['captcha_token'], $solved['captcha_answer']));
    }

    public function test_answers_mix_capitals_small_letters_and_digits(): void
    {
        for ($i = 0; $i < 25; $i++) {
            $answer = json_decode(Crypt::decryptString(Captcha::issue()['token']), true)['answer'];
            $this->assertMatchesRegularExpression('/^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)[A-Za-z\d]{6}$/', $answer);
        }
    }

    public function test_names_are_letters_in_any_language(): void
    {
        foreach (['Rambabu Sharma', 'राम कुमार', 'José'] as $name) {
            $this->assertMatchesRegularExpression(PersonRules::NAME, $name);
        }
        foreach (['Ram  Kumar', 'Ram2', 'Ram@', ' Ram'] as $name) {
            $this->assertDoesNotMatchRegularExpression(PersonRules::NAME, $name);
        }
    }

    #[DataProvider('mobiles')]
    public function test_mobile_is_reduced_to_ten_digits(string $typed, string $stored): void
    {
        $this->assertSame($stored, PersonRules::cleanMobile($typed));
    }

    public static function mobiles(): array
    {
        return [
            ['+91 98765 43210', '9876543210'], ['098765-43210', '9876543210'], ['919876543210', '9876543210'],
            ['9198765432', '9198765432'], ['9876543210', '9876543210'],
        ];
    }
}
