<?php
// Mail settings for the contact and donation forms.
// Hostinger only delivers mail() reliably when FROM is a mailbox on your own
// domain (create it in hPanel → Emails). Set both addresses before going live.

const MAIL_TO   = 'info@areezsoftware.com';     // where form submissions are sent
const MAIL_FROM = 'no-reply@areezsoftware.com'; // must exist on this domain
const SITE_NAME = 'Radiant Foundation (demo)';
