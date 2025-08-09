# 🖥️ Satnice Kaca - Desktop App

## 📋 Overview
This is the desktop version of the Satnice Kaca application, built with Electron for Windows 7 and newer.

## 🚀 Getting Started

### Development Mode
```bash
# Install dependencies
npm install

# Start the desktop app in development mode
npm run electron-dev
```

### Build for Production
```bash
# Build the desktop app
npm run dist
```

The built app will be available in the `dist-electron` folder.

## 📦 Features

### Desktop-Specific Features
- **Native Performance**: Faster than web version
- **Offline Capability**: Works without internet connection
- **Professional Menu**: Standard Windows application menu
- **File System Access**: Direct access to local files
- **Better Printing**: Native printing capabilities
- **Security**: Data stays on local machine

### Application Features
- **Employee Management**: Add, edit, delete employees
- **Time Tracking**: Record work hours with different rates
- **Salary Calculations**: Automatic salary calculations
- **Reports**: Generate PDF and Excel reports
- **Smart Dashboard**: Analytics and insights
- **Salary Adjustments**: Add corrections to employee salaries

## 🛠️ Technical Details

### System Requirements
- **OS**: Windows 7 or newer
- **RAM**: 4GB minimum (8GB recommended)
- **Storage**: 100MB free space
- **Network**: Internet required for Firebase connection

### Architecture
- **Frontend**: React + Vite
- **Desktop**: Electron
- **Database**: Firebase Firestore
- **Styling**: Tailwind CSS
- **Charts**: Recharts
- **PDF**: jsPDF
- **Excel**: XLSX

## 📁 File Structure
```
satnice_kaca_react/
├── public/
│   ├── electron.js          # Main Electron process
│   ├── preload.js           # Preload script
│   └── icon.svg             # App icon
├── src/                     # React application
├── package.json             # Dependencies and scripts
└── README-DESKTOP.md        # This file
```

## 🔧 Development Commands

```bash
# Start development server (web only)
npm run dev

# Start desktop app in development
npm run electron-dev

# Build for production
npm run build

# Build desktop app
npm run dist

# Lint code
npm run lint
```

## 📦 Distribution

### Creating Installer
```bash
npm run dist
```

This will create:
- Windows installer (.exe)
- Portable version
- Installation directory: `dist-electron/`

### Installation
1. Run the generated `.exe` file
2. Follow the installation wizard
3. Choose installation directory
4. Desktop and Start Menu shortcuts will be created

## 🔒 Security Features
- **Context Isolation**: Secure communication between processes
- **No Node Integration**: Prevents security vulnerabilities
- **External Link Protection**: External links open in default browser
- **File System Security**: Controlled access to file system

## 🎨 Customization

### App Icon
Replace `public/icon.svg` with your custom icon:
- Recommended size: 256x256 pixels
- Format: SVG, PNG, or ICO
- Update `package.json` build configuration if needed

### App Name
Update in `package.json`:
```json
{
  "build": {
    "productName": "Your App Name",
    "appId": "com.yourcompany.appname"
  }
}
```

## 🐛 Troubleshooting

### Common Issues

**App won't start:**
- Check if all dependencies are installed: `npm install`
- Clear node_modules and reinstall: `rm -rf node_modules && npm install`

**Build fails:**
- Ensure you have enough disk space
- Check Windows Defender isn't blocking the build
- Try running as administrator

**Firebase connection issues:**
- Check internet connection
- Verify Firebase configuration in `src/firebase.js`

## 📞 Support

For issues or questions:
1. Check the console for error messages
2. Verify Firebase configuration
3. Ensure all dependencies are installed
4. Check system requirements

## 🔄 Updates

To update the desktop app:
1. Download the new version
2. Run the installer
3. The old version will be automatically replaced

---

**Built with ❤️ using Electron and React** 