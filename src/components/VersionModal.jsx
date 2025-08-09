import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

export default function VersionModal({ onClose }) {
  const [isOpen, setIsOpen] = useState(true);
  const [version, setVersion] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchVersion() {
      try {
        if (window.api?.version?.get) {
          const appVersion = await window.api.version.get();
          setVersion(appVersion);
        } else {
          setVersion('Version not available');
        }
      } catch (error) {
        console.error('Failed to fetch app version:', error);
        setVersion('Error loading version');
      } finally {
        setLoading(false);
      }
    }

    fetchVersion();
  }, []);

  const handleClose = () => {
    setIsOpen(false);
    if (onClose) {
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => {
      if (!open) {
        handleClose();
      }
    }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Application Version</DialogTitle>
          <DialogDescription>
            Current version of the application
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col items-center space-y-4 py-4">
          {loading ? (
            <div className="flex items-center space-x-2">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
              <span className="text-sm text-muted-foreground">Loading version...</span>
            </div>
          ) : (
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                v{version}
              </div>
              <p className="text-sm text-muted-foreground mt-2">
                This version was installed on your system
              </p>
            </div>
          )}
        </div>
        <div className="flex justify-end">
          <Button onClick={handleClose}>
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
