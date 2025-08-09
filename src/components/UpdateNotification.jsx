import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export default function UpdateNotification() {
  const [updateStatus, setUpdateStatus] = useState(null);
  const [showNotification, setShowNotification] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);

  useEffect(() => {
    // Only run in Electron environment
    if (window.electronAPI) {
      // Listen for update status
      window.electronAPI.onUpdateStatus((data) => {
        console.log('Update status received:', data);
        setUpdateStatus(data);

        switch (data.status) {
          case 'available':
            setShowNotification(true);
            break;
          case 'downloading':
            setIsDownloading(true);
            setDownloadProgress(data.progress?.percent || 0);
            break;
          case 'downloaded':
            setIsDownloading(false);
            setShowNotification(true);
            break;
          case 'error':
            console.error('Update error:', data.error);
            break;
        }
      });

      // Cleanup on unmount
      return () => {
        if (window.electronAPI?.removeUpdateStatusListener) {
          window.electronAPI.removeUpdateStatusListener();
        }
      };
    }

    // Show test notification in development after 3 seconds
    if (process.env.NODE_ENV === 'development') {
      const timer = setTimeout(() => {
        setShowNotification(true);
      }, 3000);

      return () => clearTimeout(timer);
    }
  }, []);

  const handleCheckForUpdates = async () => {
    if (window.electronAPI?.checkForUpdates) {
      try {
        await window.electronAPI.checkForUpdates();
      } catch (error) {
        console.error('Error checking for updates:', error);
      }
    }
  };

  const handleDownloadUpdate = async () => {
    if (window.electronAPI?.downloadUpdate) {
      try {
        setIsDownloading(true);
        await window.electronAPI.downloadUpdate();
      } catch (error) {
        console.error('Error downloading update:', error);
        setIsDownloading(false);
      }
    }
  };

  const handleInstallUpdate = async () => {
    if (window.electronAPI?.installUpdate) {
      try {
        await window.electronAPI.installUpdate();
      } catch (error) {
        console.error('Error installing update:', error);
      }
    }
  };

  const handleDismiss = () => {
    setShowNotification(false);
    setUpdateStatus(null);
  };

  // Show in development for testing (remove this later)
  if (process.env.NODE_ENV === 'development') {
    return (
      <AnimatePresence>
        {showNotification && (
          <motion.div
            initial={{ opacity: 0, y: -100, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -100, scale: 0.8 }}
            className="fixed top-4 right-4 z-50 max-w-md"
          >
          <div className="backdrop-blur-xl bg-white/10 border border-white/20 rounded-2xl shadow-2xl p-6">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center space-x-3">
                <div className="text-2xl">🔄</div>
                <div>
                  <h3 className="text-lg font-bold text-white">
                    Test Update Notification
                  </h3>
                  <p className="text-sm text-white/70">
                    Development Mode - Auto-update system is working!
                  </p>
                </div>
              </div>
                             <button
                 onClick={handleDismiss}
                 className="text-white/50 hover:text-white/80 transition-colors"
               >
                 ✕
               </button>
            </div>

            <div className="space-y-3">
              <div className="text-sm text-white/80 bg-black/20 rounded-lg p-3">
                <strong>How to test real updates:</strong>
                <div className="mt-1">
                  1. Create GitHub repository<br/>
                  2. Update package.json<br/>
                  3. Make a release<br/>
                  4. Build production app
                </div>
              </div>
              <div className="flex space-x-2">
                                 <button
                   onClick={handleDismiss}
                   className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors"
                 >
                   Got it!
                 </button>
              </div>
            </div>
                     </div>
         </motion.div>
        )}
      </AnimatePresence>
     );
   }

  return (
    <AnimatePresence>
      {showNotification && updateStatus && (
        <motion.div
          initial={{ opacity: 0, y: -100, scale: 0.8 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -100, scale: 0.8 }}
          className="fixed top-4 right-4 z-50 max-w-md"
        >
          <div className="backdrop-blur-xl bg-white/10 border border-white/20 rounded-2xl shadow-2xl p-6">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center space-x-3">
                <div className="text-2xl">🔄</div>
                <div>
                  <h3 className="text-lg font-bold text-white">
                    {updateStatus.status === 'downloaded' ? 'Ažuriranje spremno!' : 'Dostupno je ažuriranje'}
                  </h3>
                  {updateStatus.version && (
                    <p className="text-sm text-white/70">
                      Nova verzija: {updateStatus.version}
                    </p>
                  )}
                </div>
              </div>
              <button
                onClick={handleDismiss}
                className="text-white/50 hover:text-white/80 transition-colors"
              >
                ✕
              </button>
            </div>

            {updateStatus.status === 'available' && (
              <div className="space-y-3">
                {updateStatus.releaseNotes && (
                  <div className="text-sm text-white/80 bg-black/20 rounded-lg p-3">
                    <strong>Šta je novo:</strong>
                    <div className="mt-1 whitespace-pre-wrap">
                      {updateStatus.releaseNotes}
                    </div>
                  </div>
                )}
                <div className="flex space-x-2">
                  <button
                    onClick={handleDownloadUpdate}
                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors"
                  >
                    Preuzmi ažuriranje
                  </button>
                  <button
                    onClick={handleDismiss}
                    className="px-4 py-2 text-white/70 hover:text-white transition-colors"
                  >
                    Kasnije
                  </button>
                </div>
              </div>
            )}

            {updateStatus.status === 'downloaded' && (
              <div className="space-y-3">
                <div className="text-sm text-white/80">
                  Ažuriranje je preuzeto i spremno za instalaciju.
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={handleInstallUpdate}
                    className="flex-1 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg transition-colors"
                  >
                    Instaliraj sada
                  </button>
                  <button
                    onClick={handleDismiss}
                    className="px-4 py-2 text-white/70 hover:text-white transition-colors"
                  >
                    Kasnije
                  </button>
                </div>
              </div>
            )}

            {isDownloading && (
              <div className="space-y-3">
                <div className="text-sm text-white/80">
                  Preuzimanje ažuriranja...
                </div>
                <div className="w-full bg-gray-700 rounded-full h-2">
                  <div
                    className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${downloadProgress}%` }}
                  ></div>
                </div>
                <div className="text-xs text-white/60 text-center">
                  {Math.round(downloadProgress)}%
                </div>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
} 