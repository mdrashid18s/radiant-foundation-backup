<?php
// Donation pledge → email to the foundation. Online payment (Razorpay) is not
// live yet; the donor is shown bank/UPI details with this reference number.

require __DIR__ . '/_lib.php';

$data = read_json();
rate_limit('donation');

$programmes = ['general' => 'Where it is needed most', 'education' => 'Education', 'health' => 'Health', 'livelihoods' => "Women's Livelihoods", 'environment' => 'Environment'];

$reference   = clean($data['reference'] ?? '', 30);
$amount      = filter_var($data['amount'] ?? null, FILTER_VALIDATE_INT);
$designation = clean($data['designation'] ?? '', 20);
$name        = clean($data['name'] ?? '', 100);
$email       = clean($data['email'] ?? '', 150);
$phone       = clean($data['phone'] ?? '', 20);
$wants80G    = !empty($data['wants80G']);
$pan         = strtoupper(clean($data['pan'] ?? '', 10));
$address     = clean($data['address'] ?? '', 500);
$citizen     = !empty($data['isIndianCitizen']);
$updates     = !empty($data['consentUpdates']);

$errors = [];
if (!preg_match('/^DN-\d{8}-[A-Z0-9]{6}$/', $reference))      $errors['reference'] = 'Invalid reference.';
if ($amount === false || $amount < 100 || $amount > 1000000)  $errors['amount'] = 'Enter an amount between ₹100 and ₹10,00,000.';
if (!isset($programmes[$designation]))                         $errors['designation'] = 'Choose a programme.';
if (mb_strlen($name) < 2)                                      $errors['name'] = 'Enter your full name.';
if (!filter_var($email, FILTER_VALIDATE_EMAIL))                $errors['email'] = 'Enter a valid email address.';
if (!preg_match('/^\+?[0-9 ]{10,15}$/', $phone))               $errors['phone'] = 'Enter a valid phone number.';
if ($wants80G && !preg_match('/^[A-Z]{5}[0-9]{4}[A-Z]$/', $pan)) $errors['pan'] = 'Enter a valid 10-character PAN.';
if ($wants80G && mb_strlen($address) < 10)                     $errors['address'] = 'Enter your full postal address.';
if (!$citizen)                                                 $errors['isIndianCitizen'] = 'Please confirm you are an Indian citizen.';
if ($errors) {
    respond(422, ['errors' => $errors]);
}

// PAN is sensitive personal data: only the last 4 characters go into email.
$panMasked = $wants80G ? str_repeat('•', 6) . substr($pan, -4) : '—';

$sent = send_mail("Donation pledge {$reference}: ₹" . number_format($amount) . " — {$name}", [
    'Reference'   => $reference,
    'Amount'      => '₹' . number_format($amount),
    'Programme'   => $programmes[$designation],
    'Name'        => $name,
    'Email'       => $email,
    'Phone'       => $phone,
    '80G receipt' => $wants80G ? 'Yes' : 'No',
    'PAN'         => $panMasked,
    'Address'     => $wants80G ? $address : '—',
    'Updates'     => $updates ? 'Yes, consented' : 'No',
], $email);

$sent ? respond(200, ['ok' => true, 'reference' => $reference]) : respond(500, ['error' => 'Could not record your pledge.']);
