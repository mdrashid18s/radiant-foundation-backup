<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\Donation;
use App\Models\Enquiry;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

class MailService
{
    /**
     * Send donation confirmation to both the donor and the foundation administrator.
     */
    public static function sendDonationEmails(Donation $donation): void
    {
        $adminEmail = config('ngo.admin_email');

        // 1. Send receipt confirmation to Donor
        if (!empty($donation->donor_email)) {
            try {
                Mail::send('emails.donation_donor', ['donation' => $donation], function ($message) use ($donation) {
                    $message->to($donation->donor_email, $donation->donor_name)
                        ->subject("Official Donation Receipt [{$donation->reference}] — Radiant India Foundation");
                });
            } catch (\Throwable $e) {
                Log::error("Failed to send donation receipt email to donor: " . $e->getMessage());
            }
        }

        // 2. Send instant executive alert to Admin
        if (!empty($adminEmail)) {
            try {
                Mail::send('emails.donation_admin', ['donation' => $donation], function ($message) use ($adminEmail, $donation) {
                    $message->to($adminEmail, 'Foundation Executive')
                        ->subject("Real-Time Donation Alert [₹" . number_format($donation->amount) . "] — {$donation->donor_name}");
                });
            } catch (\Throwable $e) {
                Log::error("Failed to send donation alert email to admin: " . $e->getMessage());
            }
        }

        AuditLog::record(null, 'DONATION_EMAILS_DISPATCHED', 'donations', $donation->id, [
            'donor_email' => $donation->donor_email,
            'admin_email' => $adminEmail,
        ]);
    }

    /**
     * Send Password Reset OTP & Link to Administrator.
     */
    public static function sendPasswordResetMail(string $email, string $otp, string $resetUrl): bool
    {
        try {
            Mail::send('emails.password_reset', [
                'email' => $email,
                'otp' => $otp,
                'resetUrl' => $resetUrl,
            ], function ($message) use ($email, $otp) {
                $message->to($email)
                    ->subject("Security Verification: Password Reset Code [{$otp}] — Radiant Foundation");
            });

            AuditLog::record(null, 'PASSWORD_RESET_MAIL_SENT', 'users', null, ['email' => $email]);
            return true;
        } catch (\Throwable $e) {
            Log::error("Failed to send password reset email: " . $e->getMessage());
            return false;
        }
    }

    /**
     * Send Inquiry Notification to Administrator.
     */
    public static function sendEnquiryNotification(Enquiry $enquiry): void
    {
        $adminEmail = config('ngo.admin_email');
        if (empty($adminEmail)) {
            return;
        }

        try {
            Mail::send('emails.enquiry_notification', ['enquiry' => $enquiry], function ($message) use ($adminEmail, $enquiry) {
                $message->to($adminEmail, 'Foundation Executive')
                    ->subject("New Inquiry [{$enquiry->type}] — {$enquiry->name}");
            });
        } catch (\Throwable $e) {
            Log::error("Failed to send enquiry notification email: " . $e->getMessage());
        }
    }

    /**
     * Send Welcome Email to New Donor upon first registration.
     */
    public static function sendDonorWelcomeMail(\App\Models\Donor $donor): bool
    {
        $loginUrl = config('ngo.website') . '/profile/';

        try {
            Mail::send('emails.donor_welcome', [
                'donor' => $donor,
                'loginUrl' => $loginUrl,
            ], function ($message) use ($donor) {
                $name = $donor->name ?: 'Donor';
                $message->to($donor->email, $name)
                    ->subject("Welcome to Radiant NGO — Your Donor Account is Ready");
            });

            AuditLog::record(null, 'DONOR_WELCOME_MAIL_SENT', 'donors', $donor->id, [
                'email' => $donor->email,
            ]);
            return true;
        } catch (\Throwable $e) {
            Log::error("Failed to send welcome email to donor: " . $e->getMessage());
            return false;
        }
    }

    /**
     * Send One-Time Password (OTP) to Donor for Verification / Login.
     */
    public static function sendDonorOtpMail(\App\Models\Donor $donor, string $otp): bool
    {
        try {
            Mail::send('emails.donor_otp', [
                'donor' => $donor,
                'otp' => $otp,
            ], function ($message) use ($donor, $otp) {
                $name = $donor->name ?: 'Donor';
                $message->to($donor->email, $name)
                    ->subject("Verification Code [{$otp}] — Radiant India Foundation");
            });

            AuditLog::record(null, 'DONOR_OTP_MAIL_SENT', 'donors', $donor->id, [
                'email' => $donor->email,
            ]);
            return true;
        } catch (\Throwable $e) {
            Log::error("Failed to send donor OTP email: " . $e->getMessage());
            return false;
        }
    }
}
