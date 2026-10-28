<?php
// Contact / volunteer / partnership form → email.

require __DIR__ . '/_lib.php';

$data = read_json();
rate_limit('enquiry');

$types = ['general' => 'General question', 'volunteer' => 'Volunteer', 'partner' => 'Partnership', 'csr' => 'CSR funding'];

$type    = clean($data['type'] ?? '', 20);
$name    = clean($data['name'] ?? '', 100);
$email   = clean($data['email'] ?? '', 150);
$phone   = clean($data['phone'] ?? '', 20);
$message = clean($data['message'] ?? '', 3000);
$consent = !empty($data['consent']);

$errors = [];
if (!isset($types[$type]))                         $errors['type'] = 'Choose an enquiry type.';
if (mb_strlen($name) < 2)                          $errors['name'] = 'Enter your name.';
if (!filter_var($email, FILTER_VALIDATE_EMAIL))    $errors['email'] = 'Enter a valid email address.';
if (mb_strlen($message) < 5)                       $errors['message'] = 'Tell us a little more.';
if (!$consent)                                     $errors['consent'] = 'Please agree so we can reply to you.';
if ($errors) {
    respond(422, ['errors' => $errors]);
}

$sent = send_mail("New enquiry: {$types[$type]} — {$name}", [
    'Type'    => $types[$type],
    'Name'    => $name,
    'Email'   => $email,
    'Phone'   => $phone ?: '—',
    'Message' => "\n" . $message,
], $email);

$sent ? respond(200, ['ok' => true]) : respond(500, ['error' => 'Could not send your message.']);
