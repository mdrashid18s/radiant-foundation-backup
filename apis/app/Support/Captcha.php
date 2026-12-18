<?php

namespace App\Support;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Str;

/**
 * Picture captcha for the public forms. The answer travels inside an encrypted token, so showing a
 * captcha stores nothing. Each token can be tried once, right or wrong.
 */
final class Captcha
{
    public const LENGTH = 6;

    private const TTL_SECONDS = 1200;

    // Case matters, so letters whose capital and small forms share a shape (C K P S U V W X Y Z) are left
    // out, and so are those that pass for a digit or for each other once tilted (O I l B G Q b g q i j o).
    private const CAPITALS = 'ADEFHJLMNRT';

    private const SMALLS = 'adefhmnrt';

    private const DIGITS = '2345678';

    private const WIDTH = 360;

    private const HEIGHT = 120;

    /** @return array{token: string, image: string} */
    public static function issue(): array
    {
        $answer = self::randomAnswer();

        return [
            'token' => Crypt::encryptString(json_encode([
                'answer' => $answer,
                'expires' => now()->getTimestamp() + self::TTL_SECONDS,
                'id' => (string) Str::uuid(),
            ])),
            'image' => 'data:image/png;base64,' . base64_encode(self::draw($answer)),
        ];
    }

    public static function verify(mixed $token, mixed $answer): bool
    {
        if (!is_string($token) || !is_string($answer)) {
            return false;
        }

        try {
            $data = json_decode(Crypt::decryptString($token), true);
        } catch (\Throwable) {
            return false;
        }

        if (
            !is_array($data) ||
            !is_string($data['id'] ?? null) ||
            !is_string($data['answer'] ?? null) ||
            ($data['expires'] ?? 0) < now()->getTimestamp()
        ) {
            return false;
        }

        // Spend the token before comparing, so a bot cannot keep guessing at one picture.
        if (!Cache::add('captcha-used:' . $data['id'], true, self::TTL_SECONDS)) {
            return false;
        }

        return hash_equals($data['answer'], trim($answer));
    }

    /** Always a mix: at least one capital, one small letter and one digit. */
    private static function randomAnswer(): string
    {
        $pick = fn (string $set): string => $set[random_int(0, strlen($set) - 1)];
        $chars = [$pick(self::CAPITALS), $pick(self::SMALLS), $pick(self::DIGITS)];
        while (count($chars) < self::LENGTH) {
            $chars[] = $pick(self::CAPITALS . self::SMALLS . self::DIGITS);
        }
        for ($i = count($chars) - 1; $i > 0; $i--) {
            $j = random_int(0, $i);
            [$chars[$i], $chars[$j]] = [$chars[$j], $chars[$i]];
        }

        return implode('', $chars);
    }

    private static function draw(string $text): string
    {
        $font = resource_path('fonts/Geist-Regular.ttf');
        $inks = [[11, 27, 58], [106, 74, 12], [34, 84, 61], [110, 32, 48]];
        $ink = fn ($image, int $alpha = 0): int => imagecolorallocatealpha($image, ...[...$inks[random_int(0, 3)], $alpha]);

        $flat = self::canvas();
        for ($i = 0; $i < 6; $i++) {
            imagesetthickness($flat, random_int(2, 6));
            imagearc($flat, random_int(0, self::WIDTH), random_int(0, self::HEIGHT), random_int(80, 300), random_int(40, 180), 0, 360, $ink($flat, 105));
        }

        $step = (self::WIDTH - 36) / self::LENGTH;
        foreach (str_split($text) as $i => $char) {
            $size = random_int(44, 54);
            $angle = random_int(-24, 24);
            $box = imagettfbbox($size, $angle, $font, $char);
            $xs = [$box[0], $box[2], $box[4], $box[6]];
            $ys = [$box[1], $box[3], $box[5], $box[7]];
            $centreX = 18 + $step * ($i + 0.5) + random_int(-4, 4);
            $centreY = self::HEIGHT / 2 + random_int(-9, 9);
            $x = (int) round($centreX - (min($xs) + max($xs)) / 2);
            $y = (int) round($centreY - (min($ys) + max($ys)) / 2);
            $colour = $ink($flat);
            // Drawn twice, slightly apart, for a bolder stroke.
            imagettftext($flat, $size, $angle, $x, $y, $colour, $font, $char);
            imagettftext($flat, $size, $angle, $x + 2, $y, $colour, $font, $char);
        }

        // Bend the whole line of text, so characters cannot be matched against the plain font.
        $image = self::canvas();
        $phase = random_int(0, 628) / 100;
        $period = random_int(34, 52);
        for ($x = 0; $x < self::WIDTH; $x++) {
            imagecopy($image, $flat, $x, (int) round(6 * sin($x / $period + $phase)), $x, 0, 1, self::HEIGHT);
        }

        // Strokes through the text, in the same inks.
        for ($i = 0; $i < 3; $i++) {
            imagesetthickness($image, random_int(2, 3));
            $colour = $ink($image, 25);
            $y = random_int(25, self::HEIGHT - 25);
            $height = random_int(8, 22);
            $phase = random_int(0, 628) / 100;
            $period = random_int(28, 60);
            for ($x = 0; $x < self::WIDTH; $x += 4) {
                imageline(
                    $image,
                    $x,
                    (int) ($y + $height * sin($x / $period + $phase)),
                    $x + 4,
                    (int) ($y + $height * sin(($x + 4) / $period + $phase)),
                    $colour,
                );
            }
        }
        for ($i = 0; $i < 220; $i++) {
            $size = random_int(2, 4);
            imagefilledellipse($image, random_int(0, self::WIDTH), random_int(0, self::HEIGHT), $size, $size, $ink($image, 50));
        }

        ob_start();
        imagepng($image, null, 9);

        return (string) ob_get_clean();
    }

    private static function canvas(): \GdImage
    {
        $image = imagecreatetruecolor(self::WIDTH, self::HEIGHT);
        imagefill($image, 0, 0, imagecolorallocate($image, 251, 247, 238));

        return $image;
    }
}
