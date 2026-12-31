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

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function numberToIndianWords(num: number): string {
  const whole = Math.round(Math.abs(num));
  if (whole === 0) return "Rupees Zero Only";

  const ones = [
    "",
    "One",
    "Two",
    "Three",
    "Four",
    "Five",
    "Six",
    "Seven",
    "Eight",
    "Nine",
    "Ten",
    "Eleven",
    "Twelve",
    "Thirteen",
    "Fourteen",
    "Fifteen",
    "Sixteen",
    "Seventeen",
    "Eighteen",
    "Nineteen",
  ];
  const tens = [
    "",
    "",
    "Twenty",
    "Thirty",
    "Forty",
    "Fifty",
    "Sixty",
    "Seventy",
    "Eighty",
    "Ninety",
  ];

  const twoDigits = (n: number): string => {
    if (n === 0) return "";
    if (n < 20) return ones[n] ?? "";
    const tenWord = tens[Math.floor(n / 10)] ?? "";
    const oneWord = n % 10 ? ` ${ones[n % 10] ?? ""}` : "";
    return `${tenWord}${oneWord}`;
  };

  const threeDigits = (n: number): string => {
    const h = Math.floor(n / 100);
    const rem = n % 100;
    return `${h ? `${ones[h] ?? ""} Hundred` : ""}${h && rem ? " " : ""}${twoDigits(rem)}`;
  };

  const crore = Math.floor(whole / 10000000);
  const lakh = Math.floor((whole % 10000000) / 100000);
  const thousand = Math.floor((whole % 100000) / 1000);
  const rest = whole % 1000;

  const parts: string[] = [];
  if (crore) parts.push(`${twoDigits(crore)} Crore`);
  if (lakh) parts.push(`${twoDigits(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigits(thousand)} Thousand`);
  if (rest) parts.push(threeDigits(rest));

  return `Rupees ${parts.join(" ")} Only`;
}

