@extends('emails.layout')

@section('content')
    <h2 style="color: #0b1b3a; margin-top: 0; font-size: 20px; font-weight: 700;">Donor Verification Code</h2>

    <p style="font-size: 15px; color: #4a5265; line-height: 1.6;">
        Hello {{ $donor->name ?: 'Supporter' }},
    </p>

    <p style="font-size: 15px; color: #4a5265; line-height: 1.6;">
        We received a request to verify your donor identity on the <strong>Radiant India Foundation</strong> portal. Please use the verification code below to proceed:
    </p>

    <div style="background: linear-gradient(145deg, #0b1b3a, #16294f); border-radius: 12px; padding: 28px; text-align: center; margin: 26px 0;">
        <span style="display: block; font-size: 12px; text-transform: uppercase; color: #e0c179; letter-spacing: 0.1em; font-weight: 600; margin-bottom: 8px;">
            One-Time Password (OTP)
        </span>
        <span style="font-family: 'Courier New', Courier, monospace; font-size: 38px; font-weight: 800; color: #ffffff; letter-spacing: 0.25em; display: inline-block;">
            {{ $otp }}
        </span>
        <span style="display: block; font-size: 12px; color: rgba(255,255,255,0.7); margin-top: 10px;">
            Valid for the next 10 minutes
        </span>
    </div>

    <p style="font-size: 14px; color: #6c757d; line-height: 1.6;">
        Once verified, you will be instantly logged in to view your donation history, download official donation receipts, or complete your contribution with your pre-filled details.
    </p>

    <p style="font-size: 13px; color: #94a3b8; border-top: 1px solid #e4e2dc; padding-top: 18px; margin-top: 25px;">
        If you did not initiate this request, you can safely ignore this email. Your account remains protected.
    </p>
@endsection
