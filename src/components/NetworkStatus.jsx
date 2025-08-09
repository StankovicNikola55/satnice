import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { enableNetwork, disableNetwork } from '@/lib/firebase';

export default function NetworkStatus() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [showOfflineMessage, setShowOfflineMessage] = useState(false);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setShowOfflineMessage(false);
      // Re-enable Firebase network when connection returns
      enableNetwork();
      console.log('🌐 Internet connection restored');
    };

    const handleOffline = () => {
      setIsOnline(false);
      setShowOfflineMessage(true);
      // Disable Firebase network to prevent failed requests
      disableNetwork();
      console.log('📴 Internet connection lost');
    };

    // Add event listeners
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Check initial status
    if (!navigator.onLine) {
      handleOffline();
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return (
    <AnimatePresence>
      {showOfflineMessage && (
        <motion.div
          initial={{ opacity: 0, y: -50 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -50 }}
          className="fixed top-4 left-4 z-50 max-w-sm"
        >
          <div className="backdrop-blur-xl bg-red-500/20 border border-red-400/30 rounded-2xl shadow-2xl p-4">
            <div className="flex items-center space-x-3">
              <div className="text-2xl">📴</div>
              <div>
                <h3 className="text-sm font-bold text-white">
                  Nema internet konekcije
                </h3>
                <p className="text-xs text-white/70">
                  Aplikacija radi offline. Podaci će se sinhronizovati kada se konekcija vrati.
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
} 