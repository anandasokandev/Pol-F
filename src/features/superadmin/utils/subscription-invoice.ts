export interface SubscriptionInvoiceData {
  invoiceNumber: string;
  date: string;
  organisationName: string;
  organisationCode?: string;
  ownerName?: string;
  ownerPhone?: string;
  planName: string;
  billingCycle: string;
  pricingModel?: "Flat" | "Per-Centre" | string;
  centresCount?: number;
  amount: number;
  reference: string;
  status: string;
}

/**
 * Generate and download a clean printable HTML invoice for a subscription payment.
 */
export function downloadSubscriptionInvoice(data: SubscriptionInvoiceData): void {
  const safeInv = data.invoiceNumber.replace(/[^a-zA-Z0-9_-]/g, "");
  const formattedDate = new Date(data.date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const pricingNote =
    data.pricingModel === "Per-Centre"
      ? `Per-Centre (${Math.max(1, data.centresCount ?? 1)} centre${Math.max(1, data.centresCount ?? 1) === 1 ? "" : "s"})`
      : "Flat Rate";

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Invoice ${safeInv} - PUCdesk</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #f4f6f6; color: #111827; margin: 0; padding: 32px; }
    .card { max-width: 720px; margin: 0 auto; background: #fff; border: 1px solid #e5e7eb; border-radius: 16px; padding: 32px; }
    .row { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; }
    .brand { font-size: 22px; font-weight: 800; color: #104d45; }
    .badge { display: inline-block; background: #e5f9d4; color: #166534; font-size: 12px; font-weight: 700; padding: 4px 12px; border-radius: 999px; }
    h1 { margin: 4px 0 0; font-size: 24px; }
    .muted { color: #6b7280; font-size: 13px; }
    table { width: 100%; border-collapse: collapse; margin-top: 24px; }
    th { text-align: left; font-size: 12px; color: #6b7280; border-bottom: 1px solid #e5e7eb; padding: 10px 8px; }
    td { padding: 14px 8px; border-bottom: 1px solid #f3f4f6; font-size: 14px; }
    .total { font-size: 18px; font-weight: 800; color: #104d45; text-align: right; margin-top: 20px; }
    .footer { margin-top: 32px; font-size: 12px; color: #6b7280; text-align: center; }
  </style>
</head>
<body>
  <div class="card">
    <div class="row">
      <div>
        <div class="brand">PUCdesk</div>
        <div class="muted">Subscription Payment Invoice</div>
      </div>
      <div style="text-align:right">
        <span class="badge">${data.status}</span>
        <div style="margin-top:8px;font-weight:700;">${safeInv}</div>
        <div class="muted">Date: ${formattedDate}</div>
      </div>
    </div>

    <div class="row" style="margin-top:24px;padding-top:20px;border-top:1px solid #f3f4f6;">
      <div>
        <div class="muted">Billed To</div>
        <div style="font-weight:700;margin-top:4px;">${data.organisationName}</div>
        ${data.organisationCode ? `<div class="muted">Code: ${data.organisationCode}</div>` : ""}
        ${data.ownerName ? `<div class="muted">Owner: ${data.ownerName}${data.ownerPhone ? ` (${data.ownerPhone})` : ""}</div>` : ""}
      </div>
      <div style="text-align:right">
        <div class="muted">Payment Reference</div>
        <div style="font-weight:600;margin-top:4px;">${data.reference}</div>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th>Description</th>
          <th>Billing Cycle</th>
          <th>Pricing Model</th>
          <th style="text-align:right">Amount</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>${data.planName}</strong> Subscription</td>
          <td>${data.billingCycle}</td>
          <td>${pricingNote}</td>
          <td style="text-align:right"><strong>₹${data.amount.toLocaleString("en-IN")}</strong></td>
        </tr>
      </tbody>
    </table>

    <div class="total">Total Paid: ₹${data.amount.toLocaleString("en-IN")}</div>
    <div class="footer">Thank you for subscribing to PUCdesk. This is a system-generated invoice.</div>
  </div>
</body>
</html>`;

  const blob = new Blob([html], { type: "text/html;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `PUCdesk-Invoice-${safeInv}.html`;
  link.click();
  URL.revokeObjectURL(url);
}
