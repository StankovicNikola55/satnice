// src/pages/Radnici.jsx
import { useState, useEffect, useCallback, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { db } from "@/lib/firebase";
import {
  collection,
  addDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
  deleteDoc,
  doc,
  writeBatch,
  where,
  getDocs,
} from "firebase/firestore";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { motion, AnimatePresence } from "framer-motion";
import PageWrapper from "@/components/PageWrapper";


export default function Radnici() {
  const navigate = useNavigate();
  const [ime, setIme] = useState("");
  const [pozicija, setPozicija] = useState("");
  const [obicnaSatnica, setObicnaSatnica] = useState("");
  const [radnici, setRadnici] = useState([]);
  const [selectedRadnik, setSelectedRadnik] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Ref for cleanup
  const unsubscribeRef = useRef(null);

  useEffect(() => {
    try {
      const q = query(collection(db, "radnici"), orderBy("ime"));
      const unsubscribe = onSnapshot(q, 
        (snapshot) => {
          const lista = snapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
          }));
          setRadnici(lista);
          setLoading(false);
          setError(null);
        },
        (error) => {
          console.error('Radnici listener error:', error);
          setError('Greška pri učitavanju radnika');
          setLoading(false);
        }
      );
      
      unsubscribeRef.current = unsubscribe;
    } catch (err) {
      console.error('Data fetching setup error:', err);
      setError('Greška pri pokretanju aplikacije');
      setLoading(false);
    }

    return () => {
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
      }
    };
  }, []);

  const handleSubmit = useCallback(async () => {
    if (isSubmitting) return; // Prevent double submission

    if (!ime.trim() || !pozicija.trim() || !obicnaSatnica.trim()) {
      alert("Molimo popunite sva polja.");
      return;
    }

    const satnicaNum = Number(obicnaSatnica);
    if (isNaN(satnicaNum) || satnicaNum <= 0) {
      alert("Unesite validnu osnovnu satnicu (pozitivan broj).");
      return;
    }

    setIsSubmitting(true);

    try {
      await addDoc(collection(db, "radnici"), {
        ime: ime.trim(),
        pozicija: pozicija.trim(),
        obicni: satnicaNum,
        prekovremeni: Math.round(satnicaNum * 1.2),
        specijalni: Math.round(satnicaNum * 1.5),
        intervencija: Math.round(satnicaNum * 2),
        createdAt: serverTimestamp(),
      });
      setIme("");
      setPozicija("");
      setObicnaSatnica("");
      alert("Radnik uspešno dodat!");
    } catch (err) {
      console.error("❌ Greška pri dodavanju radnika:", err);
      alert("Greška pri upisu u Firestore");
    } finally {
      setIsSubmitting(false);
    }
  }, [ime, pozicija, obicnaSatnica, isSubmitting]);

  const handleOpenModal = (radnik) => {
    setSelectedRadnik(radnik);
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setSelectedRadnik(null);
  };

  const handleViewSatnice = () => {
    // Navigate to satnice page with filter for this employee
    navigate(`/radnici/${selectedRadnik.id}/satnice`);
    handleCloseModal();
  };

  const handleEditDetails = () => {
    // Navigate to employee edit page
    navigate(`/radnici/${selectedRadnik.id}/edit`);
    handleCloseModal();
  };

  const handleDelete = useCallback(async (id, imeRadnika) => {
    if (!id || !imeRadnika) {
      alert("Neispravni podaci za brisanje.");
      return;
    }

    if (
      !window.confirm(
        `Da li ste sigurni da želite da obrišete radnika ${imeRadnika} i sve njegove podatke (satnice i korekcije zarade)?`
      )
    ) {
      return;
    }

    try {
      // Delete the employee first
      await deleteDoc(doc(db, "radnici", id));
      
      // Delete all satnice (time entries) for this employee
      const satniceRef = collection(db, "satnice");
      const satniceQuery = query(satniceRef, where("radnikId", "==", id));
      const satniceSnapshot = await getDocs(satniceQuery);

      satniceSnapshot.forEach(async (doc) => {
        await deleteDoc(doc.ref);
      });

      // Delete all korekcija zarade (salary adjustments) for this employee
      const prilagodbeRef = collection(db, "prilagodbeZarade");
      const prilagodbeQuery = query(prilagodbeRef, where("radnikId", "==", id));
      const prilagodbeSnapshot = await getDocs(prilagodbeQuery);

      prilagodbeSnapshot.forEach(async (doc) => {
        await deleteDoc(doc.ref);
      });

      alert(`Radnik ${imeRadnika} i svi njegovi podaci (satnice i korekcije zarade) su obrisani.`);
    } catch (err) {
      console.error("Greška pri brisanju radnika i podataka:", err);
      alert("Došlo je do greške pri brisanju.");
    }
  }, []);

  // Show loading state
  if (loading) {
    return (
      <PageWrapper>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
            <p className="text-white text-lg">Učitavanje radnika...</p>
          </div>
        </div>
      </PageWrapper>
    );
  }

  // Show error state
  if (error) {
    return (
      <PageWrapper>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="text-red-500 text-6xl mb-4">⚠️</div>
            <h2 className="text-white text-2xl mb-4">Greška pri učitavanju</h2>
            <p className="text-white/80 mb-6">{error}</p>
            <button 
              onClick={() => window.location.reload()} 
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg transition-colors"
            >
              Pokušaj ponovo
            </button>
          </div>
        </div>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper>
      <div className={loading ? "pointer-events-none opacity-50" : ""}>
        <div className="p-10 max-w-7xl mx-auto text-white relative">
        {/* Animated background particles */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-20 left-10 w-3 h-3 bg-blue-400 rounded-full animate-pulse"></div>
          <div className="absolute top-40 right-20 w-2 h-2 bg-purple-400 rounded-full animate-ping"></div>
          <div className="absolute bottom-20 left-1/4 w-4 h-4 bg-cyan-400 rounded-full animate-bounce"></div>
          <div className="absolute top-1/2 right-1/3 w-1 h-1 bg-pink-400 rounded-full animate-pulse"></div>
          <div className="absolute top-1/3 left-1/2 w-2 h-2 bg-green-400 rounded-full animate-ping"></div>
        </div>
        
        <motion.div 
          initial={{ opacity: 0, y: -50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, type: "spring" }}
          className="text-center mb-12 relative z-10"
        >
          <h1 className="text-7xl font-black mb-6 bg-gradient-to-r from-blue-400 via-purple-500 via-pink-500 to-cyan-400 bg-clip-text text-transparent drop-shadow-2xl leading-tight py-2"
               style={{
                 textShadow: '0 0 30px rgba(59, 130, 246, 0.5), 0 0 60px rgba(147, 51, 234, 0.3)'
               }}>
            Upravljanje Radnicima
          </h1>
          <motion.div 
            initial={{ width: 0 }}
            animate={{ width: "300px" }}
            transition={{ duration: 1.5, delay: 0.5 }}
            className="h-1 bg-gradient-to-r from-blue-400 via-purple-500 to-cyan-400 mx-auto rounded-full shadow-lg"
            style={{
              boxShadow: '0 0 20px rgba(59, 130, 246, 0.5), 0 0 40px rgba(147, 51, 234, 0.3)'
            }}
          ></motion.div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.3 }}
          className="mb-16"
        >
          <div className="backdrop-blur-xl bg-white/10 border border-white/20 rounded-3xl p-10 shadow-2xl"
               style={{
                 boxShadow: '0 8px 32px rgba(31, 38, 135, 0.37), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
               }}>
            <h2 className="text-3xl font-bold text-center mb-8 text-transparent bg-gradient-to-r from-green-400 to-blue-400 bg-clip-text"
                 style={{
                   textShadow: '0 0 20px rgba(34, 197, 94, 0.4), 0 0 40px rgba(59, 130, 246, 0.2)'
                 }}>
              Dodaj Novog Radnika
            </h2>
            
            <form className="grid md:grid-cols-3 gap-8">
              <motion.div
                whileHover={{ scale: 1.02 }}
                className="space-y-3"
              >
                <Label className="text-lg font-semibold text-white">Ime i prezime</Label>
                <Input
                  value={ime}
                  onChange={(e) => setIme(e.target.value)}
                  placeholder="Unesi ime"
                  className="backdrop-blur-xl bg-white/10 border-2 border-white/20 text-white text-lg px-6 py-4 rounded-2xl focus:border-blue-400 focus:ring-4 focus:ring-blue-400/30 transition-all duration-300"
                  style={{
                    boxShadow: 'inset 0 2px 4px rgba(0, 0, 0, 0.1)'
                  }}
                  required
                />
              </motion.div>

              <motion.div
                whileHover={{ scale: 1.02 }}
                className="space-y-3"
              >
                <Label className="text-lg font-semibold text-white">Pozicija</Label>
                <Input
                  value={pozicija}
                  onChange={(e) => setPozicija(e.target.value)}
                  placeholder="Unesi poziciju"
                  className="backdrop-blur-xl bg-white/10 border-2 border-white/20 text-white text-lg px-6 py-4 rounded-2xl focus:border-purple-400 focus:ring-4 focus:ring-purple-400/30 transition-all duration-300"
                  style={{
                    boxShadow: 'inset 0 2px 4px rgba(0, 0, 0, 0.1)'
                  }}
                  required
                />
              </motion.div>

              <motion.div
                whileHover={{ scale: 1.02 }}
                className="space-y-3"
              >
                <Label className="text-lg font-semibold text-white">Osnovna satnica (din/h)</Label>
                <Input
                  type="number"
                  value={obicnaSatnica}
                  onChange={(e) => setObicnaSatnica(e.target.value)}
                  placeholder="npr. 400"
                  className="backdrop-blur-xl bg-white/10 border-2 border-white/20 text-white text-lg px-6 py-4 rounded-2xl focus:border-green-400 focus:ring-4 focus:ring-green-400/30 transition-all duration-300"
                  style={{
                    boxShadow: 'inset 0 2px 4px rgba(0, 0, 0, 0.1)'
                  }}
                  required
                  min={0}
                  step="0.01"
                />
              </motion.div>
            </form>

            <motion.div
              whileHover={{ scale: 1.05, rotateY: 5 }}
              whileTap={{ scale: 0.95 }}
              className="flex justify-center mt-8"
            >
              <Button
                onClick={handleSubmit}
                className="backdrop-blur-xl bg-gradient-to-r from-blue-600/80 to-blue-700/80 hover:from-blue-700/90 hover:to-blue-800/90 text-white px-12 py-5 text-xl font-bold rounded-2xl shadow-2xl hover:shadow-blue-500/40 transition-all duration-500 border border-white/20"
                style={{
                  boxShadow: '0 10px 30px rgba(59, 130, 246, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
                }}
              >
                👤 Dodaj Radnika
              </Button>
            </motion.div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.6 }}
          className="mb-8"
        >
          <h2 className="text-4xl font-bold text-center mb-8 text-transparent bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text"
               style={{
                 textShadow: '0 0 20px rgba(147, 51, 234, 0.4), 0 0 40px rgba(236, 72, 153, 0.2)'
               }}>
            Spisak Radnika
          </h2>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
          <AnimatePresence>
            {radnici.length === 0 ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="col-span-full text-center"
              >
                <div className="backdrop-blur-xl bg-white/10 border border-white/20 rounded-3xl p-12 shadow-2xl">
                  <div className="text-6xl mb-4">👥</div>
                  <h3 className="text-2xl font-bold text-white mb-2">Nema radnika</h3>
                  <p className="text-zinc-300">Dodaj prvog radnika da počneš sa evidencijom</p>
                </div>
              </motion.div>
            ) : (
              radnici.map((r, index) => (
                <motion.div
                  key={r.id}
                  initial={{ opacity: 0, y: 50, scale: 0.8 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -20, scale: 0.8 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  whileHover={{ 
                    scale: 1.05, 
                    rotateY: 5, 
                    z: 50 
                  }}
                  whileTap={{ scale: 0.95 }}
                  className="group"
                >
                  <div 
                    className="backdrop-blur-xl bg-white/10 border border-white/20 rounded-3xl p-6 shadow-2xl relative overflow-hidden transition-all duration-500 hover:shadow-blue-500/25"
                    style={{
                      boxShadow: '0 8px 32px rgba(31, 38, 135, 0.37), inset 0 1px 0 rgba(255, 255, 255, 0.1)',
                      transformStyle: 'preserve-3d'
                    }}
                  >
                    {/* Gradient overlay */}
                    <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-purple-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                    

                    
                    {/* Avatar */}
                    <div className="flex items-center gap-4 mb-4">
                      <div className="w-12 h-12 bg-gradient-to-r from-blue-400 to-purple-500 rounded-full flex items-center justify-center text-white font-bold text-lg">
                        {r.ime.charAt(0)}
                      </div>
                      <div>
                        <div
                          onClick={() => handleOpenModal(r)}
                          className="text-xl font-bold text-white hover:text-blue-300 transition-colors duration-300 cursor-pointer hover:scale-105 transform"
                        >
                          {r.ime}
                        </div>
                        <p className="text-zinc-300 text-sm">{r.pozicija}</p>
                      </div>
                    </div>

                    {/* Salary info */}
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-zinc-300">Osnovna satnica:</span>
                        <span className="text-green-400 font-bold text-lg">
                          {r.obicni ?? r.satnica} din/h
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-zinc-300">Prekovremena:</span>
                        <span className="text-yellow-400 font-bold">
                          {Math.round((r.obicni ?? r.satnica) * 1.2)} din/h
                        </span>
                      </div>
                    </div>

                    {/* Delete button */}
                    <motion.button
                      whileHover={{ scale: 1.2, rotate: 90 }}
                      whileTap={{ scale: 0.8 }}
                      onClick={() => handleDelete(r.id, r.ime)}
                      className="absolute top-4 right-4 text-red-400 hover:text-red-300 font-bold text-xl opacity-0 group-hover:opacity-100 transition-all duration-300 bg-red-900/50 rounded-full w-8 h-8 flex items-center justify-center hover:bg-red-800/70"
                      aria-label={`Obriši radnika ${r.ime}`}
                      title={`Obriši radnika ${r.ime}`}
                    >
                      ✕
                    </motion.button>

                    {/* Status indicator */}
                    <div className="absolute bottom-4 right-4">
                      <div className="w-3 h-3 bg-green-400 rounded-full animate-pulse"></div>
                    </div>
                  </div>
                </motion.div>
              ))
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Elegant Modal */}
      <AnimatePresence>
        {showModal && selectedRadnik && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={handleCloseModal}
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0, y: 50 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.8, opacity: 0, y: 50 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="backdrop-blur-2xl bg-white/10 border border-white/20 rounded-3xl p-8 shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
              style={{
                boxShadow: '0 25px 50px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 bg-gradient-to-r from-blue-400 to-purple-500 rounded-full flex items-center justify-center text-white font-bold text-2xl">
                    {selectedRadnik.ime.charAt(0)}
                  </div>
                  <div>
                    <h2 className="text-3xl font-bold text-white">{selectedRadnik.ime}</h2>
                    <p className="text-zinc-300 text-lg">{selectedRadnik.pozicija}</p>
                  </div>
                </div>
                <motion.button
                  whileHover={{ scale: 1.1, rotate: 90 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={handleCloseModal}
                  className="text-white hover:text-red-400 text-3xl font-bold transition-colors duration-300"
                >
                  ✕
                </motion.button>
              </div>

              {/* Content */}
              <div className="space-y-6">
                {/* Current Info */}
                <div className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-2xl p-6">
                  <h3 className="text-xl font-bold text-white mb-4">Trenutne Informacije</h3>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <span className="text-zinc-300">Osnovna satnica:</span>
                      <div className="text-green-400 font-bold text-lg">
                        {selectedRadnik.obicni ?? selectedRadnik.satnica} din/h
                      </div>
                    </div>
                    <div>
                      <span className="text-zinc-300">Prekovremena satnica:</span>
                      <div className="text-yellow-400 font-bold text-lg">
                        {Math.round((selectedRadnik.obicni ?? selectedRadnik.satnica) * 1.2)} din/h
                      </div>
                    </div>
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-2xl p-6">
                  <h3 className="text-xl font-bold text-white mb-4">Brze Akcije</h3>
                  <div className="grid md:grid-cols-2 gap-4">
                                         <motion.button
                       whileHover={{ scale: 1.05 }}
                       whileTap={{ scale: 0.95 }}
                       onClick={handleViewSatnice}
                       className="backdrop-blur-xl bg-gradient-to-r from-blue-600/80 to-blue-700/80 hover:from-blue-700/90 hover:to-blue-800/90 text-white px-6 py-4 text-lg font-bold rounded-2xl shadow-2xl hover:shadow-blue-500/40 transition-all duration-500 border border-white/20"
                       style={{
                         boxShadow: '0 10px 30px rgba(59, 130, 246, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
                       }}
                     >
                       📊 Vidi Satnice
                     </motion.button>
                     <motion.button
                       whileHover={{ scale: 1.05 }}
                       whileTap={{ scale: 0.95 }}
                       onClick={handleEditDetails}
                       className="backdrop-blur-xl bg-gradient-to-r from-purple-600/80 to-purple-700/80 hover:from-purple-700/90 hover:to-purple-800/90 text-white px-6 py-4 text-lg font-bold rounded-2xl shadow-2xl hover:shadow-purple-500/40 transition-all duration-500 border border-white/20"
                       style={{
                         boxShadow: '0 10px 30px rgba(147, 51, 234, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
                       }}
                     >
                       ⚙️ Uredi Detalje
                     </motion.button>
                  </div>
                </div>

                {/* Warning */}
                <div className="backdrop-blur-xl bg-yellow-500/10 border border-yellow-500/20 rounded-2xl p-4">
                  <div className="flex items-center gap-3">
                    <div className="text-2xl">⚠️</div>
                    <div>
                      <div className="text-yellow-300 font-semibold">Napomena</div>
                      <div className="text-zinc-300 text-sm">
                        Za detaljne izmene satnica, koristi dugme "Uredi Detalje" ili poseti stranicu sa detaljima radnika.
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      </div>
    </PageWrapper>
  );
}