function formatInr(value: number): string {
  return `₹${value.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/**
 * Generate and download a printable A4 Tax Invoice HTML file for a subscription payment.
 */
export function downloadSubscriptionInvoice(data: SubscriptionInvoiceData): void {
  const safeInv = data.invoiceNumber.replace(/[^a-zA-Z0-9_-]/g, "");
  const formattedDate = new Date(data.date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const isPerCentre = data.pricingModel === "Per-Centre";
  const qty = isPerCentre ? Math.max(1, data.centresCount ?? 1) : 1;
  const qtyLabel = isPerCentre ? `${qty} Centre${qty === 1 ? "" : "s"}` : "1 Organisation";
  const pricingLabel = isPerCentre ? `Per-Centre (${qtyLabel})` : "Flat Rate";

  // Total Paid is GST-inclusive (18% = 9% CGST + 9% SGST)
  const grandTotal = Number(data.amount) || 0;
  const taxableValue = Math.round((grandTotal / 1.18) * 100) / 100;
  const totalTax = Math.round((grandTotal - taxableValue) * 100) / 100;
  const cgst = Math.round((totalTax / 2) * 100) / 100;
  const sgst = Math.round((totalTax - cgst) * 100) / 100;
  const unitRate = Math.round((taxableValue / qty) * 100) / 100;

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Tax Invoice ${escapeHtml(safeInv)} - PUCdesk</title>
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      background: #f1f5f9;
      color: #0f172a;
      margin: 0;
      padding: 28px 16px;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .actions {
      max-width: 820px;
      margin: 0 auto 14px;
      display: flex;
      justify-content: flex-end;
    }
    .print-btn {
      background: #104d45;
      color: #ffffff;
      border: none;
      border-radius: 8px;
      padding: 10px 18px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
    }
    .print-btn:hover { background: #0c3c36; }
    .sheet {
      max-width: 820px;
      margin: 0 auto;
      background: #ffffff;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 36px 40px;
    }
    .top-bar {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 2px solid #104d45;
      padding-bottom: 20px;
      gap: 20px;
    }
    .brand { font-size: 24px; font-weight: 800; color: #104d45; letter-spacing: -0.02em; }
    .sub-muted { font-size: 12px; color: #475569; line-height: 1.5; margin-top: 4px; }
    .doc-title { text-align: right; }
    .doc-title h1 { margin: 0; font-size: 20px; font-weight: 800; letter-spacing: 0.04em; color: #0f172a; }
    .copy-tag {
      display: inline-block;
      margin-top: 6px;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.06em;
      color: #104d45;
      border: 1px solid #104d45;
      padding: 2px 8px;
      border-radius: 4px;
    }
    .meta-grid {
      display: grid;
      grid-template-columns: 1.2fr 1fr;
      gap: 24px;
      margin-top: 22px;
      padding: 16px 18px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
    }
    .section-label {
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #64748b;
      margin-bottom: 6px;
    }
    .bill-name { font-size: 15px; font-weight: 700; color: #0f172a; }
    .meta-table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
    .meta-table td { padding: 3px 0; }
    .meta-table td:first-child { color: #64748b; }
    .meta-table td:last-child { text-align: right; font-weight: 600; color: #0f172a; }
    .status-pill {
      display: inline-block;
      background: #dcfce7;
      color: #166534;
      font-size: 11px;
      font-weight: 700;
      padding: 2px 9px;
      border-radius: 999px;
    }
    .items-table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 24px;
      border: 1px solid #cbd5e1;
    }
    .items-table th {
      background: #104d45;
      color: #ffffff;
      font-size: 11.5px;
      font-weight: 600;
      text-align: left;
      padding: 10px 10px;
      border-right: 1px solid #1b6359;
    }
    .items-table th:last-child { border-right: none; text-align: right; }
    .items-table td {
      padding: 12px 10px;
      font-size: 12.5px;
      border-top: 1px solid #e2e8f0;
      border-right: 1px solid #e2e8f0;
      vertical-align: top;
    }
    .items-table td:last-child { border-right: none; text-align: right; }
    .num { text-align: right; white-space: nowrap; }
    .summary-row {
      display: grid;
      grid-template-columns: 1.2fr 1fr;
      gap: 24px;
      margin-top: 20px;
      align-items: start;
    }
    .words-box {
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      padding: 12px 14px;
      background: #f8fafc;
      font-size: 12.5px;
    }
    .totals-table { width: 100%; border-collapse: collapse; font-size: 13px; }
    .totals-table td { padding: 6px 8px; border-bottom: 1px solid #f1f5f9; }
    .totals-table td:first-child { color: #475569; }
    .totals-table td:last-child { text-align: right; font-weight: 600; }
    .totals-table tr.grand td {
      border-top: 2px solid #104d45;
      border-bottom: 2px solid #104d45;
      background: #f0fdf4;
      color: #104d45;
      font-size: 15px;
      font-weight: 800;
      padding: 10px 8px;
    }
    .footer {
      margin-top: 32px;
      padding-top: 16px;
      border-top: 1px dashed #cbd5e1;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      font-size: 11.5px;
      color: #64748b;
      gap: 16px;
    }
    .sign-box { text-align: right; color: #0f172a; }
    @media print {
      body { background: #ffffff; padding: 0; }
      .actions { display: none; }
      .sheet { border: none; border-radius: 0; padding: 16px; max-width: 100%; }
    }
  </style>
</head>
<body>
  <div class="actions">
    <button class="print-btn" onclick="window.print()">Print / Save as PDF</button>
  </div>

  <div class="sheet">
    <div class="top-bar">
      <div>
        <div class="brand">PUCdesk</div>
        <div class="sub-muted">
          PUC Testing Centre &amp; Insurance CRM Platform<br />
          Kerala, India &bull; Support: support@polcrm.in
        </div>
      </div>
      <div class="doc-title">
        <h1>TAX INVOICE</h1>
        <span class="copy-tag">ORIGINAL FOR RECIPIENT</span>
      </div>
    </div>

    <div class="meta-grid">
      <div>
        <div class="section-label">Billed To</div>
        <div class="bill-name">${escapeHtml(data.organisationName)}</div>
        <div class="sub-muted">
          ${data.organisationCode ? `Organisation Code: ${escapeHtml(data.organisationCode)}<br />` : ""}
          ${data.ownerName ? `Contact: ${escapeHtml(data.ownerName)}${data.ownerPhone ? ` (${escapeHtml(data.ownerPhone)})` : ""}<br />` : ""}
          Place of Supply: Kerala (32)
        </div>
      </div>
      <div>
        <div class="section-label">Invoice Details</div>
        <table class="meta-table">
          <tr><td>Invoice No:</td><td>${escapeHtml(safeInv)}</td></tr>
          <tr><td>Invoice Date:</td><td>${escapeHtml(formattedDate)}</td></tr>
          <tr><td>Payment Ref:</td><td>${escapeHtml(data.reference)}</td></tr>
          <tr><td>Billing Cycle:</td><td>${escapeHtml(data.billingCycle)}</td></tr>
          <tr><td>Status:</td><td><span class="status-pill">${escapeHtml(data.status)}</span></td></tr>
        </table>
      </div>
    </div>

    <table class="items-table">
      <thead>
        <tr>
          <th style="width:36px;">#</th>
          <th>Description &amp; SAC</th>
          <th>Qty / Units</th>
          <th class="num">Rate</th>
          <th class="num">Taxable Value</th>
          <th class="num">GST (18%)</th>
          <th class="num">Total</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>1</td>
          <td>
            <strong>${escapeHtml(data.planName)}</strong> — ${escapeHtml(data.billingCycle)} Subscription<br />
            <span class="sub-muted">SAC: 998314 &bull; ${escapeHtml(pricingLabel)}</span>
          </td>
          <td>${escapeHtml(qtyLabel)}</td>
          <td class="num">${formatInr(unitRate)}</td>
          <td class="num">${formatInr(taxableValue)}</td>
          <td class="num">${formatInr(totalTax)}</td>
          <td class="num"><strong>${formatInr(grandTotal)}</strong></td>
        </tr>
      </tbody>
    </table>

    <div class="summary-row">
      <div class="words-box">
        <div class="section-label">Total Amount in Words</div>
        <strong>${escapeHtml(numberToIndianWords(grandTotal))}</strong>
        <div class="sub-muted" style="margin-top:8px;">
          Tax Payable on Reverse Charge: No<br />
          Note: Subscription fee is inclusive of 18% GST (9% CGST + 9% SGST).
        </div>
      </div>
      <table class="totals-table">
        <tr><td>Taxable Value</td><td>${formatInr(taxableValue)}</td></tr>
        <tr><td>CGST @ 9%</td><td>${formatInr(cgst)}</td></tr>
        <tr><td>SGST @ 9%</td><td>${formatInr(sgst)}</td></tr>
        <tr class="grand"><td>Total Paid (INR)</td><td>${formatInr(grandTotal)}</td></tr>
      </table>
    </div>

    <div class="footer">
      <div>
        <strong>Terms &amp; Declaration</strong><br />
        This is a computer-generated Tax Invoice and does not require a physical signature.
      </div>
      <div class="sign-box">
        For <strong>PUCdesk</strong><br />
        <span style="font-size:11px;color:#64748b;">Authorised Signatory</span>
      </div>
    </div>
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
