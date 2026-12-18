@extends('emails.layout', ['title' => 'Official Donation Receipt — ' . $donation->reference])

@section('content')
    <h2 style="color: #0b1b3a; margin-top: 0; font-size: 20px;">Dear {{ $donation->donor_name }},</h2>
    
    <p>Thank you deeply for your generous contribution to <strong>Radiant India Foundation</strong>. Your support powers schooling, healthcare, and livelihood programmes across 120 rural villages in Darbhanga district, Bihar.</p>

    <div class="card">
        <div style="font-size: 11px; text-transform: uppercase; color: #8a6416; font-weight: bold; margin-bottom: 12px; letter-spacing: 0.05em;">
            Official Contribution Acknowledgement
        </div>

        <table style="width: 100%; border-collapse: collapse;">
            <tr style="border-bottom: 1px solid #e4e2dc;">
                <td style="padding: 8px 0; color: #6c757d; font-size: 13px;">Donation Reference:</td>
                <td style="padding: 8px 0; color: #0b1b3a; font-weight: bold; font-family: monospace; font-size: 14px; text-align: right;">{{ $donation->reference }}</td>
            </tr>
            <tr style="border-bottom: 1px solid #e4e2dc;">
                <td style="padding: 8px 0; color: #6c757d; font-size: 13px;">Amount Paid:</td>
                <td style="padding: 8px 0; color: #2f6b4f; font-weight: bold; font-size: 16px; text-align: right;">₹{{ number_format($donation->amount, 2) }}</td>
            </tr>
            <tr style="border-bottom: 1px solid #e4e2dc;">
                <td style="padding: 8px 0; color: #6c757d; font-size: 13px;">Programme Designated:</td>
                <td style="padding: 8px 0; color: #0b1b3a; font-weight: 600; font-size: 13px; text-align: right; text-transform: capitalize;">{{ $donation->designation }}</td>
            </tr>
            <tr style="border-bottom: 1px solid #e4e2dc;">
                <td style="padding: 8px 0; color: #6c757d; font-size: 13px;">Payment Status:</td>
                <td style="padding: 8px 0; color: #0b1b3a; font-weight: bold; font-size: 13px; text-align: right;">
                    <span style="background: #d1fae5; color: #065f46; padding: 3px 8px; border-radius: 4px; font-size: 11px;">SUCCESSFUL / VERIFIED</span>
                </td>
            </tr>
            @if($donation->transaction_id)
            <tr style="border-bottom: 1px solid #e4e2dc;">
                <td style="padding: 8px 0; color: #6c757d; font-size: 13px;">Payment Gateway Ref:</td>
                <td style="padding: 8px 0; color: #0b1b3a; font-family: monospace; font-size: 12px; text-align: right;">{{ $donation->transaction_id }}</td>
            </tr>
            @endif
            @if($donation->wants_80g)
            <tr style="border-bottom: 1px solid #e4e2dc;">
                <td style="padding: 8px 0; color: #6c757d; font-size: 13px;">Official Donation Receipt:</td>
                <td style="padding: 8px 0; color: #0b1b3a; font-weight: 600; font-size: 13px; text-align: right;">Generated &amp; Verified</td>
            </tr>
            @if($donation->pan_masked)
            <tr>
                <td style="padding: 8px 0; color: #6c757d; font-size: 13px;">PAN on Record:</td>
                <td style="padding: 8px 0; color: #0b1b3a; font-family: monospace; font-size: 13px; text-align: right;">{{ $donation->pan_masked }}</td>
            </tr>
            @endif
            @endif
        </table>
    </div>

    @if($donation->wants_80g)
    <p style="font-size: 13px; background: #f0fdf4; border: 1px solid #bbf7d0; padding: 12px; border-radius: 6px; color: #166534;">
        <strong>Donation Receipt Note:</strong> Your official donation receipt has been recorded and is ready for download in your donor account. Please preserve this email as payment proof.
    </p>
    @endif

    <p style="font-size: 14px; margin-top: 24px;">If you have any questions or require an audited receipt PDF, reply directly to this email or call us at <strong>{{ config('ngo.phone') }}</strong>.</p>

    <p style="margin-top: 24px; font-size: 14px;">
        With gratitude,<br>
        <strong>Board of Trustees</strong><br>
        Radiant India Foundation
    </p>
@endsection
