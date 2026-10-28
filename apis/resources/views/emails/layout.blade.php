<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{ $title ?? 'Radiant India Foundation' }}</title>
    <style>
        body {
            margin: 0;
            padding: 0;
            background-color: #f7f6f2;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
            color: #4a5265;
            line-height: 1.6;
        }
        .wrapper {
            width: 100%;
            background-color: #f7f6f2;
            padding: 30px 0;
        }
        .container {
            max-width: 600px;
            margin: 0 auto;
            background: #ffffff;
            border-radius: 8px;
            overflow: hidden;
            box-shadow: 0 2px 8px rgba(11, 27, 58, 0.06);
            border: 1px solid #e4e2dc;
        }
        .header {
            background-color: #0b1b3a;
            padding: 28px 32px;
            text-align: center;
        }
        .header h1 {
            color: #ffffff;
            font-size: 22px;
            margin: 0 0 6px 0;
            font-weight: 700;
            letter-spacing: -0.01em;
        }
        .header p {
            color: #e0c179;
            font-size: 12px;
            margin: 0;
            text-transform: uppercase;
            letter-spacing: 0.08em;
            font-weight: 600;
        }
        .gold-bar {
            height: 3px;
            background: #b98a2e;
        }
        .content {
            padding: 32px;
        }
        .card {
            background-color: #fbf7ee;
            border: 1px solid #e0c179;
            border-radius: 6px;
            padding: 20px;
            margin: 20px 0;
        }
        .receipt-row {
            display: flex;
            justify-content: space-between;
            padding: 8px 0;
            border-bottom: 1px solid #e4e2dc;
            font-size: 14px;
        }
        .receipt-row:last-child {
            border-bottom: none;
        }
        .receipt-label {
            color: #6c757d;
        }
        .receipt-value {
            color: #0b1b3a;
            font-weight: 600;
        }
        .btn {
            display: inline-block;
            background-color: #0b1b3a;
            color: #ffffff !important;
            text-decoration: none;
            padding: 12px 28px;
            border-radius: 6px;
            font-weight: 600;
            font-size: 14px;
            margin: 18px 0;
        }
        .btn-gold {
            background-color: #b98a2e;
        }
        .footer {
            background-color: #f7f6f2;
            padding: 24px 32px;
            text-align: center;
            font-size: 12px;
            color: #7d8492;
            border-top: 1px solid #e4e2dc;
        }
        .footer p {
            margin: 4px 0;
        }
        .footer a {
            color: #b98a2e;
            text-decoration: none;
        }
    </style>
</head>
<body>
    <div class="wrapper">
        <div class="container">
            <div class="header">
                @php
                    $logoPath = public_path('images/logo.png');
                    if (isset($message) && is_object($message) && method_exists($message, 'embed') && file_exists($logoPath)) {
                        $logoSrc = $message->embed($logoPath);
                    } else {
                        $logoSrc = env('FRONTEND_URL', 'https://areezsoftware.com/ngo') . '/images/logo.png';
                    }
                @endphp
                <table role="presentation" border="0" cellpadding="0" cellspacing="0" style="margin: 0 auto 16px auto;">
                    <tr>
                        <td align="center" style="background-color: #ffffff; border-radius: 16px; padding: 10px 14px; border: 2px solid #e0c179; box-shadow: 0 4px 14px rgba(0,0,0,0.25);">
                            <img src="{{ $logoSrc }}" alt="Radiant India Foundation" width="60" height="60" style="display: block; width: 60px; height: 60px; max-width: 60px; max-height: 60px; object-fit: contain; margin: 0 auto; border: 0;" />
                        </td>
                    </tr>
                </table>
                <h1>Radiant India Foundation</h1>
                <p>Charitable Trust &amp; Welfare Society &bull; Darbhanga, Bihar</p>
            </div>
            <div class="gold-bar"></div>

            <div class="content">
                @yield('content')
            </div>

            <div class="footer">
                <p><strong>Radiant India Foundation Charitable Trust</strong></p>
                <p>Near Collectorate, Laheriasarai, Darbhanga, Bihar 846001</p>
                <p>Reg: IV-1402/2014 &bull; Darpan: BR/2014/0000000 &bull; Section 12A Certified</p>
                <p>Official computer-generated receipt issued for every contribution.</p>
                <p style="margin-top: 10px;">
                    <a href="mailto:hello@radiantfoundation.org">hello@radiantfoundation.org</a> | 
                    <a href="https://areezsoftware.com/ngo/">Official Website</a>
                </p>
            </div>
        </div>
    </div>
</body>
</html>
