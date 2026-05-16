<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Invoice {{ $order['displayOrderId'] ?? '' }} — SecurLed</title>
    <style>
        * { box-sizing: border-box; }
        body { font-family: ui-sans-serif, system-ui, sans-serif; background: #f5f5f5; color: #111827; margin: 0; padding: 2rem; }
        .card { max-width: 640px; margin: 0 auto; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 12px; padding: 2rem; }
        h1 { font-size: 1.25rem; margin: 0 0 0.25rem; color: #1e40af; }
        .muted { color: #6b7280; font-size: 0.875rem; }
        table { width: 100%; border-collapse: collapse; margin-top: 1.5rem; font-size: 0.875rem; }
        th, td { text-align: left; padding: 0.5rem 0; border-bottom: 1px solid #e5e7eb; }
        th { color: #6b7280; font-weight: 600; text-transform: uppercase; font-size: 0.65rem; letter-spacing: 0.08em; }
        .totals { margin-top: 1.5rem; text-align: right; }
        .totals div { margin: 0.25rem 0; }
        .accent { color: #2563eb; }
        @media print { body { background: #fff; color: #000; } .card { border-color: #ccc; } }
    </style>
</head>
<body>
    <div class="card">
        <h1>SecurLed</h1>
        <p class="muted">Invoice {{ $order['displayOrderId'] ?? '' }}</p>
        <p class="muted">Date: {{ isset($order['placedAt']) ? \Carbon\Carbon::parse($order['placedAt'])->toFormattedDateString() : '—' }}</p>

        @php($c = $order['customer'] ?? [])
        <p style="margin-top:1.5rem;"><strong>{{ $c['fullName'] ?? '' }}</strong><br>
        <span class="muted">{{ $c['email'] ?? '' }}</span></p>

        <table>
            <thead>
                <tr>
                    <th>Item</th>
                    <th>Qty</th>
                    <th>Unit</th>
                    <th>Line</th>
                </tr>
            </thead>
            <tbody>
                @foreach($order['lines'] ?? [] as $line)
                    <tr>
                        <td>{{ $line['name'] ?? '' }}</td>
                        <td>{{ $line['quantity'] ?? 1 }}</td>
                        <td>${{ number_format((float)($line['unitPrice'] ?? 0), 2) }}</td>
                        <td>${{ number_format((float)($line['unitPrice'] ?? 0) * (int)($line['quantity'] ?? 1), 2) }}</td>
                    </tr>
                @endforeach
            </tbody>
        </table>

        <div class="totals">
            <div>Subtotal: ${{ number_format((float)($order['subtotal'] ?? 0), 2) }}</div>
            <div>Tax: ${{ number_format((float)($order['tax'] ?? 0), 2) }}</div>
            <div>Shipping: ${{ number_format((float)($order['shipping'] ?? 0), 2) }}</div>
            <div class="accent" style="font-size:1.1rem;font-weight:700;margin-top:0.5rem;">Total: ${{ number_format((float)($order['total'] ?? 0), 2) }}</div>
        </div>

        <p class="muted" style="margin-top:2rem;font-size:0.75rem;">Use your browser Print dialog → Save as PDF for a PDF copy.</p>
    </div>
</body>
</html>
