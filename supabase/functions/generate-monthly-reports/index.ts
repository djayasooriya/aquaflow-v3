// @ts-nocheck
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.38.4'
import { SmtpClient } from 'https://deno.land/x/smtp@v0.7.0/mod.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const MONTH_NAMES = ['January','February','March','April','May','June','July','August','September','October','November','December']
const GMAIL_FROM  = 'imalkadinal48@gmail.com'

// ─── HTML EMAIL TEMPLATE ─────────────────────────────────────────────────────
function buildInvoiceHtml(opts: {
  customerName: string
  monthName: string
  year: number
  lineItems: { product_name: string; quantity: number; unit_price: number; total_price: number; empty_returned: number }[]
  totalBottles: number
  totalReturned: number
  totalAmountDue: number
  paymentStatus: string
}): string {
  const { customerName, monthName, year, lineItems, totalBottles, totalReturned, totalAmountDue, paymentStatus } = opts

  const fmtLKR = (v: number) => `LKR ${v.toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  const statusColor = paymentStatus === 'paid' ? '#10B981' : '#FF5A5F'
  const statusBg    = paymentStatus === 'paid' ? '#EDFAF4' : '#FFEFEF'

  const itemRows = lineItems.map(item => `
    <tr>
      <td style="padding:12px 16px;border-bottom:1px solid #EEF0F5;font-size:14px;color:#1C1D21;">${item.product_name}</td>
      <td style="padding:12px 16px;border-bottom:1px solid #EEF0F5;font-size:14px;color:#1C1D21;text-align:center;">${item.quantity}</td>
      <td style="padding:12px 16px;border-bottom:1px solid #EEF0F5;font-size:14px;color:#1C1D21;text-align:center;">${item.empty_returned}</td>
      <td style="padding:12px 16px;border-bottom:1px solid #EEF0F5;font-size:14px;color:#8E92BC;text-align:right;">${fmtLKR(item.unit_price)}</td>
      <td style="padding:12px 16px;border-bottom:1px solid #EEF0F5;font-size:14px;font-weight:700;color:#1C1D21;text-align:right;">${fmtLKR(item.total_price)}</td>
    </tr>`).join('')

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1.0"/>
<title>AquaFlow Invoice — ${monthName} ${year}</title>
</head>
<body style="margin:0;padding:0;background:#F0F4F8;font-family:'Helvetica Neue',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#F0F4F8;padding:40px 0;">
    <tr><td align="center">
      <table width="620" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:20px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">

        <!-- Header -->
        <tr>
          <td style="background:linear-gradient(135deg,#1A73E8 0%,#3F8CFF 100%);padding:36px 40px;">
            <table width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td>
                  <div style="font-size:26px;font-weight:800;color:#fff;letter-spacing:-0.5px;">💧 AquaFlow</div>
                  <div style="font-size:13px;color:rgba(255,255,255,0.8);margin-top:4px;">Pure Water Delivery Service</div>
                </td>
                <td align="right">
                  <div style="font-size:13px;color:rgba(255,255,255,0.7);text-transform:uppercase;letter-spacing:1px;">Monthly Invoice</div>
                  <div style="font-size:22px;font-weight:800;color:#fff;margin-top:4px;">${monthName} ${year}</div>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- Greeting -->
        <tr>
          <td style="padding:32px 40px 0;">
            <div style="font-size:18px;font-weight:700;color:#1C1D21;">Hi ${customerName},</div>
            <div style="font-size:14px;color:#8E92BC;margin-top:6px;line-height:1.6;">
              Your monthly water delivery statement for <strong>${monthName} ${year}</strong> is ready.
              Please review your usage details below.
            </div>
          </td>
        </tr>

        <!-- Summary Cards -->
        <tr>
          <td style="padding:24px 40px;">
            <table width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td width="31%" style="background:#EBF3FF;border-radius:14px;padding:18px;text-align:center;">
                  <div style="font-size:11px;color:#3F8CFF;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;">Bottles Delivered</div>
                  <div style="font-size:28px;font-weight:800;color:#1C1D21;margin-top:6px;">${totalBottles}</div>
                </td>
                <td width="6%"></td>
                <td width="31%" style="background:#EDFAF4;border-radius:14px;padding:18px;text-align:center;">
                  <div style="font-size:11px;color:#10B981;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;">Bottles Returned</div>
                  <div style="font-size:28px;font-weight:800;color:#1C1D21;margin-top:6px;">${totalReturned}</div>
                </td>
                <td width="6%"></td>
                <td width="31%" style="background:#FEF3C7;border-radius:14px;padding:18px;text-align:center;">
                  <div style="font-size:11px;color:#F59E0B;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;">Net Balance</div>
                  <div style="font-size:28px;font-weight:800;color:#1C1D21;margin-top:6px;">${totalBottles - totalReturned}</div>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- Line Items Table -->
        <tr>
          <td style="padding:0 40px;">
            <div style="font-size:14px;font-weight:800;color:#1C1D21;margin-bottom:12px;">Order Breakdown</div>
            <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #EEF0F5;border-radius:12px;overflow:hidden;">
              <thead>
                <tr style="background:#F8FAFD;">
                  <th style="padding:11px 16px;text-align:left;font-size:11px;font-weight:700;color:#8E92BC;text-transform:uppercase;letter-spacing:0.5px;">Product</th>
                  <th style="padding:11px 16px;text-align:center;font-size:11px;font-weight:700;color:#8E92BC;text-transform:uppercase;letter-spacing:0.5px;">Qty</th>
                  <th style="padding:11px 16px;text-align:center;font-size:11px;font-weight:700;color:#8E92BC;text-transform:uppercase;letter-spacing:0.5px;">Returned</th>
                  <th style="padding:11px 16px;text-align:right;font-size:11px;font-weight:700;color:#8E92BC;text-transform:uppercase;letter-spacing:0.5px;">Unit Price</th>
                  <th style="padding:11px 16px;text-align:right;font-size:11px;font-weight:700;color:#8E92BC;text-transform:uppercase;letter-spacing:0.5px;">Total</th>
                </tr>
              </thead>
              <tbody>${itemRows}</tbody>
            </table>
          </td>
        </tr>

        <!-- Total Due -->
        <tr>
          <td style="padding:20px 40px;">
            <table width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td>
                  <span style="display:inline-block;padding:6px 14px;border-radius:99px;font-size:12px;font-weight:700;background:${statusBg};color:${statusColor};">
                    ${paymentStatus.toUpperCase()}
                  </span>
                </td>
                <td align="right" style="border-top:2px solid #EEF0F5;padding-top:16px;">
                  <div style="font-size:12px;color:#8E92BC;font-weight:600;text-transform:uppercase;letter-spacing:0.5px;">Total Amount Due</div>
                  <div style="font-size:28px;font-weight:800;color:#FF5A5F;letter-spacing:-0.5px;margin-top:4px;">${fmtLKR(totalAmountDue)}</div>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- CTA -->
        <tr>
          <td style="padding:8px 40px 36px;">
            <table width="100%" cellpadding="0" cellspacing="0" style="background:#F0F7FF;border-radius:14px;">
              <tr>
                <td style="padding:20px 24px;">
                  <div style="font-size:14px;font-weight:700;color:#1C1D21;">Ready to pay?</div>
                  <div style="font-size:13px;color:#8E92BC;margin-top:4px;">Log in to your AquaFlow customer dashboard to pay this invoice online.</div>
                </td>
                <td align="right" style="padding:20px 24px;">
                  <a href="https://aquaflowv2.vercel.app/dashboard" style="display:inline-block;padding:12px 24px;background:linear-gradient(135deg,#3F8CFF,#1A73E8);color:#fff;text-decoration:none;border-radius:10px;font-size:14px;font-weight:700;">Pay Now →</a>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td style="background:#F8FAFD;border-top:1px solid #EEF0F5;padding:24px 40px;text-align:center;">
            <div style="font-size:12px;color:#8E92BC;">© ${year} AquaFlow Delivery Service. All rights reserved.</div>
            <div style="font-size:12px;color:#8E92BC;margin-top:4px;">If you have questions, reply to this email or contact your delivery agent.</div>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`
}
// ─────────────────────────────────────────────────────────────────────────────

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const body = await req.json().catch(() => ({}))
    const { reportId, month: reqMonth, year: reqYear } = body

    const gmailPass = Deno.env.get('GMAIL_APP_PASSWORD')

    const sendEmail = async (toEmail: string, subject: string, html: string) => {
      if (!gmailPass) {
        console.warn('GMAIL_APP_PASSWORD not set — simulating send.')
        return { success: true, simulated: true }
      }
      try {
        const client = new SmtpClient()
        await client.connectTLS({ hostname: 'smtp.gmail.com', port: 465, username: GMAIL_FROM, password: gmailPass })
        await client.send({ from: GMAIL_FROM, to: toEmail, subject, content: 'Please enable HTML to view this email.', html })
        await client.close()
        return { success: true }
      } catch (err: any) {
        console.error('SMTP Error:', err)
        return { success: false, error: err.message || String(err) }
      }
    }

    const getCustomerEmail = async (userId: string): Promise<string | null> => {
      try {
        const { data, error } = await supabaseClient.auth.admin.getUserById(userId)
        if (error || !data?.user) return null
        return data.user.email ?? null
      } catch {
        return null
      }
    }

    // ── MODE A: Resend single report email ─────────────────────────────────
    if (reportId) {
      const { data: report, error: repError } = await supabaseClient
        .from('monthly_reports')
        .select('*, profiles(full_name, phone)')
        .eq('id', reportId)
        .single()

      if (repError || !report) throw new Error('Report not found')

      const customerEmail = await getCustomerEmail(report.customer_id)
      const customerName  = report.profiles?.full_name || 'Valued Customer'
      if (!customerEmail) throw new Error('Customer email not found')

      const monthName = MONTH_NAMES[report.month - 1] ?? `Month ${report.month}`
      const subject   = `AquaFlow Invoice — ${monthName} ${report.year}`
      const lineItems = (report.report_data?.items || [])
      const html = buildInvoiceHtml({
        customerName, monthName, year: report.year,
        lineItems,
        totalBottles: report.total_bottles_purchased,
        totalReturned: report.total_empty_bottles_returned,
        totalAmountDue: parseFloat(report.total_amount_due),
        paymentStatus: report.payment_status,
      })

      const emailResult = await sendEmail(customerEmail, subject, html)
      await supabaseClient.from('email_logs').insert({
        customer_id: report.customer_id, type: 'monthly_report', reference_id: report.id,
        status: emailResult.success ? 'sent' : 'failed',
        error_message: emailResult.success ? null : (emailResult as any).error
      })
      if (!emailResult.success) throw new Error(`Email failed: ${(emailResult as any).error}`)
      await supabaseClient.from('monthly_reports')
        .update({ email_sent: true, email_sent_at: new Date().toISOString() }).eq('id', report.id)

      return new Response(JSON.stringify({ message: `HTML invoice sent to ${customerEmail}` }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200
      })
    }

    // ── MODE B: Generate & email all customers ─────────────────────────────
    const now = new Date()
    let targetYear  = reqYear  || now.getFullYear()
    let targetMonth = reqMonth || now.getMonth()
    if (targetMonth === 0) { targetMonth = 12; targetYear -= 1 }

    const startDate = new Date(Date.UTC(targetYear, targetMonth - 1, 1))
    const endDate   = new Date(Date.UTC(targetYear, targetMonth,     1))

    const { data: customers, error: custError } = await supabaseClient
      .from('profiles').select('id, full_name, phone').eq('role', 'customer')
    if (custError) throw custError

    let generatedCount = 0, emailSentCount = 0

    for (const customer of (customers || [])) {
      const { data: orders } = await supabaseClient
        .from('orders').select('*, products(name, size_litres)')
        .eq('customer_id', customer.id)
        .gte('created_at', startDate.toISOString())
        .lt('created_at',  endDate.toISOString())

      if (!orders || orders.length === 0) continue

      const total_bottles_purchased      = orders.reduce((s, o) => s + o.quantity, 0)
      const total_empty_bottles_returned = orders.reduce((s, o) => s + (o.empty_bottles_returned || 0), 0)
      const total_amount_due             = orders.reduce((s, o) => s + parseFloat(o.total_price), 0)
      const lineItems = orders.map(o => ({
        product_name:  o.products?.name || 'Water Bottle',
        size_litres:   o.products?.size_litres,
        quantity:      o.quantity,
        unit_price:    parseFloat(o.unit_price),
        total_price:   parseFloat(o.total_price),
        empty_returned: o.empty_bottles_returned || 0,
        created_at:    o.created_at
      }))

      const { data: report, error: reportError } = await supabaseClient
        .from('monthly_reports')
        .upsert({
          customer_id: customer.id, month: targetMonth, year: targetYear,
          total_bottles_purchased, total_empty_bottles_returned, total_amount_due,
          payment_status: 'unpaid', report_data: { items: lineItems }
        }, { onConflict: 'customer_id,month,year' })
        .select().single()

      if (reportError) { console.error(reportError); continue }
      generatedCount++

      const customerEmail = await getCustomerEmail(customer.id)
      if (customerEmail) {
        const monthName = MONTH_NAMES[targetMonth - 1]
        const subject   = `AquaFlow — Your ${monthName} ${targetYear} Water Invoice`
        const html = buildInvoiceHtml({
          customerName: customer.full_name || 'Valued Customer',
          monthName, year: targetYear, lineItems,
          totalBottles: total_bottles_purchased,
          totalReturned: total_empty_bottles_returned,
          totalAmountDue: total_amount_due,
          paymentStatus: 'unpaid',
        })

        const emailResult = await sendEmail(customerEmail, subject, html)
        await supabaseClient.from('email_logs').insert({
          customer_id: customer.id, type: 'monthly_report', reference_id: report.id,
          status: emailResult.success ? 'sent' : 'failed',
          error_message: emailResult.success ? null : (emailResult as any).error
        })
        if (emailResult.success) {
          emailSentCount++
          await supabaseClient.from('monthly_reports')
            .update({ email_sent: true, email_sent_at: new Date().toISOString() }).eq('id', report.id)
        }
      }
    }

    return new Response(JSON.stringify({
      message: `Generated ${generatedCount} reports. Emailed ${emailSentCount} HTML invoices.`
    }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 })

  } catch (err: any) {
    console.error(err)
    return new Response(JSON.stringify({ error: err.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400
    })
  }
})
