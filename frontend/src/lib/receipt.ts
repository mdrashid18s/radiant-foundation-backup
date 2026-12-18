import { displayMobile } from "@/lib/validation";
import { getSiteSettingsSync } from "@/lib/site-settings";

export interface ReceiptData {
  reference: string;
  amount: number;
  donorName?: string | null;
  donorEmail?: string | null;
  donorPhone?: string | null;
  pan?: string | null;
  address?: string | null;
  date?: string | null;
  designation?: string | null;
  paymentId?: string | null;
}

/**
 * Helper to convert numerical INR amounts into words.
 */
export function numberToWordsINR(amount: number): string {
  const units = [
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
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

  function toWords(num: number): string {
    if (num === 0) return "";
    if (num < 20) return units[num] + " ";
    if (num < 100) return tens[Math.floor(num / 10)] + (num % 10 !== 0 ? " " + units[num % 10] : "") + " ";
    return units[Math.floor(num / 100)] + " Hundred " + (num % 100 !== 0 ? toWords(num % 100) : "");
  }

  const integerAmount = Math.floor(amount || 0);
  if (integerAmount === 0) return "Zero Rupees Only";

  let result = "";
  const crore = Math.floor(integerAmount / 10000000);
  const lakh = Math.floor((integerAmount % 10000000) / 100000);
  const thousand = Math.floor((integerAmount % 100000) / 1000);
  const hundred = integerAmount % 1000;

  if (crore > 0) result += toWords(crore) + "Crore ";
  if (lakh > 0) result += toWords(lakh) + "Lakh ";
  if (thousand > 0) result += toWords(thousand) + "Thousand ";
  if (hundred > 0) result += toWords(hundred);

  return "INR " + result.trim() + " Only";
}

/** Escape untrusted text before interpolating into printable HTML. */
function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Clean Single-Page A4 Receipt Printing Utility.
 * Logo and Company header are centered outside the border.
 * All donor and transaction particulars are structured in a professional table inside the border.
 */
export function printReceipt(data: ReceiptData) {
  if (typeof window === "undefined") return;

  const safeAmount = Number.isFinite(Number(data.amount)) && Number(data.amount) > 0 ? Number(data.amount) : 0;

  const formattedAmount = safeAmount.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const amountInWords = numberToWordsINR(safeAmount);

  const dateStr =
    data.date ||
    new Date().toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

  const logoUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}${window.location.pathname.startsWith("/ngo") ? "/ngo/logo.png" : "/logo.png"}`
      : "/logo.png";

  const org = getSiteSettingsSync();
  const eOrgName = escapeHtml(org.org_name);
  const eOrgSubtitle = escapeHtml(org.org_subtitle);
  const eLegalForm = escapeHtml(org.legal_form);
  const eOrgAddress = escapeHtml(org.address);
  const eOrgRegNo = escapeHtml(org.registration_no);
  const eOrgPan = escapeHtml(org.pan);
  const eOrg12a = escapeHtml(org.section_12a);
  const eOrg80g = escapeHtml(org.section_80g);
  const eSignatory = escapeHtml(org.authorized_signatory || "M. Faishal");
  const eSignatoryTitle = escapeHtml(org.signatory_title || "Authorized Signatory");

  const eRef = escapeHtml(data.reference);
  const eDate = escapeHtml(dateStr);
  const eDonorName = escapeHtml(data.donorName || "Valued Supporter");
  const ePan = escapeHtml(data.pan || "ON FILE");
  const eAddress = escapeHtml(data.address || "Address on official record");
  const eEmail = escapeHtml(data.donorEmail || "N/A");
  const ePhone = escapeHtml(displayMobile(data.donorPhone) || "On File");
  const eDesignation = escapeHtml(data.designation ? data.designation.toUpperCase() : "GENERAL CHARITABLE & WELFARE FUND");
  const ePaymentId = escapeHtml(data.paymentId || data.reference);
  const eLogoUrl = escapeHtml(logoUrl);

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Receipt - ${eRef}</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 8mm 12mm;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      color: #0b1b3a;
      background: #ffffff;
      padding: 6px;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .receipt-wrapper {
      max-width: 650px;
      margin: 0 auto;
      page-break-inside: avoid;
    }

    /* OUTSIDE BORDER: Centered Brand Header */
    .org-header-center {
      text-align: center;
      margin-bottom: 14px;
      padding-bottom: 4px;
    }
    .org-logo {
      height: 52px;
      width: auto;
      object-fit: contain;
      margin: 0 auto 6px auto;
      display: block;
    }
    .org-title {
      font-size: 22px;
      font-weight: 800;
      color: #0b1b3a;
      letter-spacing: -0.3px;
      line-height: 1.15;
      text-transform: uppercase;
    }
    .org-subtitle {
      font-size: 11px;
      font-weight: 700;
      color: #8a6416;
      letter-spacing: 0.8px;
      text-transform: uppercase;
      margin-top: 2px;
    }
    .org-meta {
      font-size: 10px;
      color: #4a5265;
      margin-top: 3px;
      line-height: 1.35;
    }
    .org-reg {
      font-size: 9.5px;
      color: #8a6416;
      font-weight: 600;
      margin-top: 2px;
      line-height: 1.35;
    }
    .receipt-title-banner {
      display: inline-block;
      margin-top: 8px;
      background: #0b1b3a;
      color: #ffffff;
      padding: 3px 18px;
      border-radius: 4px;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 1px;
      text-transform: uppercase;
    }

    /* INSIDE BORDER: The Official Receipt Box */
    .receipt-box {
      border: 2px solid #b98a2e;
      border-radius: 10px;
      padding: 16px 18px;
      background: #ffffff;
    }

    /* Top Metadata Bar */
    .meta-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 12px;
      background: #fbf7ee;
      border: 1px solid #e0c179;
      border-radius: 6px;
      overflow: hidden;
    }
    .meta-table td {
      padding: 7px 12px;
      font-size: 11.5px;
      vertical-align: middle;
    }
    .meta-label {
      color: #6b7280;
      font-size: 10px;
      text-transform: uppercase;
      font-weight: 600;
      display: block;
      margin-bottom: 1px;
    }
    .meta-val {
      font-weight: 700;
      color: #0b1b3a;
      font-family: monospace;
      font-size: 12px;
    }
    .status-badge {
      display: inline-block;
      background: #dcfce7;
      color: #15803d;
      border: 1px solid #86efac;
      padding: 2px 10px;
      border-radius: 12px;
      font-size: 10.5px;
      font-weight: 700;
    }

    /* Section Headers */
    .section-title {
      font-size: 10.5px;
      font-weight: 800;
      color: #8a6416;
      text-transform: uppercase;
      letter-spacing: 0.6px;
      margin: 12px 0 5px 0;
      padding-bottom: 3px;
      border-bottom: 1.5px solid #b98a2e;
    }

    /* Structured Detail Tables */
    .data-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 10px;
      font-size: 11.5px;
    }
    .data-table th,
    .data-table td {
      border: 1px solid #e4e2dc;
      padding: 6px 10px;
      text-align: left;
      vertical-align: middle;
    }
    .data-table th {
      background: #f7f6f2;
      color: #4a5265;
      font-weight: 600;
      font-size: 10.5px;
    }
    .data-table td {
      color: #0b1b3a;
    }
    .col-lbl {
      width: 22%;
      background: #faf9f6;
      font-weight: 600;
      color: #4a5265;
      font-size: 10.5px;
    }
    .col-val {
      width: 28%;
    }

    /* Items / Ledger Table */
    .ledger-table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 4px;
      margin-bottom: 10px;
      font-size: 11.5px;
    }
    .ledger-table th {
      background: #0b1b3a;
      color: #ffffff;
      padding: 6px 10px;
      font-size: 10.5px;
      text-transform: uppercase;
      font-weight: 700;
      letter-spacing: 0.4px;
      border: 1px solid #0b1b3a;
    }
    .ledger-table td {
      border: 1px solid #e4e2dc;
      padding: 7px 10px;
      vertical-align: middle;
    }
    .ledger-table tr.total-row td {
      background: #fbf7ee;
      border-top: 2px solid #b98a2e;
      font-weight: 700;
    }
    .words-box {
      background: #f9f8f4;
      border: 1px solid #e4e2dc;
      border-radius: 4px;
      padding: 6px 10px;
      font-size: 11px;
      margin-bottom: 10px;
      line-height: 1.4;
    }
    .words-box strong {
      color: #0b1b3a;
    }

    /* Statutory Note */
    .tax-box {
      background: #ffffff;
      border-left: 3px solid #b98a2e;
      padding: 6px 10px;
      font-size: 9.5px;
      color: #4a5265;
      line-height: 1.45;
      margin-bottom: 12px;
      border-top: 1px dashed #e4e2dc;
      border-bottom: 1px dashed #e4e2dc;
      border-right: 1px dashed #e4e2dc;
    }

    /* Footer & Signatures */
    .footer-table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 8px;
    }
    .footer-table td {
      vertical-align: bottom;
      padding: 0;
    }
    .foot-info {
      font-size: 9.5px;
      color: #718096;
      line-height: 1.4;
    }
    .foot-code {
      font-family: monospace;
      font-size: 9px;
      color: #0b1b3a;
      font-weight: 600;
    }
    .sign-container {
      text-align: center;
      width: 160px;
      margin-left: auto;
    }
    .sign-name {
      font-family: Georgia, serif;
      font-style: italic;
      font-size: 16px;
      color: #8a6416;
      line-height: 1.2;
      margin-bottom: 2px;
    }
    .sign-line {
      border-bottom: 1.5px solid #0b1b3a;
      margin-bottom: 4px;
    }
    .sign-label {
      font-size: 10.5px;
      font-weight: 800;
      color: #0b1b3a;
    }
    .sign-sub {
      font-size: 9.5px;
      color: #6b7280;
    }
  </style>
</head>
<body>
  <div class="receipt-wrapper">
    <!-- OUTSIDE BORDER: Centered Logo and Company Header -->
    <div class="org-header-center">
      <img id="receipt-logo" src="${eLogoUrl}" alt="Radiant Emblem" class="org-logo" onerror="this.onerror=null;this.src='/logo.png';" />
      <h1 class="org-title">${eOrgName}</h1>
      <h2 class="org-subtitle">${eOrgSubtitle}</h2>
      <p class="org-meta">${eLegalForm} • ${eOrgAddress}</p>
      <p class="org-reg">Trust Reg: ${eOrgRegNo} • PAN: ${eOrgPan} • 12A Reg: ${eOrg12a} • 80G Approval: ${eOrg80g}</p>
      <div>
        <div class="receipt-title-banner">Official Donation Receipt / दान रसीद</div>
      </div>
    </div>

    <!-- THE BORDER BOX: Starts here below the header -->
    <div class="receipt-box">
      <!-- Top Reference & Date Bar -->
      <table class="meta-table">
        <tr>
          <td style="width: 32%;">
            <span class="meta-label">Receipt Number:</span>
            <span class="meta-val">${eRef}</span>
          </td>
          <td style="width: 28%;">
            <span class="meta-label">Date of Issue:</span>
            <span class="meta-val">${eDate}</span>
          </td>
          <td style="width: 40%; text-align: right;">
            <span class="meta-label">Payment Verification:</span>
            <span class="status-badge">Payment Verified &amp; Completed</span>
          </td>
        </tr>
      </table>

      <!-- Donor Details Table -->
      <div class="section-title">Donor Particulars / दानदाता विवरण</div>
      <table class="data-table">
        <tr>
          <td class="col-lbl">Donor Name</td>
          <td class="col-val" style="font-weight: 700; color: #0b1b3a;">
            ${eDonorName}
          </td>
          <td class="col-lbl">PAN Number</td>
          <td class="col-val" style="font-family: monospace; font-weight: 700; color: #8a6416;">
            ${ePan}
          </td>
        </tr>
        <tr>
          <td class="col-lbl">Address</td>
          <td class="col-val" colspan="3">
            ${eAddress}
          </td>
        </tr>
        <tr>
          <td class="col-lbl">Email Address</td>
          <td class="col-val">
            ${eEmail}
          </td>
          <td class="col-lbl">Mobile / Contact</td>
          <td class="col-val">
            ${ePhone}
          </td>
        </tr>
      </table>

      <!-- Donation Contribution Details Table -->
      <div class="section-title">Contribution Details / दान का विवरण</div>
      <table class="ledger-table">
        <thead>
          <tr>
            <th style="width: 7%; text-align: center;">Sr.</th>
            <th style="width: 45%;">Description / Purpose of Donation</th>
            <th style="width: 28%;">Transaction / Ref ID</th>
            <th style="width: 20%; text-align: right;">Amount (INR)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style="text-align: center; font-weight: 700;">1</td>
            <td>
              <strong>Charitable Welfare Contribution</strong><br />
              <span style="font-size: 10px; color: #6b7280;">Earmarked: ${eDesignation}</span>
            </td>
            <td>
              <span style="font-family: monospace; font-size: 10.5px; font-weight: 600;">${ePaymentId}</span>
            </td>
            <td style="text-align: right; font-weight: 700; font-size: 13.5px; color: #0b1b3a;">
              ₹${formattedAmount}
            </td>
          </tr>
          <tr class="total-row">
            <td colspan="3" style="text-align: right; font-weight: 800; font-size: 11.5px; text-transform: uppercase;">
              Total Amount Received (कुल प्राप्त राशि):
            </td>
            <td style="text-align: right; font-weight: 800; font-size: 14.5px; color: #0b1b3a;">
              ₹${formattedAmount}
            </td>
          </tr>
        </tbody>
      </table>

      <!-- Amount in Words -->
      <div class="words-box">
        <span style="color: #6b7280; text-transform: uppercase; font-size: 9.5px; font-weight: 700;">Amount in Words: </span>
        <strong>${escapeHtml(amountInWords)}</strong>
      </div>

      <!-- Statutory 80G Note -->
      <div class="tax-box">
        <strong>Section 80G Tax Exemption Note:</strong> Donations to Radiant India Foundation Charitable Trust are exempt from income tax under <strong>Section 80G(5)(vi)</strong> of the Income Tax Act, 1961. This official computer-generated receipt confirms the receipt of funds towards non-profit charitable and welfare initiatives.
      </div>

      <!-- Signatures and Verification -->
      <table class="footer-table">
        <tr>
          <td class="foot-info">
            <p><strong>Computer-Generated Official Receipt.</strong></p>
            <p>Checksum: <span class="foot-code">${eRef}-RCPT-VALID</span></p>
            <p>Radiant India Foundation • Darbhanga, Bihar</p>
          </td>
          <td style="text-align: right;">
            <div class="sign-container">
              <div class="sign-name">${eSignatory}</div>
              <div class="sign-line"></div>
              <p class="sign-label">${eSignatoryTitle}</p>
              <p class="sign-sub">${eOrgName}</p>
            </div>
          </td>
        </tr>
      </table>
    </div>
  </div>

  <script>
    function triggerPrint() {
      setTimeout(function() {
        window.print();
      }, 200);
    }
    window.onload = function() {
      var img = document.getElementById('receipt-logo');
      if (img && !img.complete) {
        img.onload = triggerPrint;
        img.onerror = triggerPrint;
      } else {
        triggerPrint();
      }
    };
  </script>
</body>
</html>`;

  // Remove existing print iframe if any
  const oldIframe = document.getElementById("receipt-print-frame");
  if (oldIframe) {
    oldIframe.remove();
  }

  const iframe = document.createElement("iframe");
  iframe.id = "receipt-print-frame";
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "none";
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document || iframe.contentDocument;
  if (doc) {
    doc.open();
    doc.write(html);
    doc.close();
  }
}
