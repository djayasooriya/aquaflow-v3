// @ts-nocheck
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.38.4';
import { SmtpClient } from 'https://deno.land/x/smtp@v0.7.0/mod.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const GMAIL_USER = 'imalkadinal48@gmail.com';

const sendEmail = async (
  gmailPass: string,
  to: string,
  subject: string,
  text: string
): Promise<{ success: boolean; error?: string }> => {
  try {
    const client = new SmtpClient();
    await client.connectTLS({
      hostname: 'smtp.gmail.com',
      port: 465,
      username: GMAIL_USER,
      password: gmailPass,
    });
    await client.send({
      from: GMAIL_USER,
      to,
      subject,
      content: text,
    });
    await client.close();
    return { success: true };
  } catch (err) {
    console.error('SMTP Error:', err);
    return { success: false, error: String(err) };
  }
};

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    
    if (!supabaseUrl || !serviceRoleKey) {
      throw new Error('Supabase URL or Service Role Key missing in environment.');
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    // Verify caller authentication
    const authHeader = req.headers.get('Authorization') ?? '';
    if (!authHeader) {
      throw new Error('Missing Authorization header');
    }
    const token = authHeader.replace('Bearer ', '');
    
    const { data: { user }, error: authError } = await adminClient.auth.getUser(token);
    if (authError || !user) {
      throw new Error('Unauthorized: Invalid token');
    }

    // Verify admin role
    const { data: profile, error: profileError } = await adminClient
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (profileError || profile?.role !== 'admin') {
      throw new Error('Unauthorized: User is not an admin');
    }

    // Parse request body
    const body = await req.json().catch(() => ({}));
    const customerIds: string[] = body.customerIds ?? [];
    const subject: string = body.subject ?? '';
    const message: string = body.message ?? '';

    if (!customerIds.length) throw new Error('No customers selected.');
    if (!subject || !message) throw new Error('Missing subject or message.');

    const gmailPass = Deno.env.get('GMAIL_APP_PASSWORD') ?? '';
    if (!gmailPass) throw new Error('GMAIL_APP_PASSWORD secret not set.');

    // Fetch customer profiles
    const { data: customers, error: custErr } = await adminClient
      .from('profiles')
      .select('id, full_name')
      .in('id', customerIds);

    if (custErr) throw new Error(custErr.message);

    let sentCount = 0;
    const failed: { name: string; reason: string }[] = [];

    for (const customer of (customers ?? [])) {
      // Lookup real email from auth.users
      const { data: authData } = await adminClient.auth.admin.getUserById(customer.id);
      const toEmail = authData?.user?.email;

      if (!toEmail) {
        failed.push({ name: customer.full_name ?? 'Unknown', reason: 'No email address found' });
        continue;
      }

      const personalizedText = [
        `Hi ${customer.full_name ?? 'Valued Customer'},`,
        '',
        message,
        '',
        '— AquaFlow Team',
      ].join('\n');

      const result = await sendEmail(gmailPass, toEmail, subject, personalizedText);

      if (result.success) {
        sentCount++;
        await adminClient.from('email_logs').insert({
          customer_id: customer.id,
          type: 'payment_confirmation',
          status: 'sent',
        });
      } else {
        failed.push({ name: customer.full_name ?? 'Unknown', reason: result.error ?? 'Unknown error' });
        await adminClient.from('email_logs').insert({
          customer_id: customer.id,
          type: 'payment_confirmation',
          status: 'failed',
          error_message: result.error,
        });
      }
    }

    return new Response(
      JSON.stringify({
        message: `Sent to ${sentCount} of ${customerIds.length} customer(s).`,
        failed,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
    );

  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error('send-custom-email error:', msg);
    return new Response(JSON.stringify({ error: msg }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    });
  }
});
