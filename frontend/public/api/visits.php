<?php
// Visitor counter for the footer.
// GET returns the total; POST counts a visit (once per IP every 30 minutes)
// and returns the new total.
//
// The total lives in _visits.txt beside this file (blocked from the web by
// .htaccess). It is created on first visit and is not part of the build, so
// keep it when redeploying or the count restarts from zero.

require __DIR__ . '/_lib.php';

header('Cache-Control: no-store');

const VISITS_FILE = __DIR__ . '/_visits.txt';
const VISIT_WINDOW = 1800; // seconds before the same IP counts again

$method = $_SERVER['REQUEST_METHOD'];
if ($method !== 'GET' && $method !== 'POST') {
    respond(405, ['error' => 'Method not allowed']);
}

$fp = @fopen(VISITS_FILE, 'c+');
if (!$fp || !flock($fp, $method === 'POST' ? LOCK_EX : LOCK_SH)) {
    respond(500, ['error' => 'Counter unavailable']);
}
$total = (int) stream_get_contents($fp);

if ($method === 'POST') {
    $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
    $seen = sys_get_temp_dir() . '/rf_visit_' . md5($ip);
    if (!is_file($seen) || filemtime($seen) < time() - VISIT_WINDOW) {
        $total++;
        ftruncate($fp, 0);
        rewind($fp);
        fwrite($fp, (string) $total);
        fflush($fp);
    }
    @touch($seen);
}

flock($fp, LOCK_UN);
fclose($fp);

respond(200, ['total' => $total]);
