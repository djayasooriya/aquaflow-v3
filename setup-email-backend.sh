#!/bin/bash
# AquaFlow Email Backend Setup Script

echo "🚀 Setting up AquaFlow Email Backend..."
echo ""

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js first."
    exit 1
fi

echo "✅ Node.js found: $(node --version)"
echo ""

# Navigate to server directory
cd "$(dirname "$0")/server" || exit

echo "📦 Installing dependencies..."
npm install

echo ""
echo "⚙️  Configuration:"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "✅ Please update the .env file with:"
echo ""
echo "   PORT=5000"
echo "   GMAIL_USER=imalkadinal48@gmail.com"
echo "   GMAIL_APP_PASSWORD=tmok olva cwam skfd"
echo "   REACT_APP_SUPABASE_URL=https://blerkjzmknkgsfpkyqwz.supabase.co"
echo "   SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>"
echo ""
echo "   To get SUPABASE_SERVICE_ROLE_KEY:"
echo "   1. Go to https://app.supabase.com"
echo "   2. Select your project"
echo "   3. Go to Settings → API"
echo "   4. Copy the 'service_role' key"
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "✅ Setup complete! To start the server:"
echo ""
echo "   cd server"
echo "   npm run dev"
echo ""
