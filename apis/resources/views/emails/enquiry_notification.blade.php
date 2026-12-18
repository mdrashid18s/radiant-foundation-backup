@extends('emails.layout', ['title' => 'New Portal Inquiry: ' . strtoupper($enquiry->type) . ' — ' . $enquiry->name])

@section('content')
    <div style="background: #fef3c7; border-left: 4px solid #d97706; padding: 12px 16px; border-radius: 4px; margin-bottom: 20px;">
        <strong style="color: #92400e; font-size: 15px;">New Public Inquiry Received</strong>
        <p style="margin: 4px 0 0 0; font-size: 13px; color: #b45309;">A visitor has submitted a message via the Radiant Foundation portal.</p>
    </div>

    <div class="card">
        <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
            <tr style="border-bottom: 1px solid #e4e2dc;">
                <td style="padding: 8px 0; color: #6c757d;">Inquiry Category:</td>
                <td style="padding: 8px 0; font-weight: bold; color: #0b1b3a; text-align: right; text-transform: uppercase;">{{ $enquiry->type }}</td>
            </tr>
            <tr style="border-bottom: 1px solid #e4e2dc;">
                <td style="padding: 8px 0; color: #6c757d;">Sender Name:</td>
                <td style="padding: 8px 0; font-weight: 600; color: #0b1b3a; text-align: right;">{{ $enquiry->name }}</td>
            </tr>
            <tr style="border-bottom: 1px solid #e4e2dc;">
                <td style="padding: 8px 0; color: #6c757d;">Email:</td>
                <td style="padding: 8px 0; color: #0b1b3a; text-align: right;"><a href="mailto:{{ $enquiry->email }}">{{ $enquiry->email }}</a></td>
            </tr>
            <tr style="border-bottom: 1px solid #e4e2dc;">
                <td style="padding: 8px 0; color: #6c757d;">Contact Number:</td>
                <td style="padding: 8px 0; color: #0b1b3a; text-align: right;">{{ \App\Support\PersonRules::displayMobile($enquiry->phone) ?? 'Not provided' }}</td>
            </tr>
            <tr>
                <td colspan="2" style="padding: 12px 0 4px 0; color: #6c757d; font-weight: bold;">Message:</td>
            </tr>
            <tr>
                <td colspan="2" style="padding: 8px; background: #ffffff; border-radius: 4px; border: 1px solid #e4e2dc; color: #0b1b3a; line-height: 1.6;">
                    {{ $enquiry->message }}
                </td>
            </tr>
        </table>
    </div>

    <div style="text-align: center; margin-top: 20px;">
        <a href="{{ config('ngo.admin_url') }}" class="btn" style="background: #0b1b3a; color: white;">
            Open Admin Dashboard
        </a>
    </div>
@endsection
