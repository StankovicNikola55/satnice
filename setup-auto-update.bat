@echo off
echo 🚀 Setting up Auto-Update System for Satnice
echo ===========================================

echo.
echo 📋 Prerequisites Check:
echo ----------------------

echo 1. Checking Git repository...
git remote -v
if %errorlevel% neq 0 (
    echo ❌ Git repository not found or not configured
    pause
    exit /b 1
)

echo.
echo 2. Checking Node.js...
node --version
if %errorlevel% neq 0 (
    echo ❌ Node.js not found
    pause
    exit /b 1
)

echo.
echo 3. Checking npm...
npm --version
if %errorlevel% neq 0 (
    echo ❌ npm not found
    pause
    exit /b 1
)

echo.
echo ✅ Prerequisites check passed!
echo.

echo 🎯 Next Steps:
echo ==============
echo.
echo 1. Create GitHub Personal Access Token:
echo    - Go to: https://github.com/settings/tokens
echo    - Click "Generate new token (classic)"
echo    - Select scopes: repo, write:packages
echo    - Copy the token
echo.
echo 2. Set environment variable (run as Administrator):
echo    setx GH_TOKEN "your_token_here"
echo.
echo 3. Test the setup:
echo    npm run release:patch
echo.
echo 4. Check GitHub Releases:
echo    https://github.com/StankovicNikola55/satnice/releases
echo.
echo 📚 For detailed instructions, see: README-AUTO-UPDATE-SETUP.md
echo.

pause
