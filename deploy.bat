@echo off
echo 🚀 Starting deployment process...
echo.

echo 📦 Building and preparing files...
call npm run dist

if %ERRORLEVEL% NEQ 0 (
    echo ❌ Build failed!
    pause
    exit /b 1
)

echo.
echo 🔥 Deploying to Firebase...
call firebase deploy

if %ERRORLEVEL% NEQ 0 (
    echo ❌ Deployment failed!
    pause
    exit /b 1
)

echo.
echo ✅ Deployment completed successfully!
echo 📱 Your app is now available at: https://satnice-kaca.web.app
echo.
pause 