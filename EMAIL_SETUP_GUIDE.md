# Email Sending Setup - Complete Guide

Your AquaFlow email system has been fully migrated from Supabase functions to a **Node.js/Express backend** using Gmail SMTP. This guide walks you through the setup and testing.

## ✅ What's Been Changed

### Frontend Components Updated:
1. **AdminBroadcast.js** - Now uses backend API to send emails to multiple customers
2. **AdminReports.js** - Now uses backend API to send monthly reports
3. **AdminRevenue.js** - Now uses backend API to send payment reminders
4. **PaymentModal.js** - Now sends payment confirmation emails after payment

### Backend Created:
- **server/index.js** - Express server with 3 email endpoints
- **server/package.json** - Dependencies (express, nodemailer, etc.)
- **server/.env** - Configuration file
- **src/lib/emailAPI.js** - Frontend utility to call backend

---

## 🚀 Quick Start (5 minutes)

### Step 1: Get Your Supabase Service Role Key

1. Go to https://app.supabase.com
2. Select your project
3. Click **Settings** (gear icon) → **API**
4. Under "Project API keys", copy the **service_role** key (keep this secret!)

### Step 2: Update Backend Environment

Edit `server/.env` and replace `SUPABASE_SERVICE_ROLE_KEY`:

```env
PORT=5000
GMAIL_USER=imalkadinal48@gmail.com
GMAIL_APP_PASSWORD=tmok olva cwam skfd
REACT_APP_SUPABASE_URL=https://blerkjzmknkgsfpkyqwz.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### Step 3: Install Dependencies

**On Windows (PowerShell):**
```powershell
cd server
npm install
```

### Step 4: Start Backend Server

**Development (with auto-reload):**
```powershell
npm run dev
```

Server runs at: `http://localhost:5000`

### Step 5: Start Frontend (in another terminal)

```powershell
npm start
```

Frontend runs at: `http://localhost:3000`

---

## 🧪 Testing Email Sending

### Test 1: Send Broadcast Email (Admin Feature)

1. Log in as **Admin**
2. Go to **Broadcast** page
3. Select customers
4. Enter subject & message
5. Click **Send** → Should see success toast

### Test 2: Send Monthly Report Email

1. Go to **Admin Reports** or **Admin Revenue**
2. Find a report
3. Click the **Send Email** button
4. Check your email (imalkadinal48@gmail.com)

### Test 3: Payment Confirmation Email

1. Log in as **Customer**
2. Go to **Dashboard**
3. Click **Pay** on any outstanding balance
4. Complete payment form
5. After payment, confirmation email should arrive

---

## 📡 API Endpoints

### 1. Send Payment Confirmation
```
POST http://localhost:5000/api/send-payment-confirmation
Body: { "customerId": "...", "paymentId": "...", "amount": "5000" }
```

### 2. Send Broadcast Email
```
POST http://localhost:5000/api/send-broadcast
Body: { "userId": "admin-id", "customerIds": [...], "subject": "...", "message": "..." }
```

### 3. Send Monthly Report
```
POST http://localhost:5000/api/send-monthly-report
Body: { "reportId": "..." }
```

### 4. Health Check
```
GET http://localhost:5000/api/health
```

---

## ⚡ How It Works

### Email Flow:
1. **Frontend** calls `emailAPI.sendPaymentConfirmation()` (or broadcast/report)
2. **Backend** receives request at `/api/send-*`
3. **Backend** authenticates with Supabase to get customer details
4. **Gmail SMTP** sends the email using your app password
5. **Email logs** are recorded in Supabase for audit trail

### Gmail SMTP Settings:
- **Server**: smtp.gmail.com
- **Port**: 587
- **Security**: TLS
- **Username**: imalkadinal48@gmail.com
- **Password**: tmok olva cwam skfd (app password, not regular password)

---

## 🔧 Troubleshooting

### ❌ "Connection refused" / Backend not responding
- Make sure backend is running: `npm run dev`
- Check backend is on `http://localhost:5000`
- Check `.env` PORT is set to 5000

### ❌ "Email failed to send"
- Verify `GMAIL_APP_PASSWORD` in `.env` is correct (16 chars)
- Check Gmail account allows "Less secure apps" or uses App Password
- Check SMTP credentials are correct

### ❌ "Unauthorized: User is not admin" (for broadcast)
- Make sure user has admin role in database
- Check user ID is being passed correctly

### ❌ "Customer email not found"
- Verify customer has an email in auth.users
- Check customer_id is valid

### ⚠️ Server logs show errors
Check terminal where `npm run dev` is running for error messages

---

## 🔐 Security Notes

- **Never commit `.env` file** with real credentials
- **Keep `SUPABASE_SERVICE_ROLE_KEY` secret** - only use server-side
- In production, use environment variables instead of .env file
- Set CORS carefully in production (currently allows all origins)

---

## 📦 What Gets Logged

All sent emails are logged in the `email_logs` table:
- `customer_id` - Who received the email
- `type` - payment_confirmation, broadcast, or monthly_report
- `status` - sent or failed
- `error_message` - If sending failed
- `created_at` - When it was attempted

---

## ✨ Next Steps

1. **Test all email features** before going live
2. **Monitor email_logs table** for failures
3. **Set up Gmail app password** on a production email account
4. **Deploy backend** when ready (Heroku, Vercel, AWS, etc.)
5. **Update REACT_APP_API_URL** in production to point to deployed backend

---

## 📞 Need Help?

Check server logs with:
```powershell
npm run dev
```

All errors and email send details will print to the console.

For email-specific debugging, look for "SMTP Error:" or "Email sent successfully" messages.
