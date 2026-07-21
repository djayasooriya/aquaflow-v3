/**
 * AquaFlow - Deploy send-custom-email Edge Function
 * Run this once: node deploy.js
 *
 * You need a Supabase Personal Access Token from:
 * https://supabase.com/dashboard/account/tokens
 */

const fs = require('fs');
const https = require('https');

// ─── CONFIG ─────────────────────────────────────────────────────────
const PROJECT_REF = 'blerkjzmknkgsfpkyqwz';
const ACCESS_TOKEN = process.env.SUPABASE_ACCESS_TOKEN || '';  // set via env or paste below
const GMAIL_USER = 'imalkadinal48@gmail.com';
const GMAIL_APP_PASSWORD = 'tmok olva cwam skfd';
// ────────────────────────────────────────────────────────────────────

if (!ACCESS_TOKEN) {
  console.error('Error: SUPABASE_ACCESS_TOKEN is required.');
  console.error('Get one from: https://supabase.com/dashboard/account/tokens');
  console.error('Then run: set SUPABASE_ACCESS_TOKEN=your_token && node deploy.js');
  process.exit(1);
}

function apiRequest(method, path, body) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : undefined;
    const req = https.request({
      hostname: 'api.supabase.com',
      path,
      method,
      headers: {
        'Authorization': `Bearer ${ACCESS_TOKEN}`,
        'Content-Type': 'application/json',
        ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {})
      }
    }, (res) => {
      let raw = '';
      res.on('data', d => raw += d);
      res.on('end', () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(raw) }); }
        catch { resolve({ status: res.statusCode, body: raw }); }
      });
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

async function main() {
  console.log('📧 Deploying send-custom-email Edge Function to Supabase...\n');

  // 1. Set secrets (GMAIL_USER and GMAIL_APP_PASSWORD)
  console.log('🔑 Setting secrets...');
  const secretsResp = await apiRequest(
    'POST',
    `/v1/projects/${PROJECT_REF}/secrets`,
    [
      { name: 'GMAIL_USER', value: GMAIL_USER },
      { name: 'GMAIL_APP_PASSWORD', value: GMAIL_APP_PASSWORD },
    ]
  );
  if (secretsResp.status >= 300) {
    console.error('Failed to set secrets:', secretsResp.body);
  } else {
    console.log('✅ Secrets set successfully.');
  }

  // 2. Read and deploy the Edge Function
  const code = fs.readFileSync('supabase/functions/send-custom-email/index.ts', 'utf8');
  console.log('\n🚀 Deploying send-custom-email...');
  let deployResp = await apiRequest(
    'PATCH',
    `/v1/projects/${PROJECT_REF}/functions/send-custom-email`,
    { body: code, verify_jwt: true }
  );

  if (deployResp.status === 404) {
    console.log('Function does not exist, creating new...');
    deployResp = await apiRequest(
      'POST',
      `/v1/projects/${PROJECT_REF}/functions`,
      {
        slug: 'send-custom-email',
        name: 'send-custom-email',
        body: code,
        verify_jwt: true,
      }
    );
    if (deployResp.status >= 300) {
      console.error('Failed to create function:', deployResp.body);
    } else {
      console.log('✅ Function created successfully!');
    }
  } else if (deployResp.status >= 300) {
    console.error('Failed to update function:', deployResp.body);
  } else {
    console.log('✅ Function updated successfully!');
  }

  // 3. Deploy / update generate-monthly-reports as well
  const code2 = fs.readFileSync('supabase/functions/generate-monthly-reports/index.ts', 'utf8');
  console.log('\n🚀 Deploying generate-monthly-reports...');
  let deployResp2 = await apiRequest(
    'PATCH',
    `/v1/projects/${PROJECT_REF}/functions/generate-monthly-reports`,
    { body: code2, verify_jwt: true }
  );
  if (deployResp2.status === 404) {
    console.log('Function does not exist, creating new...');
    deployResp2 = await apiRequest(
      'POST',
      `/v1/projects/${PROJECT_REF}/functions`,
      {
        slug: 'generate-monthly-reports',
        name: 'generate-monthly-reports',
        body: code2,
        verify_jwt: true,
      }
    );
    if (deployResp2.status >= 300) {
      console.error('Failed to create generate-monthly-reports:', deployResp2.body);
    } else {
      console.log('✅ generate-monthly-reports created!');
    }
  } else if (deployResp2.status >= 300) {
    console.error('Failed to update generate-monthly-reports:', deployResp2.body);
  } else {
    console.log('✅ generate-monthly-reports updated!');
  }

  console.log('\n✨ Done! Both Edge Functions are live.');
  console.log(`   send-custom-email: https://${PROJECT_REF}.supabase.co/functions/v1/send-custom-email`);
  console.log(`   generate-monthly-reports: https://${PROJECT_REF}.supabase.co/functions/v1/generate-monthly-reports`);
}

main().catch(console.error);
