import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.38.4'
import { SmtpClient } from 'https://deno.land/x/smtp@v0.7.0/mod.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const GMAIL_FROM = 'imalkadinal48@gmail.com'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const payload = await req.json()
    console.log('Webhook payload received:', payload)

    const record = payload?.record
    if (!record) {
      return new Response(JSON.stringify({ message: 'No record found in payload' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      })
    }

    const { id: paymentId, customer_id: customerId, amount, method } = record

    if (method !== 'online_simulated') {
      return new Response(JSON.stringify({ message: 'Ignoring cash payment' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      })
    }

    // Fetch customer profile
    const { data: customer, error: custError } = await supabaseClient
      .from('profiles')
      .select('*')
      .eq('id', customerId)
      .single()

    if (custError || !customer) {
      throw new Error(`Customer profile not found for ID: ${customerId}`)
    }

    // Get email from auth.users via admin API
    const { data: userData, error: userError } = await supabaseClient.auth.admin.getUserById(customerId)
    const customerEmail = userData?.user?.email

    if (!customerEmail) {
      throw new Error(`Customer email not found in auth.users`)
    }

    const gmailPass = Deno.env.get('GMAIL_APP_PASSWORD')

    const sendEmail = async (toEmail: string, subject: string, bodyText: string) => {
      if (!gmailPass) {
        console.warn('Gmail SMTP credentials missing. Simulating successful receipt email send.');
        return { success: true };
      }
      try {
        const client = new SmtpClient()
        await client.connectTLS({
          hostname: 'smtp.gmail.com',
          port: 465,
          username: GMAIL_FROM,
          password: gmailPass,
        })
        await client.send({
          from: GMAIL_FROM,
          to: toEmail,
          subject: subject,
          content: bodyText,
        })
        await client.close()
        return { success: true }
      } catch (err: any) {
        console.error('SMTP Error:', err)
        return { success: false, error: err.message || String(err) }
      }
    }

    const customerName = customer.full_name || 'Customer'
    const subject = `AquaFlow Receipt: Payment Confirmation`
    const emailBody = `Hi ${customerName},\n\nWe have received your online payment of LKR ${parseFloat(amount).toFixed(2)} (Payment ID: ${paymentId}).\n\nYour account has been credited. You can review your reports at any time on your dashboard.\n\nThank you for choosing AquaFlow!\n\nAquaFlow Team`

    const emailResult = await sendEmail(customerEmail, subject, emailBody)

    // Log to email_logs
    await supabaseClient.from('email_logs').insert({
      customer_id: customerId,
      type: 'payment_confirmation',
      reference_id: paymentId,
      status: emailResult.success ? 'sent' : 'failed',
      error_message: emailResult.success ? null : emailResult.error
    })

    return new Response(JSON.stringify({ message: 'Receipt email processed successfully' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    })

  } catch (err: any) {
    console.error('Webhook error:', err)
    return new Response(JSON.stringify({ error: err.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    })
  }
})
