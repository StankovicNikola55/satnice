const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // Add any desktop-specific APIs here if needed
  platform: process.platform,
  version: process.versions.electron,
  
  // Example: File system operations (if needed later)
  // openFile: () => ipcRenderer.invoke('dialog:openFile'),
  // saveFile: (data) => ipcRenderer.invoke('dialog:saveFile', data),
  
  // Example: App information
  getAppVersion: () => ipcRenderer.invoke('app:getVersion'),
  
  // Example: Window controls
  minimize: () => ipcRenderer.send('window:minimize'),
  maximize: () => ipcRenderer.send('window:maximize'),
  close: () => ipcRenderer.send('window:close'),
  
  // Update-related APIs
  checkForUpdates: () => ipcRenderer.invoke('check-for-updates'),
  downloadUpdate: () => ipcRenderer.invoke('download-update'),
  installUpdate: () => ipcRenderer.invoke('install-update'),
  
  // Listen for update status (main window)
  onUpdateStatus: (callback) => {
    ipcRenderer.on('update-status', (event, data) => callback(data));
  },
  
  // Remove update status listener (main window)
  removeUpdateStatusListener: () => {
    ipcRenderer.removeAllListeners('update-status');
  }
});

// Expose version API
contextBridge.exposeInMainWorld('api', {
  version: {
    get: () => ipcRenderer.invoke('get-app-version')
  }
});

// Expose splash screen specific API
contextBridge.exposeInMainWorld('splashUpdater', {
  // Listen for splash status updates
  onStatus: (callback) => {
    ipcRenderer.on('splash-status', (event, data) => callback(data));
  },
  
  // Listen for splash progress updates
  onProgress: (callback) => {
    ipcRenderer.on('splash-status', (event, data) => callback(data.progress));
  },
  
  // Remove splash listeners
  removeListeners: () => {
    ipcRenderer.removeAllListeners('splash-status');
  }
}); 