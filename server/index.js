import express from 'express';
import nodemailer from 'nodemailer';
import cors from 'cors';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Gmail configuration
const GMAIL_USER = process.env.GMAIL_USER || 'imalkadinal48@gmail.com';
const GMAIL_APP_PASSWORD = process.env.GMAIL_APP_PASSWORD || 'zbaj aiyf mbix loec';

// Supabase client
const supabaseUrl = process.env.REACT_APP_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Nodemailer transporter
const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 587,
  secure: false,
  auth: {
    user: GMAIL_USER,
    pass: GMAIL_APP_PASSWORD,
  },
});

// Test email connection
transporter.verify((error, success) => {
  if (error) {
    console.error('❌ Email connection failed:', error);
  } else {
    console.log('✅ Email service ready — Gmail connected successfully');
  }
});

// ─── HTML EMAIL TEMPLATES ─────────────────────────────────────────────────────

const emailWrapper = (content) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>AquaFlow</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { background-color: #f0f4f8; font-family: 'Inter', Arial, sans-serif; }
    .email-bg { background: linear-gradient(135deg, #e0f2fe 0%, #f0f9ff 50%, #e8f5e9 100%); padding: 40px 16px; min-height: 100vh; }
    .email-card { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 24px; overflow: hidden; box-shadow: 0 20px 60px rgba(0,0,0,0.12); }
    .email-header { background: linear-gradient(135deg, #0369a1 0%, #0284c7 50%, #0ea5e9 100%); padding: 40px 40px 32px; text-align: center; position: relative; overflow: hidden; }
    .email-header::before { content: ''; position: absolute; top: -50px; right: -50px; width: 200px; height: 200px; background: rgba(255,255,255,0.08); border-radius: 50%; }
    .email-header::after { content: ''; position: absolute; bottom: -60px; left: -40px; width: 180px; height: 180px; background: rgba(255,255,255,0.06); border-radius: 50%; }
    .logo-badge { display: inline-flex; align-items: center; gap: 10px; background: rgba(255,255,255,0.15); backdrop-filter: blur(10px); border: 1px solid rgba(255,255,255,0.25); border-radius: 50px; padding: 8px 20px 8px 8px; margin-bottom: 24px; }
    .logo-icon { width: 36px; height: 36px; background: #ffffff; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; font-size: 18px; }
    .logo-text { color: #ffffff; font-size: 16px; font-weight: 700; letter-spacing: -0.3px; }
    .header-title { color: #ffffff; font-size: 26px; font-weight: 800; letter-spacing: -0.5px; line-height: 1.2; position: relative; z-index: 1; }
    .header-subtitle { color: rgba(255,255,255,0.8); font-size: 14px; font-weight: 500; margin-top: 8px; position: relative; z-index: 1; }
    .email-body { padding: 40px; }
    .greeting { font-size: 18px; font-weight: 700; color: #0f172a; margin-bottom: 12px; }
    .intro-text { font-size: 15px; color: #475569; line-height: 1.7; margin-bottom: 28px; }
    .divider { height: 1px; background: linear-gradient(90deg, transparent, #e2e8f0, transparent); margin: 28px 0; }
    .email-footer { background: #f8fafc; border-top: 1px solid #e2e8f0; padding: 28px 40px; text-align: center; }
    .footer-logo { font-size: 14px; font-weight: 700; color: #0284c7; margin-bottom: 8px; }
    .footer-text { font-size: 12px; color: #94a3b8; line-height: 1.6; }
    .footer-links { margin-top: 12px; }
    .footer-links a { color: #0284c7; text-decoration: none; font-size: 12px; font-weight: 600; margin: 0 8px; }
  </style>
</head>
<body>
  <div class="email-bg">
    <div class="email-card">
      <div class="email-header">
        <div class="logo-badge">
          <div class="logo-icon">💧</div>
          <span class="logo-text">AquaFlow</span>
        </div>
        <div class="header-title">AquaFlow Delivery</div>
        <div class="header-subtitle">Pure Water, Delivered to Your Door</div>
      </div>
      <div class="email-body">
        ${content}
      </div>
      <div class="email-footer">
        <div class="footer-logo">💧 AquaFlow Delivery Service</div>
        <div class="footer-text">
          Thank you for trusting AquaFlow for your water delivery needs.<br/>
          This is an automated email — please do not reply directly.
        </div>
        <div class="footer-links">
          <a href="#">Customer Portal</a>
          <a href="#">Contact Support</a>
          <a href="#">Unsubscribe</a>
        </div>
      </div>
    </div>
  </div>
</body>
</html>
`;

const paymentConfirmationHTML = (customerName, amount, paymentId) => emailWrapper(`
  <div class="greeting">Dear ${customerName},</div>
  <p class="intro-text">
    We are writing to formally confirm that we have successfully received your payment. Your account has been updated accordingly, and your balance is now cleared.
  </p>

  <div style="background: linear-gradient(135deg, #ecfdf5, #d1fae5); border: 1px solid #6ee7b7; border-radius: 16px; padding: 28px; margin-bottom: 24px;">
    <div style="text-align: center; margin-bottom: 20px;">
      <div style="width: 56px; height: 56px; background: #10b981; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; margin-bottom: 12px;">
        <span style="font-size: 24px;">✅</span>
      </div>
      <div style="font-size: 13px; font-weight: 600; color: #065f46; text-transform: uppercase; letter-spacing: 1px;">Payment Confirmed</div>
    </div>
    <table style="width: 100%; border-collapse: collapse;">
      <tr>
        <td style="padding: 10px 0; border-bottom: 1px solid #a7f3d0; font-size: 14px; color: #047857; font-weight: 600;">Amount Paid</td>
        <td style="padding: 10px 0; border-bottom: 1px solid #a7f3d0; text-align: right; font-size: 18px; font-weight: 800; color: #065f46;">LKR ${parseFloat(amount).toFixed(2)}</td>
      </tr>
      <tr>
        <td style="padding: 10px 0; font-size: 13px; color: #047857; font-weight: 500;">Payment Reference</td>
        <td style="padding: 10px 0; text-align: right; font-size: 13px; font-weight: 700; color: #065f46; font-family: monospace;">${paymentId}</td>
      </tr>
    </table>
  </div>

  <p style="font-size: 14px; color: #64748b; line-height: 1.7; margin-bottom: 24px;">
    You can log in to your <strong>AquaFlow customer dashboard</strong> anytime to view your full payment history, download invoices, and track your deliveries.
  </p>

  <div style="text-align: center; margin-bottom: 8px;">
    <a href="#" style="display: inline-block; background: linear-gradient(135deg, #0284c7, #0369a1); color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 12px; font-size: 15px; font-weight: 700; letter-spacing: -0.2px;">View My Dashboard →</a>
  </div>

  <div class="divider"></div>
  <p style="font-size: 13px; color: #94a3b8; text-align: center;">Payment processed on ${new Date().toLocaleDateString('en-LK', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
`);

const monthlyReportHTML = (customerName, monthName, year, report) => {
  const items = report.report_data?.items || [];
  const itemRows = items.map(item => `
    <tr>
      <td style="padding: 12px 16px; font-size: 14px; color: #334155; font-weight: 600;">${item.product_name}</td>
      <td style="padding: 12px 16px; text-align: center; font-size: 14px; color: #64748b;">${item.quantity} btl</td>
      <td style="padding: 12px 16px; text-align: right; font-size: 14px; color: #64748b;">LKR ${parseFloat(item.unit_price).toFixed(2)}</td>
      <td style="padding: 12px 16px; text-align: right; font-size: 14px; font-weight: 700; color: #0f172a;">LKR ${parseFloat(item.total_price).toFixed(2)}</td>
    </tr>
  `).join('');

  const isPaid = report.payment_status === 'paid';
  const statusColor = isPaid ? '#10b981' : '#f59e0b';
  const statusBg = isPaid ? '#ecfdf5' : '#fffbeb';
  const statusBorder = isPaid ? '#6ee7b7' : '#fcd34d';
  const statusText = isPaid ? 'PAID' : 'PAYMENT DUE';

  return emailWrapper(`
  <div class="greeting">Dear ${customerName},</div>
  <p class="intro-text">
    Please find below your monthly water delivery statement for <strong>${monthName} ${year}</strong> for your review.
  </p>

  <div style="background: linear-gradient(135deg, #eff6ff, #dbeafe); border: 1px solid #93c5fd; border-radius: 16px; padding: 24px; margin-bottom: 24px;">
    <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 20px;">
      <div style="width: 44px; height: 44px; background: #0284c7; border-radius: 12px; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
        <span style="font-size: 20px;">📋</span>
      </div>
      <div>
        <div style="font-size: 16px; font-weight: 800; color: #1e3a5f;">Monthly Invoice</div>
        <div style="font-size: 13px; color: #3b82f6; font-weight: 600;">${monthName} ${year}</div>
      </div>
      <div style="margin-left: auto; background: ${statusBg}; border: 1.5px solid ${statusBorder}; border-radius: 50px; padding: 6px 16px;">
        <span style="font-size: 12px; font-weight: 800; color: ${statusColor}; letter-spacing: 0.5px;">${statusText}</span>
      </div>
    </div>
    <table style="width: 100%; border-collapse: collapse;">
      <tr>
        <td style="padding: 10px 0; border-bottom: 1px solid #bfdbfe; font-size: 14px; color: #1d4ed8; font-weight: 600;">Bottles Delivered</td>
        <td style="padding: 10px 0; border-bottom: 1px solid #bfdbfe; text-align: right; font-size: 16px; font-weight: 800; color: #1e40af;">${report.total_bottles_purchased}</td>
      </tr>
      <tr>
        <td style="padding: 10px 0; border-bottom: 1px solid #bfdbfe; font-size: 14px; color: #1d4ed8; font-weight: 600;">Empty Bottles Returned</td>
        <td style="padding: 10px 0; border-bottom: 1px solid #bfdbfe; text-align: right; font-size: 16px; font-weight: 700; color: #1e40af;">${report.total_empty_bottles_returned}</td>
      </tr>
      <tr>
        <td style="padding: 10px 0; font-size: 15px; color: #1e3a5f; font-weight: 800;">Total Amount Due</td>
        <td style="padding: 10px 0; text-align: right; font-size: 22px; font-weight: 800; color: #1e3a5f;">LKR ${parseFloat(report.total_amount_due).toFixed(2)}</td>
      </tr>
    </table>
  </div>

  ${items.length > 0 ? `
  <div style="margin-bottom: 24px;">
    <div style="font-size: 14px; font-weight: 700; color: #0f172a; margin-bottom: 12px; text-transform: uppercase; letter-spacing: 0.5px;">📦 Delivery Breakdown</div>
    <div style="border-radius: 12px; overflow: hidden; border: 1px solid #e2e8f0;">
      <table style="width: 100%; border-collapse: collapse;">
        <thead>
          <tr style="background: #f8fafc;">
            <th style="padding: 10px 16px; text-align: left; font-size: 11px; font-weight: 700; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.5px;">Product</th>
            <th style="padding: 10px 16px; text-align: center; font-size: 11px; font-weight: 700; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.5px;">Qty</th>
            <th style="padding: 10px 16px; text-align: right; font-size: 11px; font-weight: 700; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.5px;">Unit Price</th>
            <th style="padding: 10px 16px; text-align: right; font-size: 11px; font-weight: 700; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.5px;">Total</th>
          </tr>
        </thead>
        <tbody>
          ${itemRows}
        </tbody>
      </table>
    </div>
  </div>
  ` : ''}

  ${!isPaid ? `
  <div style="background: linear-gradient(135deg, #fff7ed, #ffedd5); border: 1.5px solid #fdba74; border-radius: 14px; padding: 20px; margin-bottom: 24px; text-align: center;">
    <div style="font-size: 16px; font-weight: 800; color: #c2410c; margin-bottom: 8px;">⏰ Payment Reminder</div>
    <p style="font-size: 14px; color: #9a3412; margin-bottom: 16px; line-height: 1.6;">
      Your balance of <strong>LKR ${parseFloat(report.total_amount_due).toFixed(2)}</strong> is due. Please log in to make a payment or contact your delivery agent.
    </p>
    <a href="https://aquaflow-v3.vercel.app/dashboard" style="display: inline-block; background: linear-gradient(135deg, #ea580c, #c2410c); color: #ffffff; text-decoration: none; padding: 12px 28px; border-radius: 10px; font-size: 14px; font-weight: 700;">Pay Now →</a>
  </div>
  ` : `
  <div style="background: linear-gradient(135deg, #ecfdf5, #d1fae5); border: 1px solid #6ee7b7; border-radius: 14px; padding: 20px; margin-bottom: 24px; text-align: center;">
    <div style="font-size: 16px; font-weight: 800; color: #065f46;">✅ All Paid — Thank You!</div>
    <p style="font-size: 14px; color: #047857; margin-top: 8px;">Your account is fully settled for ${monthName} ${year}. See you next month!</p>
  </div>
  `}

  <div style="text-align: center;">
    <a href="https://aquaflow-v3.vercel.app/dashboard" style="display: inline-block; background: linear-gradient(135deg, #0284c7, #0369a1); color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 12px; font-size: 15px; font-weight: 700;">View Full Report →</a>
  </div>
`);
};

const broadcastHTML = (customerName, subject, message) => emailWrapper(`
  <div class="greeting">Dear ${customerName},</div>
  <p class="intro-text">Please be advised of the following update from the AquaFlow administration.</p>

  <div style="background: linear-gradient(135deg, #fafafa, #f1f5f9); border: 1px solid #e2e8f0; border-left: 4px solid #0284c7; border-radius: 12px; padding: 28px; margin-bottom: 28px;">
    <div style="font-size: 11px; font-weight: 700; color: #0284c7; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 12px;">📣 Message from AquaFlow</div>
    <div style="font-size: 14px; color: #334155; line-height: 1.8; white-space: pre-wrap;">${message}</div>
  </div>

  <div style="text-align: center; margin-bottom: 8px;">
    <a href="https://aquaflow-v3.vercel.app/dashboard" style="display: inline-block; background: linear-gradient(135deg, #0284c7, #0369a1); color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 12px; font-size: 15px; font-weight: 700;">Visit My Dashboard →</a>
  </div>

  <div class="divider"></div>
  <p style="font-size: 13px; color: #94a3b8; text-align: center;">Sent by AquaFlow Administration on ${new Date().toLocaleDateString('en-LK', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
`);

// ─── PAYMENT CONFIRMATION EMAIL ────────────────────────────────────────────────
app.post('/api/send-payment-confirmation', async (req, res) => {
  try {
    const { customerId, paymentId, amount } = req.body;

    if (!customerId || !paymentId || !amount) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Fetch customer profile
    const { data: customer, error: custError } = await supabase
      .from('profiles')
      .select('full_name')
      .eq('id', customerId)
      .single();

    if (custError || !customer) {
      return res.status(400).json({ error: 'Customer not found' });
    }

    // Get customer email from auth
    const { data: { user }, error: userError } = await supabase.auth.admin.getUserById(customerId);
    const customerEmail = user?.email;

    if (!customerEmail) {
      return res.status(400).json({ error: 'Customer email not found' });
    }

    const customerName = customer.full_name || 'Customer';

    await transporter.sendMail({
      from: `"AquaFlow Delivery" <${GMAIL_USER}>`,
      to: customerEmail,
      subject: `✅ Payment Confirmed — LKR ${parseFloat(amount).toFixed(2)} | AquaFlow`,
      html: paymentConfirmationHTML(customerName, amount, paymentId),
    });

    // Log to email_logs
    await supabase.from('email_logs').insert({
      customer_id: customerId,
      type: 'payment_confirmation',
      reference_id: paymentId,
      status: 'sent',
    });

    res.json({ success: true, message: 'Payment confirmation email sent' });
  } catch (error) {
    console.error('Payment email error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ─── CUSTOM BROADCAST EMAIL ────────────────────────────────────────────────────
app.post('/api/send-broadcast', async (req, res) => {
  try {
    const { userId, customerIds, subject, message } = req.body;

    if (!customerIds?.length || !subject || !message) {
      return res.status(400).json({ error: 'Missing required fields (customerIds, subject, message)' });
    }

    console.log('Broadcasting to', customerIds.length, 'customers');

    let sentCount = 0;
    const failed = [];

    for (const customerId of customerIds) {
      try {
        const { data: customer } = await supabase
          .from('profiles')
          .select('id, full_name')
          .eq('id', customerId)
          .single();

        const customerName = customer?.full_name || 'Valued Customer';

        const { data: { user }, error: authErr } = await supabase.auth.admin.getUserById(customerId);
        const customerEmail = user?.email;

        if (!customerEmail) {
          failed.push({ name: customerName, id: customerId, reason: 'No email address found' });
          console.warn('❌ No email found for customer:', customerId, customerName);
          continue;
        }

        await transporter.sendMail({
          from: `"AquaFlow Delivery" <${GMAIL_USER}>`,
          to: customerEmail,
          subject: `📣 ${subject} | AquaFlow`,
          html: broadcastHTML(customerName, subject, message),
        });

        sentCount++;
        console.log('✅ Email sent to:', customerEmail, '(' + customerName + ')');
      } catch (err) {
        console.error('❌ Error sending to customer', customerId, ':', err.message);
        failed.push({ id: customerId, reason: err.message });
      }
    }

    res.json({
      message: `Sent to ${sentCount} of ${customerIds.length} customer(s).`,
      sentCount,
      failed,
    });
  } catch (error) {
    console.error('Broadcast email error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ─── MONTHLY REPORT EMAIL ──────────────────────────────────────────────────────
app.post('/api/send-monthly-report', async (req, res) => {
  try {
    const { reportId } = req.body;

    if (!reportId) {
      return res.status(400).json({ error: 'Missing reportId' });
    }

    // Fetch report
    const { data: report, error: repError } = await supabase
      .from('monthly_reports')
      .select('*, profiles(full_name)')
      .eq('id', reportId)
      .single();

    if (repError || !report) {
      return res.status(400).json({ error: 'Report not found' });
    }

    // Get customer email
    const { data: { user } } = await supabase.auth.admin.getUserById(report.customer_id);
    const customerEmail = user?.email;

    if (!customerEmail) {
      return res.status(400).json({ error: 'Customer email not found' });
    }

    const MONTH_NAMES = ['January','February','March','April','May','June','July','August','September','October','November','December'];
    const monthName = MONTH_NAMES[report.month - 1] || `Month ${report.month}`;
    const customerName = report.profiles?.full_name || 'Valued Customer';
    const isPaid = report.payment_status === 'paid';

    await transporter.sendMail({
      from: `"AquaFlow Delivery" <${GMAIL_USER}>`,
      to: customerEmail,
      subject: `📋 ${isPaid ? '✅' : '⏳'} AquaFlow Invoice — ${monthName} ${report.year} | ${isPaid ? 'PAID' : 'PAYMENT DUE'}`,
      html: monthlyReportHTML(customerName, monthName, report.year, report),
    });

    // Update email_sent flag on the report
    await supabase
      .from('monthly_reports')
      .update({ email_sent: true, email_sent_at: new Date().toISOString() })
      .eq('id', reportId);

    // Log to email_logs
    await supabase.from('email_logs').insert({
      customer_id: report.customer_id,
      type: 'monthly_report',
      reference_id: report.id,
      status: 'sent',
    });

    res.json({ success: true, message: 'Monthly report email sent' });
  } catch (error) {
    console.error('Report email error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'AquaFlow server is running', gmail: GMAIL_USER });
});

app.listen(PORT, () => {
  console.log(`🚀 AquaFlow email server running on http://localhost:${PORT}`);
  console.log(`📧 Gmail account: ${GMAIL_USER}`);
});
