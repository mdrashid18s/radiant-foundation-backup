@extends('emails.layout', ['title' => 'Admin Alert: New Donation Received — ' . $donation->reference])

@section('content')
    <div style="background: #eef2ff; border-left: 4px solid #4338ca; padding: 12px 16px; border-radius: 4px; margin-bottom: 20px;">
        <strong style="color: #312e81; font-size: 15px;">Executive Alert: Real-Time Donation Received</strong>
        <p style="margin: 4px 0 0 0; font-size: 13px; color: #3730a3;">A new contribution has been completed on the portal via {{ ucfirst($donation->payment_method ?? 'Cashfree') }}.</p>
    </div>

    <div class="card">
        <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
            <tr style="border-bottom: 1px solid #e4e2dc;">
                <td style="padding: 8px 0; color: #6c757d;">Reference No:</td>
                <td style="padding: 8px 0; font-weight: bold; font-family: monospace; color: #0b1b3a; text-align: right;">{{ $donation->reference }}</td>
            </tr>
            <tr style="border-bottom: 1px solid #e4e2dc;">
                <td style="padding: 8px 0; color: #6c757d;">Net Amount:</td>
                <td style="padding: 8px 0; font-weight: bold; font-size: 17px; color: #2f6b4f; text-align: right;">₹{{ number_format($donation->amount, 2) }}</td>
            </tr>
            <tr style="border-bottom: 1px solid #e4e2dc;">
                <td style="padding: 8px 0; color: #6c757d;">Donor Full Name:</td>
                <td style="padding: 8px 0; font-weight: 600; color: #0b1b3a; text-align: right;">{{ $donation->donor_name }}</td>
            </tr>
            <tr style="border-bottom: 1px solid #e4e2dc;">
                <td style="padding: 8px 0; color: #6c757d;">Donor Email:</td>
                <td style="padding: 8px 0; color: #0b1b3a; text-align: right;"><a href="mailto:{{ $donation->donor_email }}">{{ $donation->donor_email }}</a></td>
            </tr>
            <tr style="border-bottom: 1px solid #e4e2dc;">
                <td style="padding: 8px 0; color: #6c757d;">Donor Phone:</td>
                <td style="padding: 8px 0; color: #0b1b3a; text-align: right;">{{ \App\Support\PersonRules::displayMobile($donation->donor_phone) }}</td>
            </tr>
            <tr style="border-bottom: 1px solid #e4e2dc;">
                <td style="padding: 8px 0; color: #6c757d;">Designated Cause:</td>
                <td style="padding: 8px 0; text-transform: capitalize; color: #0b1b3a; text-align: right;">{{ $donation->designation }}</td>
            </tr>
            <tr style="border-bottom: 1px solid #e4e2dc;">
                <td style="padding: 8px 0; color: #6c757d;">Gateway Payment ID:</td>
                <td style="padding: 8px 0; font-family: monospace; color: #0b1b3a; text-align: right;">{{ $donation->transaction_id ?? 'N/A' }}</td>
            </tr>
            <tr style="border-bottom: 1px solid #e4e2dc;">
                <td style="padding: 8px 0; color: #6c757d;">Official Receipt Requested:</td>
                <td style="padding: 8px 0; font-weight: 600; color: #0b1b3a; text-align: right;">{{ $donation->wants_80g ? 'YES' : 'NO' }}</td>
            </tr>
            @if($donation->pan_masked)
            <tr style="border-bottom: 1px solid #e4e2dc;">
                <td style="padding: 8px 0; color: #6c757d;">Masked PAN:</td>
                <td style="padding: 8px 0; font-family: monospace; color: #0b1b3a; text-align: right;">{{ $donation->pan_masked }}</td>
            </tr>
            @endif
            @if($donation->donor_address)
            <tr>
                <td style="padding: 8px 0; color: #6c757d;">Postal Address:</td>
                <td style="padding: 8px 0; color: #0b1b3a; text-align: right;">{{ $donation->donor_address }}</td>
            </tr>
            @endif
        </table>
    </div>

    <div style="text-align: center; margin-top: 24px;">
        <a href="{{ config('ngo.admin_url') }}" class="btn" style="background: #0b1b3a; color: white;">
            Open Admin Command Center
        </a>
    </div>
@endsection
