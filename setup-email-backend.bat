@echo off
REM AquaFlow Email Backend Setup Script for Windows

echo.
echo ======================================================
echo   AquaFlow Email Backend Setup
echo ======================================================
echo.

REM Check if Node.js is installed
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo ERROR: Node.js is not installed or not in PATH
    echo Please install Node.js from https://nodejs.org
    pause
    exit /b 1
)

echo.
echo Node.js found: 
node --version
echo.

REM Navigate to server directory
cd /d "%~dp0server" || (
    echo ERROR: Could not navigate to server directory
    pause
    exit /b 1
)

echo Installing dependencies...
echo.
call npm install

echo.
echo ======================================================
echo   Configuration Required
echo ======================================================
echo.
echo Please update the .env file with:
echo.
echo   PORT=5000
echo   GMAIL_USER=imalkadinal48@gmail.com
echo   GMAIL_APP_PASSWORD=tmok olva cwam skfd
echo   REACT_APP_SUPABASE_URL=https://blerkjzmknkgsfpkyqwz.supabase.co
echo   SUPABASE_SERVICE_ROLE_KEY=^<your-service-role-key^>
echo.
echo   To get SUPABASE_SERVICE_ROLE_KEY:
echo   1. Go to https://app.supabase.com
echo   2. Select your project
echo   3. Go to Settings ^> API
echo   4. Copy the 'service_role' key
echo.
echo ======================================================
echo.
echo Setup complete! To start the server:
echo.
echo   1. Open PowerShell or Command Prompt
echo   2. Navigate to: cd server
echo   3. Run: npm run dev
echo.
pause
