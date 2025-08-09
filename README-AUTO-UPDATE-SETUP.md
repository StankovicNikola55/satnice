# 🚀 Complete Auto-Update Setup Guide

## Prerequisites ✅

1. **GitHub Repository**: `https://github.com/StankovicNikola55/satnice`
2. **GitHub Token**: Need to create and configure
3. **Electron App**: Already configured with electron-updater

## Step 1: Create GitHub Personal Access Token

1. Go to [GitHub Settings > Developer settings > Personal access tokens](https://github.com/settings/tokens)
2. Click "Generate new token (classic)"
3. Select scopes:
   - ✅ `repo` (Full control of private repositories)
   - ✅ `write:packages` (Upload packages to GitHub Package Registry)
4. Copy the token (you'll only see it once!)

## Step 2: Configure Environment Variables

### Option A: Windows Environment Variable (Recommended)
```cmd
# Open Command Prompt as Administrator
setx GH_TOKEN "your_github_token_here"
```

### Option B: .env file (Alternative)
Create `.env` file in project root:
```env
GH_TOKEN=your_github_token_here
```

## Step 3: Test the Setup

### Test Build and Release
```bash
# 1. Build and publish to GitHub Releases
npm run release:patch

# 2. Check GitHub Releases page
# Go to: https://github.com/StankovicNikola55/satnice/releases
```

### What Should Happen:
1. Version gets bumped (e.g., 0.0.12 → 0.0.13)
2. Git tag is created and pushed
3. GitHub Action builds the app
4. Release is published with installer
5. `latest.yml` file is generated

## Step 4: Test Auto-Update (Client Side)

### Test Update Detection
1. Install an older version of your app
2. Run the app
3. Should show update available in version modal
4. Should download and install automatically

## Troubleshooting

### Common Issues:

**❌ "No update available"**
- Check GitHub Releases page exists
- Verify `latest.yml` file is present
- Check app version in package.json

**❌ "Failed to check for updates"**
- Verify GitHub token is set correctly
- Check network connectivity
- Check GitHub repository permissions

**❌ "Download failed"**
- Check GitHub Releases page
- Verify installer file exists
- Check file permissions

### Debug Commands:
```bash
# Check current version
npm version

# Check GitHub token
echo %GH_TOKEN%

# Build without publishing
npm run build:win

# Check release files
ls dist-electron/
```

## Production Workflow

### Daily Development:
```bash
# Make your code changes
git add .
git commit -m "Your changes"
git push

# When ready to release:
npm run release:patch
```

### What Users Experience:
1. **First Install**: Download from GitHub Releases
2. **Updates**: Automatic detection on app startup
3. **Installation**: Automatic download and install
4. **Manual Check**: Ctrl+Shift+V to see version

## Security Notes

- ✅ GitHub token is stored securely
- ✅ Private repository protection
- ✅ Signed releases (GitHub)
- ✅ Automatic update verification

## Support

If you encounter issues:
1. Check GitHub Actions logs
2. Verify token permissions
3. Test with older version
4. Check network connectivity

## Quick Reference

### Commands:
- `npm run release:patch` - Release patch version
- `npm run release:minor` - Release minor version  
- `npm run release:major` - Release major version
- `npm run build:win` - Build Windows installer
- `npm run deploy:updates` - Build and publish

### Files to Check:
- `package.json` - Version and build config
- `electron/electron.js` - Auto-update logic
- `.github/workflows/release.yml` - Build automation
- `dist-electron/latest.yml` - Update manifest

### URLs:
- Releases: https://github.com/StankovicNikola55/satnice/releases
- Actions: https://github.com/StankovicNikola55/satnice/actions
- Repository: https://github.com/StankovicNikola55/satnice
