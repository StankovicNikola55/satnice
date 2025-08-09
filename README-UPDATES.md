# Auto-Update System for Satnice Kaca

## 🚀 Overview

This application includes an automatic update system that allows users to receive and install updates seamlessly.

## 📋 Features

- ✅ **Automatic Update Checks**: App checks for updates on startup
- ✅ **User Notifications**: Beautiful notification when updates are available
- ✅ **Download Progress**: Real-time download progress indicator
- ✅ **One-Click Installation**: Easy update installation
- ✅ **Release Notes**: Shows what's new in each update

## 🔧 Setup for Developers

### 1. GitHub Repository Setup

1. Create a GitHub repository for releases (e.g., `satnice-kaca-releases`)
2. Update `package.json` with your GitHub username and repo name:

```json
"publish": [
  {
    "provider": "github",
    "owner": "your-github-username",
    "repo": "satnice-kaca-releases"
  }
]
```

### 2. Building and Publishing Updates

1. **Update version in package.json**:
   ```bash
   npm version patch  # or minor/major
   ```

2. **Create a Git tag**:
   ```bash
   git tag v1.0.1
   git push origin v1.0.1
   ```

3. **GitHub Actions will automatically**:
   - Build the application
   - Create a release
   - Upload the installer

### 3. Release Process

1. Make your code changes
2. Update version: `npm version patch`
3. Push changes: `git push origin main`
4. Create tag: `git tag v1.0.1 && git push origin v1.0.1`
5. GitHub Actions builds and releases automatically

## 🎯 How It Works for Users

### Update Flow:

1. **App Startup**: Automatically checks for updates
2. **Update Available**: Shows notification with version info
3. **User Choice**: User can download or dismiss
4. **Download Progress**: Shows real-time progress
5. **Installation**: One-click install when ready

### User Experience:

- 🔔 **Notification**: Appears in top-right corner
- 📥 **Download**: Automatic download with progress
- ⚡ **Install**: Quick installation process
- 🔄 **Restart**: App restarts with new version

## 🛠️ Technical Details

### Components:

- **electron-updater**: Handles update logic
- **UpdateNotification.jsx**: UI component
- **electron.js**: Main process update handlers
- **preload.js**: IPC communication

### Update Channels:

- **Development**: No updates (prevents conflicts)
- **Production**: Full auto-update functionality

## 📝 Release Notes

When creating a release, include:

```markdown
## What's New in v1.0.1

### ✨ New Features
- Added auto-update system
- Improved performance

### 🐛 Bug Fixes
- Fixed input field issues
- Resolved export problems

### 🔧 Technical Improvements
- Better error handling
- Optimized data loading
```

## 🔒 Security

- Updates are signed and verified
- Only official releases are accepted
- Automatic integrity checks

## 📞 Support

If users have update issues:

1. **Check internet connection**
2. **Restart the application**
3. **Manual download from GitHub releases**
4. **Contact support if problems persist**

## 🎉 Benefits

- **Seamless Updates**: Users get updates automatically
- **Better UX**: No manual download/install needed
- **Version Control**: Easy rollback if needed
- **Security**: Signed and verified updates
- **Reliability**: Robust error handling 