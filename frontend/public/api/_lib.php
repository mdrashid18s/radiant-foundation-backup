<?php
// Shared helpers for the form endpoints.

require __DIR__ . '/_config.php';

header('Content-Type: application/json; charset=utf-8');
header('X-Robots-Tag: noindex');

function respond(int $status, array $body): void
{
    http_response_code($status);
    echo json_encode($body);
    exit;
}

// Accept only same-site JSON POSTs.
function read_json(): array
{
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        respond(405, ['error' => 'Method not allowed']);
    }
    $raw = file_get_contents('php://input', false, null, 0, 20000);
    $data = json_decode($raw ?: '', true);
    if (!is_array($data)) {
        respond(400, ['error' => 'Invalid request']);
    }
    // Honeypot: real visitors never fill the hidden "website" field.
    if (!empty($data['website'])) {
        respond(200, ['ok' => true]);
    }
    return $data;
}

// Very small per-IP limit: at most $max submissions per $window seconds.
function rate_limit(string $bucket, int $max = 5, int $window = 600): void
{
    $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
    $file = sys_get_temp_dir() . '/rf_' . $bucket . '_' . md5($ip);
    $now = time();
    $hits = array_filter(
        is_file($file) ? (array) json_decode((string) file_get_contents($file), true) : [],
        fn ($t) => is_int($t) && $t > $now - $window
    );
    if (count($hits) >= $max) {
        respond(429, ['error' => 'Too many requests. Please try again later.']);
    }
    $hits[] = $now;
    @file_put_contents($file, json_encode(array_values($hits)));
}

// Strip control characters and trim to a maximum length.
function clean($value, int $max = 500): string
{
    $s = is_scalar($value) ? (string) $value : '';
    $s = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $s) ?? '';
    return mb_substr(trim($s), 0, $max);
}

function send_mail(string $subject, array $lines, ?string $replyTo = null): bool
{
    $headers = [
        'From: ' . SITE_NAME . ' <' . MAIL_FROM . '>',
        'Content-Type: text/plain; charset=utf-8',
    ];
    // Only a validated address may reach the headers (prevents header injection).
    if ($replyTo && filter_var($replyTo, FILTER_VALIDATE_EMAIL)) {
        $headers[] = 'Reply-To: ' . $replyTo;
    }
    $body = '';
    foreach ($lines as $label => $value) {
        $body .= $label . ': ' . $value . "\n";
    }
    $body .= "\nSubmitted: " . gmdate('Y-m-d H:i:s') . " UTC\n";
    $subject = '=?UTF-8?B?' . base64_encode($subject) . '?=';
    return mail(MAIL_TO, $subject, $body, implode("\r\n", $headers));
}
