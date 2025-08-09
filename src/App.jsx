import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { useEffect, useState, createContext, useContext, useCallback, useMemo } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase";

import Login from "@/pages/Login";
import Satnice from "@/pages/Satnice";
import Radnici from "@/pages/Radnici";
import RadnikDetalji from "@/pages/RadnikDetalji";
import RadnikSatnice from "@/pages/RadnikSatnice";
import RadnikEdit from "@/pages/RadnikEdit";
import Izvestaji from "@/pages/Izvestaji";
import TabelaSatnica from "@/pages/TabelaSatnica";
import AIAnaliza from "@/pages/AIAnaliza";
import Layout from "@/components/Layout";
import VersionModal from "@/components/VersionModal";

import { AnimatePresence } from "framer-motion";
import { SidebarProvider } from "@/context/SidebarContext";

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const handleAuthStateChange = useCallback((firebaseUser) => {
    try {
      setUser(firebaseUser);
      setError(null);
    } catch (err) {
      console.error('Auth state change error:', err);
      setError('Greška pri autentifikaciji');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let unsubscribe;
    
    try {
      unsubscribe = onAuthStateChanged(auth, handleAuthStateChange, (error) => {
        console.error('Auth state change error:', error);
        setError('Greška pri autentifikaciji');
        setLoading(false);
      });
    } catch (err) {
      console.error('Auth listener setup error:', err);
      setError('Greška pri pokretanju aplikacije');
      setLoading(false);
    }

    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, [handleAuthStateChange]);

  const contextValue = useMemo(() => ({
    user,
    loading,
    error
  }), [user, loading, error]);

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

function PrivateRoute({ children }) {
  const { user, loading, error } = useAuth();

  // Show loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-900 via-purple-900 to-pink-900 flex items-center justify-center">
        <div className="text-white text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
          <p>Učitavanje...</p>
        </div>
      </div>
    );
  }

  // Show error state
  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-900 via-red-800 to-red-700 flex items-center justify-center">
        <div className="text-white text-center">
          <p className="text-xl mb-4">Greška pri učitavanju</p>
          <p className="mb-4">{error}</p>
          <button 
            onClick={() => window.location.reload()} 
            className="bg-white text-red-900 px-4 py-2 rounded hover:bg-gray-100"
          >
            Pokušaj ponovo
          </button>
        </div>
      </div>
    );
  }

  return user ? children : <Navigate to="/login" replace />;
}

export default function App() {
  const location = useLocation();
  const [showVersionModal, setShowVersionModal] = useState(true);

  useEffect(() => {
    const handleKeyDown = (event) => {
      // Ctrl+Shift+V to reopen version modal
      if (event.ctrlKey && event.shiftKey && event.key === 'V') {
        event.preventDefault();
        setShowVersionModal(true);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  return (
    <AuthProvider>
      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
          {/* Login ruta */}
          <Route path="/login" element={<Login />} />

          {/* Privatne rute sa layout-om i SidebarProvider-om */}
          <Route
            element={
              <PrivateRoute>
                <SidebarProvider> {/* ✅ OVO JE KLJUČ */}
                  <Layout />
                </SidebarProvider>
              </PrivateRoute>
            }
          >
            <Route path="/satnice" element={<Satnice />} />
            <Route path="/radnici" element={<Radnici />} />
            <Route path="/radnici/:id" element={<RadnikDetalji />} />
            <Route path="/radnici/:id/satnice" element={<RadnikSatnice />} />
            <Route path="/radnici/:id/edit" element={<RadnikEdit />} />
            <Route path="/izvestaji" element={<Izvestaji />} />
            <Route path="/tabela" element={<TabelaSatnica />} />
            <Route path="/pametni-dashboard" element={<AIAnaliza />} />
            <Route index element={<Navigate to="/satnice" replace />} />
          </Route>

          {/* fallback */}
          <Route path="*" element={<Navigate to="/satnice" replace />} />
        </Routes>
      </AnimatePresence>
      {showVersionModal && <VersionModal onClose={() => setShowVersionModal(false)} />}
    </AuthProvider>
  );
}
