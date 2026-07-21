# AquaFlow Backend Email Server

This is the backend server for AquaFlow that handles all email sending via Gmail SMTP.

## Setup Instructions

### 1. Install Dependencies

Navigate to the server directory and install dependencies:

```bash
cd server
npm install
```

### 2. Configure Environment Variables

Update the `.env` file with your credentials:

```env
PORT=5000
GMAIL_USER=imalkadinal48@gmail.com
GMAIL_APP_PASSWORD=tmok olva cwam skfd
REACT_APP_SUPABASE_URL=https://blerkjzmknkgsfpkyqwz.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key_here
```

**Important:** Replace `SUPABASE_SERVICE_ROLE_KEY` with your actual Supabase service role key from your project settings.

### 3. Run the Server

For development (with auto-reload):
```bash
npm run dev
```

For production:
```bash
npm start
```

The server will start on `http://localhost:5000`

## API Endpoints

### 1. Send Payment Confirmation Email
**POST** `/api/send-payment-confirmation`

```json
{
  "customerId": "user-id",
  "paymentId": "payment-id",
  "amount": "5000.00"
}
```

### 2. Send Broadcast Email
**POST** `/api/send-broadcast`

```json
{
  "userId": "admin-id",
  "customerIds": ["customer-1", "customer-2"],
  "subject": "Important Update",
  "message": "Your message here"
}
```

### 3. Send Monthly Report Email
**POST** `/api/send-monthly-report`

```json
{
  "reportId": "report-id"
}
```

### 4. Health Check
**GET** `/api/health`

## Using in Frontend

Import the email API utility in your React components:

```javascript
import { emailAPI } from '../lib/emailAPI';

// Send payment confirmation
await emailAPI.sendPaymentConfirmation(customerId, paymentId, amount);

// Send broadcast
await emailAPI.sendBroadcast(userId, customerIds, subject, message);

// Send monthly report
await emailAPI.sendMonthlyReport(reportId);
```

## How to Run Both Frontend and Backend

### Terminal 1 - Backend Server
```bash
cd server
npm run dev
```

### Terminal 2 - Frontend React App
```bash
npm start
```

The frontend will be available at `http://localhost:3000`
The backend will be available at `http://localhost:5000`

## Troubleshooting

- **Email not sending**: Check that `GMAIL_APP_PASSWORD` is correct (16 characters without spaces)
- **Connection refused**: Make sure the backend server is running on port 5000
- **Auth errors**: Verify your `SUPABASE_SERVICE_ROLE_KEY` is valid
- **CORS errors**: The backend has CORS enabled for all origins in development

## Security Notes

- Never commit `.env` with sensitive credentials
- Use environment variables in production
- The `SUPABASE_SERVICE_ROLE_KEY` should be kept secret and only used on the server-side
