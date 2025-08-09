# Splash Screen with Auto-Updater Implementation

This document describes the splash screen implementation with animated update loader for the Satnice Kaca Electron application.

## Overview

The splash screen appears before the main application window and performs the following functions:

1. **Update Check**: Automatically checks for updates using electron-updater
2. **Progress Display**: Shows animated loading and download progress
3. **Auto Restart**: Automatically restarts the application when updates are downloaded
4. **Error Handling**: Gracefully handles update errors and continues to main app

## Files Modified/Created

### 1. `electron/electron.js` (Main Process)
- **Splash Window Creation**: Creates a frameless, centered splash window
- **Update Logic**: Implements update checking before main window launch
- **Event Handling**: Sends update events to splash window via IPC
- **Auto Restart**: Automatically restarts app when updates are downloaded

### 2. `electron/preload.js` (Preload Script)
- **Splash API**: Exposes `window.splashUpdater` for splash screen communication
- **Event Listeners**: Handles update status events from main process
- **Maintains Existing API**: Preserves all existing `window.electronAPI` functionality

### 3. `electron/splash.html` (Splash Screen UI)
- **Modern Design**: Gradient background with glassmorphism effect
- **Animated Loader**: Spinning animation with progress bar
- **Status Updates**: Dynamic status text and progress display
- **Error/Success States**: Visual feedback for different update states

### 4. `package.json` (Build Configuration)
- **File Inclusion**: Added `electron/splash.html` to build files
- **Build Resources**: Added `buildResources` folder for icons
- **NSIS Configuration**: Maintains existing Windows installer settings

## How It Works

### Startup Flow
1. **App Launch**: Electron app starts
2. **Splash Creation**: Splash window appears immediately
3. **Update Check**: `autoUpdater.checkForUpdates()` is called
4. **Progress Display**: Splash shows checking/downloading progress
5. **Decision Point**:
   - **Update Available**: Download and auto-restart
   - **No Update**: Close splash, launch main window
   - **Error**: Show error, close splash, launch main window

### Update States
- **`checking`**: Initial update check
- **`available`**: Update found, showing version info
- **`downloading`**: Download in progress with progress bar
- **`downloaded`**: Update ready, auto-restarting
- **`not-available`**: No updates, proceeding to main app
- **`error`**: Update check failed, proceeding to main app

## Features

### Visual Design
- **Gradient Background**: Purple-blue gradient with glassmorphism
- **Animated Spinner**: Smooth rotation animation
- **Progress Bar**: Real-time download progress with MB/s
- **Status Messages**: Clear status updates and error messages
- **Version Display**: Shows current app version

### User Experience
- **Non-Blocking**: Update check doesn't prevent app usage
- **Auto-Restart**: Seamless update installation
- **Error Recovery**: Continues to main app even if update fails
- **Development Mode**: Skips update check in development

### Technical Features
- **IPC Communication**: Secure communication between main and splash
- **Context Isolation**: Proper security with preload scripts
- **Error Handling**: Comprehensive error handling and logging
- **Timeout Protection**: 30-second timeout for update checks

## Development vs Production

### Development Mode
- **Splash Still Shows**: For testing UI and animations
- **No Update Check**: Skips actual update checking
- **Quick Transition**: Fast transition to main window

### Production Mode
- **Full Update Check**: Performs actual update checking
- **Download Progress**: Real download progress display
- **Auto Restart**: Automatic restart after update download

## Testing

### Test Splash Screen
```bash
# Test splash screen in isolation
electron test-splash.js
```

### Development Mode
```bash
# Run with splash screen in development
npm run electron-dev
```

### Production Build
```bash
# Build with splash screen
npm run dist-win
```

## Configuration

### Update Provider
The app uses GitHub as the update provider. Update the `package.json`:

```json
"publish": [
  {
    "provider": "github",
    "owner": "your-github-username",
    "repo": "satnice-kaca-releases"
  }
]
```

### Build Resources
Icons and resources are stored in `buildResources/`:
- `buildResources/icon.ico` - Application icon

### Splash Screen Customization
Modify `electron/splash.html` to customize:
- Colors and gradients
- Animation styles
- Status messages
- Layout and sizing

## Troubleshooting

### Common Issues

1. **Splash Not Showing**
   - Check file paths in `electron/electron.js`
   - Verify `electron/splash.html` exists
   - Check console for errors

2. **Update Check Fails**
   - Verify GitHub repository configuration
   - Check network connectivity
   - Review electron-log files

3. **Main Window Not Launching**
   - Check splash window cleanup
   - Verify main window creation logic
   - Review error handling

### Debug Mode
Enable DevTools for debugging:
```javascript
// In electron/electron.js, uncomment:
if (isDev) {
  splashWindow.webContents.openDevTools();
}
```

## Security Considerations

- **Context Isolation**: Enabled for all windows
- **Node Integration**: Disabled for security
- **Preload Scripts**: Used for safe IPC communication
- **File Access**: Limited to necessary files only

## Performance

- **Lightweight**: Minimal impact on startup time
- **Async Updates**: Non-blocking update checks
- **Memory Efficient**: Proper cleanup of splash window
- **Fast Transition**: Quick transition to main app

## Future Enhancements

- **Custom Themes**: Multiple splash screen themes
- **Update Notifications**: In-app update notifications
- **Manual Update Check**: User-triggered update checks
- **Update History**: Display of update changelog
- **Rollback Support**: Ability to rollback updates

## Dependencies

- `electron-updater`: For automatic updates
- `electron-log`: For logging update events
- `electron-is-dev`: For development detection

All existing dependencies remain unchanged. 