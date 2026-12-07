import { FullStoreSnapshot } from './firestoreSync';

export const DEFAULT_GMAIL_BACKUP_EMAIL = 'abdulkadir65724@gmail.com';

const EMAIL_PATTERN = /^[^\s@<>()[\]\\.,;:\s@"]+@(?:[a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}$/;

export function isValidBackupEmail(email: string): boolean {
  const cleaned = email.trim();
  return cleaned.length <= 200 && !/[\r\n]/.test(cleaned) && EMAIL_PATTERN.test(cleaned);
}

function escapeHtml(raw: unknown): string {
  const str = raw == null ? '' : String(raw);
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeHeaderValue(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

function utf8ToBase64(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function utf8ToBase64Url(input: string): string {
  return utf8ToBase64(input)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function encodeSubjectHeader(subject: string): string {
  const clean = sanitizeHeaderValue(subject);
  return `=?UTF-8?B?${utf8ToBase64(clean)}?=`;
}

function wrapBase64(b64: string, lineLength = 76): string {
  const lines: string[] = [];
  for (let i = 0; i < b64.length; i += lineLength) {
    lines.push(b64.slice(i, i + lineLength));
  }
  return lines.join('\r\n');
}

function formatCurrency(amount: number, symbol: string): string {
  const num = Number.isFinite(amount) ? amount : 0;
  const formatted = Math.abs(num).toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  return num < 0 ? `-${symbol}${formatted}` : `${symbol}${formatted}`;
}

function buildBackupHtmlReport(
  snapshot: FullStoreSnapshot,
  reason: string,
  timestampIso: string
): string {
  const cur = escapeHtml(snapshot.settings.currencySymbol || '৳');
  const totalSalesRev = snapshot.sales.reduce((sum, s) => sum + (s.grandTotal || 0), 0);
  const totalCustomerDue = snapshot.customers.reduce((sum, c) => sum + (c.dueAmount || 0), 0);
  const totalPurchases = snapshot.purchases.reduce((sum, p) => sum + (p.totalAmount || 0), 0);
  const totalSupplierDue = snapshot.suppliers.reduce((sum, s) => sum + (s.dueAmount || 0), 0);
  const totalExpenses = snapshot.expenses.reduce((sum, e) => sum + (e.amount || 0), 0);
  const totalStockUnits = snapshot.products.reduce((sum, p) => sum + (p.stock || 0), 0);
  const totalStockCost = snapshot.products.reduce(
    (sum, p) => sum + (p.stock || 0) * (p.buyingPrice || 0),
    0
  );

  const recentSalesRows = snapshot.sales
    .slice(0, 20)
    .map(
      (s) => `
      <tr>
        <td style="padding:6px 8px;border:1px solid #e2e8f0;font-family:monospace;">${escapeHtml(s.invoiceNo)}</td>
        <td style="padding:6px 8px;border:1px solid #e2e8f0;">${escapeHtml(s.customerName)}<br><small style="color:#64748b;">${escapeHtml(s.customerPhone)}</small></td>
        <td style="padding:6px 8px;border:1px solid #e2e8f0;text-align:right;font-weight:bold;">${escapeHtml(formatCurrency(s.grandTotal, cur))}</td>
        <td style="padding:6px 8px;border:1px solid #e2e8f0;text-align:right;color:#047857;">${escapeHtml(formatCurrency(s.paidAmount, cur))}</td>
        <td style="padding:6px 8px;border:1px solid #e2e8f0;text-align:right;color:#be123c;">${escapeHtml(formatCurrency(s.dueAmount, cur))}</td>
        <td style="padding:6px 8px;border:1px solid #e2e8f0;">${escapeHtml(new Date(s.date).toLocaleDateString())}</td>
      </tr>`
    )
    .join('');

  const dueCustomersRows = snapshot.customers
    .filter((c) => (c.dueAmount || 0) > 0.01)
    .slice(0, 25)
    .map(
      (c) => `
      <tr>
        <td style="padding:6px 8px;border:1px solid #e2e8f0;">${escapeHtml(c.name)}</td>
        <td style="padding:6px 8px;border:1px solid #e2e8f0;">${escapeHtml(c.phone)}</td>
        <td style="padding:6px 8px;border:1px solid #e2e8f0;text-align:right;font-weight:bold;color:#be123c;">${escapeHtml(formatCurrency(c.dueAmount, cur))}</td>
      </tr>`
    )
    .join('');

  const dueSuppliersRows = snapshot.suppliers
    .filter((s) => (s.dueAmount || 0) > 0.01)
    .slice(0, 25)
    .map(
      (s) => `
      <tr>
        <td style="padding:6px 8px;border:1px solid #e2e8f0;">${escapeHtml(s.name)}</td>
        <td style="padding:6px 8px;border:1px solid #e2e8f0;">${escapeHtml(s.phone)}</td>
        <td style="padding:6px 8px;border:1px solid #e2e8f0;text-align:right;font-weight:bold;color:#b45309;">${escapeHtml(formatCurrency(s.dueAmount, cur))}</td>
      </tr>`
    )
    .join('');

  const stockRows = snapshot.products
    .slice(0, 40)
    .map(
      (p) => `
      <tr>
        <td style="padding:6px 8px;border:1px solid #e2e8f0;">${escapeHtml(p.name)}</td>
        <td style="padding:6px 8px;border:1px solid #e2e8f0;font-family:monospace;">${escapeHtml(p.sku)}</td>
        <td style="padding:6px 8px;border:1px solid #e2e8f0;text-align:center;font-weight:bold;">${escapeHtml(p.stock)}</td>
        <td style="padding:6px 8px;border:1px solid #e2e8f0;text-align:right;">${escapeHtml(formatCurrency(p.buyingPrice, cur))}</td>
        <td style="padding:6px 8px;border:1px solid #e2e8f0;text-align:right;">${escapeHtml(formatCurrency(p.sellingPrice, cur))}</td>
      </tr>`
    )
    .join('');

  return `
  <div style="font-family:Arial,Helvetica,sans-serif;color:#0f172a;max-width:760px;margin:0 auto;padding:16px;background:#ffffff;">
    <div style="background:#0f172a;color:#ffffff;padding:18px 20px;border-radius:10px;">
      <h1 style="margin:0;font-size:20px;">${escapeHtml(snapshot.settings.shopName)} — Full Data Backup</h1>
      <p style="margin:6px 0 0;font-size:12px;color:#cbd5e1;">
        Phone: ${escapeHtml(snapshot.settings.phone)} | Email: ${escapeHtml(snapshot.settings.email)}<br>
        Address: ${escapeHtml(snapshot.settings.address)}<br>
        Backup Trigger: <strong>${escapeHtml(reason)}</strong> | Time: ${escapeHtml(new Date(timestampIso).toLocaleString())}
      </p>
    </div>

    <table style="width:100%;border-collapse:collapse;margin-top:16px;font-size:13px;">
      <tr>
        <td style="padding:10px;border:1px solid #e2e8f0;background:#f8fafc;"><strong>Total Sales (${snapshot.sales.length})</strong><br>${escapeHtml(formatCurrency(totalSalesRev, cur))}</td>
        <td style="padding:10px;border:1px solid #e2e8f0;background:#f8fafc;"><strong>Customer Dues (${snapshot.customers.length})</strong><br>${escapeHtml(formatCurrency(totalCustomerDue, cur))}</td>
        <td style="padding:10px;border:1px solid #e2e8f0;background:#f8fafc;"><strong>Purchases (${snapshot.purchases.length})</strong><br>${escapeHtml(formatCurrency(totalPurchases, cur))}</td>
      </tr>
      <tr>
        <td style="padding:10px;border:1px solid #e2e8f0;background:#f8fafc;"><strong>Supplier Payables (${snapshot.suppliers.length})</strong><br>${escapeHtml(formatCurrency(totalSupplierDue, cur))}</td>
        <td style="padding:10px;border:1px solid #e2e8f0;background:#f8fafc;"><strong>Inventory (${snapshot.products.length} SKUs / ${totalStockUnits} pcs)</strong><br>Cost: ${escapeHtml(formatCurrency(totalStockCost, cur))}</td>
        <td style="padding:10px;border:1px solid #e2e8f0;background:#f8fafc;"><strong>Expenses (${snapshot.expenses.length}) &amp; Quotations (${snapshot.quotations.length})</strong><br>${escapeHtml(formatCurrency(totalExpenses, cur))}</td>
      </tr>
    </table>

    <div style="margin-top:16px;padding:12px;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:8px;font-size:12px;color:#065f46;">
      <strong>Complete Restore File Attached (.json):</strong> To restore 100% of your invoices, stock, serials, ledgers, expenses, and quotations on any device or new link, download the attached <code>.json</code> file and upload it in <strong>Settings &rarr; Restore Backup (JSON)</strong>.
    </div>

    ${
      recentSalesRows
        ? `<h2 style="font-size:15px;margin:20px 0 8px;">Recent Sales Invoices (Latest ${Math.min(20, snapshot.sales.length)})</h2>
           <table style="width:100%;border-collapse:collapse;font-size:12px;">
             <thead>
               <tr style="background:#f1f5f9;">
                 <th style="padding:6px 8px;border:1px solid #e2e8f0;text-align:left;">Invoice #</th>
                 <th style="padding:6px 8px;border:1px solid #e2e8f0;text-align:left;">Customer</th>
                 <th style="padding:6px 8px;border:1px solid #e2e8f0;text-align:right;">Total</th>
                 <th style="padding:6px 8px;border:1px solid #e2e8f0;text-align:right;">Paid</th>
                 <th style="padding:6px 8px;border:1px solid #e2e8f0;text-align:right;">Due</th>
                 <th style="padding:6px 8px;border:1px solid #e2e8f0;text-align:left;">Date</th>
               </tr>
             </thead>
             <tbody>${recentSalesRows}</tbody>
           </table>`
        : ''
    }

    ${
      dueCustomersRows
        ? `<h2 style="font-size:15px;margin:20px 0 8px;">Customer Receivable Dues</h2>
           <table style="width:100%;border-collapse:collapse;font-size:12px;">
             <thead>
               <tr style="background:#f1f5f9;">
                 <th style="padding:6px 8px;border:1px solid #e2e8f0;text-align:left;">Customer</th>
                 <th style="padding:6px 8px;border:1px solid #e2e8f0;text-align:left;">Phone</th>
                 <th style="padding:6px 8px;border:1px solid #e2e8f0;text-align:right;">Due Amount</th>
               </tr>
             </thead>
             <tbody>${dueCustomersRows}</tbody>
           </table>`
        : ''
    }

    ${
      dueSuppliersRows
        ? `<h2 style="font-size:15px;margin:20px 0 8px;">Supplier Payable Dues</h2>
           <table style="width:100%;border-collapse:collapse;font-size:12px;">
             <thead>
               <tr style="background:#f1f5f9;">
                 <th style="padding:6px 8px;border:1px solid #e2e8f0;text-align:left;">Supplier</th>
                 <th style="padding:6px 8px;border:1px solid #e2e8f0;text-align:left;">Phone</th>
                 <th style="padding:6px 8px;border:1px solid #e2e8f0;text-align:right;">Payable</th>
               </tr>
             </thead>
             <tbody>${dueSuppliersRows}</tbody>
           </table>`
        : ''
    }

    ${
      stockRows
        ? `<h2 style="font-size:15px;margin:20px 0 8px;">Inventory Snapshot (First ${Math.min(40, snapshot.products.length)} Items)</h2>
           <table style="width:100%;border-collapse:collapse;font-size:12px;">
             <thead>
               <tr style="background:#f1f5f9;">
                 <th style="padding:6px 8px;border:1px solid #e2e8f0;text-align:left;">Product</th>
                 <th style="padding:6px 8px;border:1px solid #e2e8f0;text-align:left;">SKU</th>
                 <th style="padding:6px 8px;border:1px solid #e2e8f0;text-align:center;">Stock</th>
                 <th style="padding:6px 8px;border:1px solid #e2e8f0;text-align:right;">Buy Price</th>
                 <th style="padding:6px 8px;border:1px solid #e2e8f0;text-align:right;">Sell Price</th>
               </tr>
             </thead>
             <tbody>${stockRows}</tbody>
           </table>`
        : ''
    }
  </div>`;
}

export class GmailAuthExpiredError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GmailAuthExpiredError';
  }
}

export async function sendStoreBackupViaGmail(params: {
  accessToken: string;
  toEmail: string;
  snapshot: FullStoreSnapshot;
  jsonBackupString: string;
  reason: string;
}): Promise<{ messageId: string; sentAt: string }> {
  const toEmail = sanitizeHeaderValue(params.toEmail);
  if (!isValidBackupEmail(toEmail)) {
    throw new Error('Please provide a valid recipient Gmail address.');
  }
  if (!params.accessToken) {
    throw new GmailAuthExpiredError('Gmail authorization is required before sending backup.');
  }

  const sentAt = new Date().toISOString();
  const datePart = sentAt.split('T')[0];
  const timePart = new Date(sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const safeShopName = sanitizeHeaderValue(params.snapshot.settings.shopName || 'Store');
  const subject = `[${safeShopName}] Complete Data Backup (${datePart} ${timePart})`;
  const filename = `store_backup_${datePart}.json`;
  const boundary = `rp_backup_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;

  const htmlReport = buildBackupHtmlReport(params.snapshot, params.reason, sentAt);
  const htmlBase64 = wrapBase64(utf8ToBase64(htmlReport));
  const jsonBase64 = wrapBase64(utf8ToBase64(params.jsonBackupString));

  const mimeMessage = [
    `To: ${toEmail}`,
    `Subject: ${encodeSubjectHeader(subject)}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/mixed; boundary="${boundary}"`,
    '',
    `--${boundary}`,
    'Content-Type: text/html; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    htmlBase64,
    '',
    `--${boundary}`,
    `Content-Type: application/json; name="${filename}"`,
    'Content-Transfer-Encoding: base64',
    `Content-Disposition: attachment; filename="${filename}"`,
    '',
    jsonBase64,
    '',
    `--${boundary}--`,
  ].join('\r\n');

  const raw = utf8ToBase64Url(mimeMessage);

  const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${params.accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ raw }),
  });

  if (response.status === 401 || response.status === 403) {
    throw new GmailAuthExpiredError(
      'Gmail session expired or needs permission. Please click "Authorize Gmail" to reconnect and send.'
    );
  }

  if (!response.ok) {
    let detail = `Gmail API error (${response.status})`;
    try {
      const errJson = await response.json();
      if (errJson?.error?.message) {
        detail = errJson.error.message;
      }
    } catch {
      // keep fallback detail
    }
    throw new Error(detail);
  }

  const result = await response.json();
  return {
    messageId: result?.id || '',
    sentAt,
  };
}
