export interface EmailTemplateOutput {
  subject: string;
  html: string;
  text: string;
}

function wrapEmailLayout(title: string, bodyHtml: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f8fafc;font-family:Arial,Helvetica,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
          <tr>
            <td style="background:#0f172a;color:#ffffff;padding:20px 24px;font-size:18px;font-weight:700;">
              Electrical Ecommerce
            </td>
          </tr>
          <tr>
            <td style="padding:24px;font-size:14px;line-height:1.6;color:#334155;">
              <h2 style="margin:0 0 12px;font-size:18px;color:#0f172a;">${escapeHtml(title)}</h2>
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="background:#f1f5f9;padding:16px 24px;font-size:12px;color:#64748b;">
              This is an automated transactional message from Electrical Ecommerce. Please do not reply directly unless requested.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatInr(amount: number): string {
  return `INR ${Number(amount).toFixed(2)}`;
}

export const emailTemplates = {
  registration(params: { name: string }): EmailTemplateOutput {
    const title = "Welcome to Electrical Ecommerce";
    const safeName = escapeHtml(params.name || "Customer");
    const html = wrapEmailLayout(
      title,
      `<p>Hi ${safeName},</p>
       <p>Your account has been created successfully. You can now browse our electrical components, save items to your wishlist, and track your orders.</p>`,
    );
    const text = `Hi ${params.name || "Customer"},\n\nYour Electrical Ecommerce account has been created successfully.`;
    return { subject: title, html, text };
  },

  orderConfirmation(params: {
    customerName: string;
    orderNumber: string;
    totalAmount: number;
    paymentMethod: string;
  }): EmailTemplateOutput {
    const title = `Order Confirmed: ${params.orderNumber}`;
    const html = wrapEmailLayout(
      title,
      `<p>Hi ${escapeHtml(params.customerName)},</p>
       <p>Thank you for your order <strong>${escapeHtml(params.orderNumber)}</strong>.</p>
       <p><strong>Total:</strong> ${formatInr(params.totalAmount)}<br/>
       <strong>Payment Method:</strong> ${escapeHtml(params.paymentMethod)}</p>
       <p>We will notify you once your order is packed and shipped.</p>`,
    );
    const text = `Hi ${params.customerName},\n\nThank you for your order ${params.orderNumber}.\nTotal: ${formatInr(params.totalAmount)}\nPayment Method: ${params.paymentMethod}`;
    return { subject: title, html, text };
  },

  paymentSuccess(params: {
    customerName: string;
    orderNumber: string;
    amount: number;
    paymentId?: string;
  }): EmailTemplateOutput {
    const title = `Payment Received for Order ${params.orderNumber}`;
    const refLine = params.paymentId
      ? `<p><strong>Payment Reference:</strong> ${escapeHtml(params.paymentId)}</p>`
      : "";
    const html = wrapEmailLayout(
      title,
      `<p>Hi ${escapeHtml(params.customerName)},</p>
       <p>We have received your payment of <strong>${formatInr(params.amount)}</strong> for order <strong>${escapeHtml(params.orderNumber)}</strong>.</p>
       ${refLine}`,
    );
    const text = `Hi ${params.customerName},\n\nWe have received your payment of ${formatInr(params.amount)} for order ${params.orderNumber}.${params.paymentId ? `\nPayment Reference: ${params.paymentId}` : ""}`;
    return { subject: title, html, text };
  },

  paymentFailure(params: {
    customerName: string;
    orderNumber: string;
    reason?: string;
  }): EmailTemplateOutput {
    const title = `Payment Failed for Order ${params.orderNumber}`;
    const reasonText = params.reason ? `Reason: ${params.reason}` : "Please retry payment from your order page.";
    const html = wrapEmailLayout(
      title,
      `<p>Hi ${escapeHtml(params.customerName)},</p>
       <p>Your payment attempt for order <strong>${escapeHtml(params.orderNumber)}</strong> could not be completed.</p>
       <p>${escapeHtml(reasonText)}</p>`,
    );
    const text = `Hi ${params.customerName},\n\nYour payment attempt for order ${params.orderNumber} failed.\n${reasonText}`;
    return { subject: title, html, text };
  },

  orderShipped(params: {
    customerName: string;
    orderNumber: string;
    courierName?: string;
    awbCode?: string;
    trackingUrl?: string;
  }): EmailTemplateOutput {
    const title = `Order ${params.orderNumber} Has Shipped`;
    const html = wrapEmailLayout(
      title,
      `<p>Hi ${escapeHtml(params.customerName)},</p>
       <p>Great news! Your order <strong>${escapeHtml(params.orderNumber)}</strong> has been dispatched.</p>
       ${params.courierName ? `<p><strong>Courier:</strong> ${escapeHtml(params.courierName)}</p>` : ""}
       ${params.awbCode ? `<p><strong>AWB / Tracking Number:</strong> ${escapeHtml(params.awbCode)}</p>` : ""}
       ${params.trackingUrl ? `<p><a href="${escapeHtml(params.trackingUrl)}">Track Shipment</a></p>` : ""}`,
    );
    const text = `Hi ${params.customerName},\n\nYour order ${params.orderNumber} has shipped.${params.courierName ? `\nCourier: ${params.courierName}` : ""}${params.awbCode ? `\nAWB: ${params.awbCode}` : ""}`;
    return { subject: title, html, text };
  },

  deliveryUpdate(params: {
    customerName: string;
    orderNumber: string;
    status: string;
  }): EmailTemplateOutput {
    const title = `Delivery Update for Order ${params.orderNumber}: ${params.status}`;
    const html = wrapEmailLayout(
      title,
      `<p>Hi ${escapeHtml(params.customerName)},</p>
       <p>Your order <strong>${escapeHtml(params.orderNumber)}</strong> status is now <strong>${escapeHtml(params.status)}</strong>.</p>`,
    );
    const text = `Hi ${params.customerName},\n\nYour order ${params.orderNumber} status is now ${params.status}.`;
    return { subject: title, html, text };
  },

  orderCancelled(params: {
    customerName: string;
    orderNumber: string;
    reason?: string;
  }): EmailTemplateOutput {
    const title = `Order ${params.orderNumber} Cancelled`;
    const html = wrapEmailLayout(
      title,
      `<p>Hi ${escapeHtml(params.customerName)},</p>
       <p>Your order <strong>${escapeHtml(params.orderNumber)}</strong> has been cancelled.</p>
       ${params.reason ? `<p><strong>Reason:</strong> ${escapeHtml(params.reason)}</p>` : ""}`,
    );
    const text = `Hi ${params.customerName},\n\nYour order ${params.orderNumber} has been cancelled.${params.reason ? `\nReason: ${params.reason}` : ""}`;
    return { subject: title, html, text };
  },

  returnStatus(params: {
    customerName: string;
    orderNumber: string;
    status: string;
    notes?: string;
  }): EmailTemplateOutput {
    const title = `Return Update for Order ${params.orderNumber}: ${params.status}`;
    const html = wrapEmailLayout(
      title,
      `<p>Hi ${escapeHtml(params.customerName)},</p>
       <p>Your return request for order <strong>${escapeHtml(params.orderNumber)}</strong> has been updated to <strong>${escapeHtml(params.status)}</strong>.</p>
       ${params.notes ? `<p><strong>Notes:</strong> ${escapeHtml(params.notes)}</p>` : ""}`,
    );
    const text = `Hi ${params.customerName},\n\nYour return request for order ${params.orderNumber} is now ${params.status}.${params.notes ? `\nNotes: ${params.notes}` : ""}`;
    return { subject: title, html, text };
  },

  refundStatus(params: {
    customerName: string;
    orderNumber: string;
    amount: number;
    status: string;
  }): EmailTemplateOutput {
    const title = `Refund ${params.status} for Order ${params.orderNumber}`;
    const html = wrapEmailLayout(
      title,
      `<p>Hi ${escapeHtml(params.customerName)},</p>
       <p>Your refund of <strong>${formatInr(params.amount)}</strong> for order <strong>${escapeHtml(params.orderNumber)}</strong> is currently <strong>${escapeHtml(params.status)}</strong>.</p>`,
    );
    const text = `Hi ${params.customerName},\n\nYour refund of ${formatInr(params.amount)} for order ${params.orderNumber} is ${params.status}.`;
    return { subject: title, html, text };
  },
};
