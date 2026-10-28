@extends('emails.layout')

@section('content')
    <div style="text-align: center; margin-bottom: 24px;">
        <span style="display: inline-block; background-color: #fbf7ee; color: #8a6416; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; padding: 6px 14px; border-radius: 9999px; border: 1px solid #e0c179;">
            Official Donor Confirmation
        </span>
        <h2 style="color: #0b1b3a; margin-top: 12px; margin-bottom: 6px; font-size: 24px; font-weight: 800; letter-spacing: -0.02em;">
            Welcome to Radiant NGO!
        </h2>
        <p style="font-size: 16px; color: #10b981; font-weight: 700; margin: 0;">
            ✓ Your Official Account Has Been Created
        </p>
    </div>

    <p style="font-size: 15px; color: #4a5265; line-height: 1.6;">
        Namaste <strong>{{ $donor->name ?: 'Valued Supporter' }}</strong>,
    </p>

    <p style="font-size: 15px; color: #4a5265; line-height: 1.6;">
        Thank you for choosing to support <strong>Radiant India Foundation</strong>. Your official donor account has been successfully initialized and securely registered with your email address:
    </p>

    <div style="background-color: #ffffff; border: 2px dashed #0b1b3a; border-radius: 10px; padding: 14px 20px; text-align: center; margin: 20px 0;">
        <span style="font-size: 11px; text-transform: uppercase; color: #8a6416; font-weight: 700; letter-spacing: 0.05em; display: block;">Registered Email Account</span>
        <strong style="color: #0b1b3a; font-size: 18px; font-family: monospace; letter-spacing: 0.02em;">{{ $donor->email }}</strong>
    </div>

    <div style="background: linear-gradient(135deg, #fbf7ee 0%, #fff9ec 100%); border: 1px solid #e0c179; border-radius: 12px; padding: 24px; margin: 26px 0; box-shadow: 0 4px 12px rgba(185,138,46,0.08);">
        <h3 style="color: #8a6416; margin-top: 0; font-size: 16px; font-weight: 800; display: flex; align-items: center; gap: 8px;">
            <span>✨</span> Next Time: Log In to Your Account for Easy Access
        </h3>
        <p style="font-size: 14px; color: #4a5265; margin: 10px 0; line-height: 1.6;">
            Next time you return to the portal, you can log in directly at any time to:
        </p>
        <table style="width: 100%; border-collapse: collapse; margin-top: 14px;">
            <tr>
                <td style="padding: 8px 0; vertical-align: top; width: 28px; font-size: 18px;">📊</td>
                <td style="padding: 8px 0; vertical-align: top; font-size: 14px; color: #374151; line-height: 1.5;">
                    <strong style="color: #0b1b3a;">Tracking Your Donations:</strong> Monitor live verified status, past payment history, and see real-time updates on children and families helped in Bihar.
                </td>
            </tr>
            <tr>
                <td style="padding: 8px 0; vertical-align: top; width: 28px; font-size: 18px;">📄</td>
                <td style="padding: 8px 0; vertical-align: top; font-size: 14px; color: #374151; line-height: 1.5;">
                    <strong style="color: #0b1b3a;">Downloading Donation Receipts:</strong> Instant 1-click download of official donation receipts and certificates with unique serial numbers.
                </td>
            </tr>
            <tr>
                <td style="padding: 8px 0; vertical-align: top; width: 28px; font-size: 18px;">⚡</td>
                <td style="padding: 8px 0; vertical-align: top; font-size: 14px; color: #374151; line-height: 1.5;">
                    <strong style="color: #0b1b3a;">Instant Giving:</strong> Your personal details, PAN, and contact information will auto-fill securely without having to re-enter them.
                </td>
            </tr>
        </table>
    </div>

    <div style="text-align: center; margin: 32px 0 24px 0;">
        <a href="{{ $loginUrl }}" style="display: inline-block; background: linear-gradient(135deg, #0b1b3a 0%, #173264 100%); color: #ffffff !important; text-decoration: none; padding: 15px 36px; border-radius: 9999px; font-weight: 700; font-size: 15px; letter-spacing: 0.02em; box-shadow: 0 4px 16px rgba(11,27,58,0.3);">
            Access Your Donor Account &rarr;
        </a>
        <p style="font-size: 12px; color: #6b7280; margin-top: 10px;">
            Direct link: <a href="{{ $loginUrl }}" style="color: #8a6416; text-decoration: underline;">{{ $loginUrl }}</a>
        </p>
    </div>

    <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin-top: 24px;">
        <p style="margin: 0; font-size: 12px; color: #64748b; line-height: 1.5;">
            🔒 <strong>Passwordless Security:</strong> To keep your giving hassle-free and completely secure, you don't need to remember passwords. Simply enter your email and log in instantly with a 6-digit secure code (OTP).
        </p>
    </div>

    <p style="font-size: 14px; color: #4a5265; margin-top: 30px; line-height: 1.6;">
        With gratitude and warm regards,<br>
        <strong style="color: #0b1b3a; font-size: 15px;">Board of Trustees &amp; Mission Team</strong><br>
        Radiant India Foundation<br>
        <span style="font-size: 12px; color: #8a6416; font-weight: 600;">Section 12A Certified Non-Profit · Darbhanga, Bihar</span>
    </p>
@endsection
