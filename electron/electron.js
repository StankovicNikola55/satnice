const { app, BrowserWindow, Menu, shell, ipcMain, dialog } = require('electron');
const path = require('path');
const isDev = require('electron-is-dev');
const { autoUpdater } = require('electron-updater');
const log = require('electron-log');

let mainWindow;
let splashWindow;
let downloadStartTime = 0;
let minimumDisplayTime = 5000; // 5 seconds

function createSplashWindow() {
  splashWindow = new BrowserWindow({
    width: 400,
    height: 300,
    frame: false,
    resizable: false,
    transparent: true,
    alwaysOnTop: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      enableRemoteModule: false,
      preload: path.join(__dirname, 'preload.js')
    },
    show: false,
    center: true,
    skipTaskbar: true
  });

  // Load splash screen
  const splashPath = path.join(__dirname, 'splash.html');
  splashWindow.loadFile(splashPath);

  splashWindow.once('ready-to-show', () => {
    splashWindow.show();
  });

  splashWindow.on('closed', () => {
    splashWindow = null;
  });
}

function createMainWindow() {
  // Create the browser window
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1200,
    minHeight: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      enableRemoteModule: false,
      preload: path.join(__dirname, 'preload.js')
    },
    icon: path.join(__dirname, 'icon.svg'),
    titleBarStyle: 'default',
    show: false,
    backgroundColor: '#1a1a1a'
  });

  // Load the app
  if (process.env.NODE_ENV === 'development') {
    // Development mode - load from Vite dev server
    mainWindow.loadURL('http://localhost:5173');
  } else {
    // Production mode - load from built files
    const indexPath = path.join(__dirname, '../dist/index.html');
    console.log('Loading production build from:', indexPath);
    mainWindow.loadFile(indexPath).catch(err => {
      console.error('Failed to load index.html:', err);
      // Show error in window
      mainWindow.loadURL(`data:text/html,<html><body><h1>Error loading app</h1><p>${err.message}</p></body></html>`);
    });
  }

  // Show window when ready
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    
    // DevTools disabled - uncomment the lines below if you need them for debugging
    // if (isDev) {
    //   mainWindow.webContents.openDevTools();
    // }
  });

  // Add error handling for page load
  mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription, validatedURL) => {
    console.error('Page failed to load:', errorCode, errorDescription, validatedURL);
  });

  mainWindow.webContents.on('did-finish-load', () => {
    console.log('Page loaded successfully');
  });

  // Handle window closed
  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Handle external links
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });
}

function checkForUpdates() {
  return new Promise((resolve, reject) => {
    if (isDev) {
      // In development, skip update check and resolve immediately
      resolve({ status: 'dev-mode', updateAvailable: false });
      return;
    }

    let updateAvailable = false;
    let updateDownloaded = false;

    const timeout = setTimeout(() => {
      reject(new Error('Update check timeout'));
    }, 30000); // 30 second timeout

    autoUpdater.once('checking-for-update', () => {
      log.info('Checking for update...');
    });

    autoUpdater.once('update-available', (info) => {
      log.info('Update available:', info);
      updateAvailable = true;
      
      // Create splash window only when update is available
      createSplashWindow();
      
      if (splashWindow) {
        splashWindow.webContents.send('splash-status', { 
          status: 'Update available',
          progress: 0
        });
      }
    });

    autoUpdater.once('update-not-available', (info) => {
      log.info('Update not available:', info);
      clearTimeout(timeout);
      resolve({ status: 'not-available', updateAvailable: false });
    });

    autoUpdater.once('error', (err) => {
      log.error('AutoUpdater error:', err);
      clearTimeout(timeout);
      reject(err);
    });

    autoUpdater.on('download-progress', (progressObj) => {
      log.info('Download progress:', progressObj);
      
      if (!downloadStartTime) {
        downloadStartTime = Date.now();
      }
      
      if (splashWindow) {
        splashWindow.webContents.send('splash-status', { 
          status: 'Downloading update...',
          progress: progressObj.percent || 0
        });
      }
    });

    autoUpdater.once('update-downloaded', (info) => {
      log.info('Update downloaded:', info);
      updateDownloaded = true;
      clearTimeout(timeout);
      
      if (splashWindow) {
        splashWindow.webContents.send('splash-status', { 
          status: 'Restarting...',
          progress: 100
        });
      }
      
      // Calculate remaining time to ensure minimum 5 seconds display
      const elapsedTime = Date.now() - downloadStartTime;
      const remainingTime = Math.max(0, minimumDisplayTime - elapsedTime);
      
      setTimeout(() => {
        autoUpdater.quitAndInstall();
      }, remainingTime);
    });

    // Start the update check
    autoUpdater.checkForUpdates().catch(err => {
      log.error('Failed to check for updates:', err);
      clearTimeout(timeout);
      reject(err);
    });
  });
}

