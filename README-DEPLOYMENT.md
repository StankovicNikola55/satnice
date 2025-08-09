# Firebase Hosting Deployment Guide

This guide explains how to deploy your Electron app updates to Firebase Hosting using `.bin` files to bypass the Spark plan's executable file restrictions.

## 🎯 Overview

Firebase Hosting's Spark (free) plan doesn't allow `.exe` files, so we automatically:
1. Build the installer as `.exe`
2. Rename it to `.bin` 
3. Update `latest.yml` to reference `.bin` files
4. Deploy to Firebase Hosting

## 📁 File Structure

After running `npm run dist`, you'll have:

```
dist-electron/
├── Satnice-0.0.2-Setup.bin    # Renamed from .exe
├── latest.yml                  # Updated with .bin references
└── win-unpacked/              # Unpacked app files

public/updates/
├── Satnice-0.0.2-Setup.bin    # Ready for deployment
└── latest.yml                  # Ready for deployment
```

## 🚀 Deployment Methods

### Method 1: One-Command Deployment
```bash
npm run deploy
```
This automatically:
- Increments version (`npm version patch`)
- Builds the app (`npm run dist`)
- Deploys to Firebase (`firebase deploy`)

### Method 2: Windows Batch Script
```bash
deploy.bat
```
Double-click or run from command line for Windows users.

### Method 3: Manual Steps
```bash
# 1. Build and prepare files
npm run dist

# 2. Deploy to Firebase
firebase deploy
```

## 🔧 Build Process

### What `npm run dist` does:
1. **Builds React app**: `vite build`
2. **Creates Electron installer**: `electron-builder --win nsis`
3. **Runs post-build script**: `node scripts/post-build.js`

### Post-build script actions:
1. ✅ Finds `.exe` file in `dist-electron/`
2. ✅ Renames it to `.bin`
3. ✅ Updates `latest.yml` to reference `.bin` files
4. ✅ Copies files to `public/updates/`
5. ✅ Creates deployment-ready files

## 📋 Firebase Configuration

### Required firebase.json:
```json
{
  "hosting": {
    "public": "public",
    "ignore": [
      "firebase.json",
      "**/.*",
      "**/node_modules/**"
    ]
  }
}
```

### Update URL Structure:
- **Base URL**: `https://satnice-kaca.web.app/updates/`
- **latest.yml**: `https://satnice-kaca.web.app/updates/latest.yml`
- **Installer**: `https://satnice-kaca.web.app/updates/Satnice-{version}-Setup.bin`

## 🔄 Update Process

### For Users:
1. App checks for updates at startup
2. If update available, shows splash screen
3. Downloads `.bin` file from Firebase
4. Installs update automatically

### For Developers:
1. Make code changes
2. Run `npm run deploy`
3. Users get automatic updates

## 📊 Version Management

### Automatic Versioning:
```bash
npm run deploy
# This runs: npm version patch && npm run dist && firebase deploy
```

### Manual Versioning:
```bash
npm version patch    # 0.0.2 → 0.0.3
npm version minor    # 0.0.2 → 0.1.0
npm version major    # 0.0.2 → 1.0.0
```

## 🛠️ Troubleshooting

### Common Issues:

#### 1. Build Fails
```bash
# Check if all dependencies are installed
npm install

# Clear cache and rebuild
rm -rf dist-electron/
npm run dist
```

#### 2. Firebase Deploy Fails
```bash
# Check Firebase CLI
firebase --version

# Login to Firebase
firebase login

# Check project
firebase projects:list
```

#### 3. Update Not Detected
- Verify `latest.yml` is accessible at: `https://satnice-kaca.web.app/updates/latest.yml`
- Check that `.bin` file is accessible
- Ensure version in `package.json` is higher than installed version

#### 4. .bin File Not Found
```bash
# Check if post-build script ran
ls public/updates/

# Manually run post-build
node scripts/post-build.js
```

## 🔍 Debugging

### Check Build Output:
```bash
# View dist-electron contents
ls dist-electron/

# Check latest.yml content
cat dist-electron/latest.yml
```

### Check Firebase Files:
```bash
# View deployed files
firebase hosting:channel:list

# Check public/updates contents
ls public/updates/
```

### Test Update URL:
```bash
# Test latest.yml accessibility
curl https://satnice-kaca.web.app/updates/latest.yml

# Test .bin file accessibility  
curl -I https://satnice-kaca.web.app/updates/Satnice-0.0.2-Setup.bin
```

## 📝 Example latest.yml

After post-build processing:
```yaml
version: 0.0.2
files:
  - url: Satnice-0.0.2-Setup.bin
    sha512: abc123...
    size: 12345678
path: Satnice-0.0.2-Setup.bin
sha512: abc123...
releaseDate: '2025-01-08T14:30:00.000Z'
```

## 🎉 Success Indicators

✅ **Successful deployment:**
- `npm run dist` completes without errors
- Files appear in `public/updates/`
- `firebase deploy` succeeds
- `latest.yml` accessible at Firebase URL
- `.bin` file downloadable from Firebase

✅ **Successful updates:**
- App detects new versions
- Splash screen shows during updates
- Automatic installation works
- App restarts with new version

## 🔗 Related Files

- `package.json` - Build configuration and scripts
- `scripts/post-build.js` - Post-build processing
- `deploy.bat` - Windows deployment script
- `firebase.json` - Firebase hosting configuration
- `public/updates/` - Deployment directory 