// Configure auto-updater
autoUpdater.logger = log;
autoUpdater.logger.transports.file.level = 'info';
log.info('App starting...');

// Create window when app is ready
app.whenReady().then(async () => {
  try {
    // Check for updates first
    const updateResult = await checkForUpdates();
    
    // Only create main window if no update is available
    if (!updateResult.updateAvailable) {
      createMainWindow();
    }
    // If update is available, splash window is already created and will handle the flow

    // Create application menu
    const template = [
      {
        label: 'File',
        submenu: [
          {
            label: 'Exit',
            accelerator: 'CmdOrCtrl+Q',
            click: () => {
              app.quit();
            }
          }
        ]
      },
      {
        label: 'Edit',
        submenu: [
          { role: 'undo' },
          { role: 'redo' },
          { type: 'separator' },
          { role: 'cut' },
          { role: 'copy' },
          { role: 'paste' }
        ]
      },
      {
        label: 'View',
        submenu: [
          { role: 'reload' },
          { role: 'forceReload' },
          { role: 'toggleDevTools' },
          { type: 'separator' },
          { role: 'resetZoom' },
          { role: 'zoomIn' },
          { role: 'zoomOut' },
          { type: 'separator' },
          { role: 'togglefullscreen' }
        ]
      },
      {
        label: 'Window',
        submenu: [
          { role: 'minimize' },
          { role: 'close' }
        ]
      }
    ];

    const menu = Menu.buildFromTemplate(template);
    Menu.setApplicationMenu(menu);

  } catch (error) {
    log.error('Error during startup:', error);
    // Even if update check fails, still launch main window
    createMainWindow();
  }
});

// Quit when all windows are closed
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createMainWindow();
  }
});

// Security: Prevent new window creation
app.on('web-contents-created', (event, contents) => {
  contents.on('new-window', (event, navigationUrl) => {
    event.preventDefault();
    shell.openExternal(navigationUrl);
  });
});

// Auto-updater events for main window
autoUpdater.on('checking-for-update', () => {
  log.info('Checking for update...');
  if (mainWindow) {
    mainWindow.webContents.send('update-status', { status: 'checking' });
  }
});

autoUpdater.on('update-available', (info) => {
  log.info('Update available:', info);
  if (mainWindow) {
    mainWindow.webContents.send('update-status', { 
      status: 'available', 
      version: info.version,
      releaseNotes: info.releaseNotes 
    });
  }
});

autoUpdater.on('update-not-available', (info) => {
  log.info('Update not available:', info);
  if (mainWindow) {
    mainWindow.webContents.send('update-status', { status: 'not-available' });
  }
});

autoUpdater.on('error', (err) => {
  log.error('AutoUpdater error:', err);
  if (mainWindow) {
    mainWindow.webContents.send('update-status', { status: 'error', error: err.message });
  }
});

autoUpdater.on('download-progress', (progressObj) => {
  log.info('Download progress:', progressObj);
  if (mainWindow) {
    mainWindow.webContents.send('update-status', { 
      status: 'downloading', 
      progress: progressObj 
    });
  }
});

autoUpdater.on('update-downloaded', (info) => {
  log.info('Update downloaded:', info);
  if (mainWindow) {
    mainWindow.webContents.send('update-status', { 
      status: 'downloaded', 
      version: info.version 
    });
  }
});

// IPC handlers for update actions
ipcMain.handle('check-for-updates', async () => {
  if (!isDev) {
    return autoUpdater.checkForUpdates();
  }
  return null;
});

ipcMain.handle('download-update', async () => {
  if (!isDev) {
    return autoUpdater.downloadUpdate();
  }
  return null;
});

ipcMain.handle('install-update', async () => {
  if (!isDev) {
    autoUpdater.quitAndInstall();
  }
});

// Additional IPC handlers for app functionality
ipcMain.handle('app:getVersion', () => {
  return app.getVersion();
});

ipcMain.handle('get-app-version', () => {
  return app.getVersion();
});

ipcMain.on('window:minimize', () => {
  if (mainWindow) {
    mainWindow.minimize();
  }
});

ipcMain.on('window:maximize', () => {
  if (mainWindow) {
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow.maximize();
    }
  }
});

ipcMain.on('window:close', () => {
  if (mainWindow) {
    mainWindow.close();
  }
}); 