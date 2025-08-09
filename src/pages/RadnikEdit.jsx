import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { motion, AnimatePresence } from "framer-motion";
import PageWrapper from "@/components/PageWrapper";

export default function RadnikEdit() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [ime, setIme] = useState("");
  const [pozicija, setPozicija] = useState("");
  const [obicni, setObicni] = useState("");
  const [specijalni, setSpecijalni] = useState("");
  const [dozvoliIzmenuOsnovne, setDozvoliIzmenuOsnovne] = useState(false);

  const [koristiZamenu, setKoristiZamenu] = useState(false);
  const [nazivZamene, setNazivZamene] = useState("");
  const [zamenskiObicni, setZamenskiObicni] = useState("");
  const [zamenskiSpecijalni, setZamenskiSpecijalni] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function fetchRadnik() {
      if (!id) {
        setError("ID radnika nije pronađen");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        
        const docRef = doc(db, "radnici", id);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
          const data = docSnap.data();
          setIme(data.ime || "");
          setPozicija(data.pozicija || "");
          setObicni(data.obicni?.toString() || "");
          setSpecijalni(data.specijalni?.toString() || "");

          if (data.zamenskiPosao) {
            setKoristiZamenu(true);
            setNazivZamene(data.zamenskiPosao.naziv || "");
            setZamenskiObicni(data.zamenskiPosao.obicni?.toString() || "");
            setZamenskiSpecijalni(data.zamenskiPosao.specijalni?.toString() || "");
          }
        } else {
          setError("Radnik nije pronađen u bazi podataka");
        }
      } catch (err) {
        console.error("Greška pri učitavanju radnika:", err);
        setError("Greška pri učitavanju podataka o radniku");
      } finally {
        setLoading(false);
      }
    }

    fetchRadnik();
  }, [id]);

  const handleSave = async () => {
    if (!ime.trim() || !pozicija.trim()) {
      alert("Molimo popunite ime i poziciju.");
      return;
    }

    const ob = Number(obicni);
    const sp = Number(specijalni);

    if (isNaN(ob) || ob <= 0 || isNaN(sp) || sp <= 0) {
      alert("Unesite validne osnovne satnice.");
      return;
    }

    const updateData = {
      ime: ime.trim(),
      pozicija: pozicija.trim(),
      obicni: ob,
      prekovremeni: Math.round(ob * 1.2),
      specijalni: sp,
    };

    if (koristiZamenu) {
      const zOb = Number(zamenskiObicni);
      const zSp = Number(zamenskiSpecijalni);
      const naziv = nazivZamene.trim();

      if (!naziv || isNaN(zOb) || zOb <= 0 || isNaN(zSp) || zSp <= 0) {
        alert("Unesite ispravan naziv i satnice za zamenski posao.");
        return;
      }

      updateData.zamenskiPosao = {
        naziv,
        obicni: zOb,
        prekovremeni: Math.round(zOb * 1.2),
        specijalni: zSp,
      };
    } else {
      updateData.zamenskiPosao = null;
    }

    try {
      setSaving(true);
      const docRef = doc(db, "radnici", id);
      await updateDoc(docRef, updateData);
      alert("Podaci uspešno ažurirani.");
      navigate("/radnici");
    } catch (err) {
      console.error("Greška pri ažuriranju:", err);
      alert("Došlo je do greške pri ažuriranju podataka.");
    } finally {
      setSaving(false);
    }
  };

  // Loading state
  if (loading) {
    return (
      <PageWrapper>
        <div className="flex items-center justify-center min-h-screen text-white">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center"
          >
            <div className="text-6xl mb-4">⏳</div>
            <h2 className="text-2xl font-bold">Učitavanje podataka o radniku...</h2>
            <p className="text-gray-300 mt-2">Molimo sačekajte</p>
          </motion.div>
        </div>
      </PageWrapper>
    );
  }

  // Error state
  if (error) {
    return (
      <PageWrapper>
        <div className="flex items-center justify-center min-h-screen text-white">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center max-w-md mx-auto p-8"
          >
            <div className="text-6xl mb-4">❌</div>
            <h2 className="text-2xl font-bold mb-4">Greška pri učitavanju</h2>
            <p className="text-gray-300 mb-6">{error}</p>
            <Button
              onClick={() => navigate("/radnici")}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg"
            >
              ← Nazad na listu radnika
            </Button>
          </motion.div>
        </div>
      </PageWrapper>
    );
  }

  const prekovremeni = obicni ? Math.round(Number(obicni) * 1.2) : "";

  return (
    <PageWrapper>
      <div className="p-10 max-w-6xl mx-auto text-white relative">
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
          <h1 className="text-7xl font-black mb-6 bg-gradient-to-r from-blue-400 via-purple-500 via-pink-500 to-cyan-400 bg-clip-text text-transparent drop-shadow-2xl leading-tight py-2">
            Uredi Radnika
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
          className="mb-12"
        >
          <div className="backdrop-blur-xl bg-white/10 border border-white/20 rounded-3xl p-8 shadow-2xl"
               style={{
                 boxShadow: '0 8px 32px rgba(31, 38, 135, 0.37), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
               }}>
            <div className="flex items-center gap-6 mb-6">
              <div className="w-16 h-16 bg-gradient-to-r from-blue-400 to-purple-500 rounded-full flex items-center justify-center text-white font-bold text-2xl">
                {ime.charAt(0) || "?"}
              </div>
              <div>
                <h2 className="text-3xl font-bold text-white">{ime || "Nepoznato ime"}</h2>
                <p className="text-zinc-300 text-lg">{pozicija || "Nepoznata pozicija"}</p>
              </div>
            </div>
            
            <div className="grid md:grid-cols-2 gap-6">
              <motion.div
                whileHover={{ scale: 1.02 }}
                className="space-y-3"
              >
                <Label className="text-lg font-semibold text-white">Ime i prezime</Label>
                <Input 
                  value={ime} 
                  onChange={(e) => setIme(e.target.value)}
                  placeholder="Unesite ime i prezime"
                  className="backdrop-blur-xl bg-white/10 border-2 border-white/20 text-white text-lg px-6 py-4 rounded-2xl focus:border-blue-400 focus:ring-4 focus:ring-blue-400/30 transition-all duration-300"
                  style={{
                    boxShadow: 'inset 0 2px 4px rgba(0, 0, 0, 0.1)'
                  }}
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
                  placeholder="Unesite poziciju"
                  className="backdrop-blur-xl bg-white/10 border-2 border-white/20 text-white text-lg px-6 py-4 rounded-2xl focus:border-purple-400 focus:ring-4 focus:ring-purple-400/30 transition-all duration-300"
                  style={{
                    boxShadow: 'inset 0 2px 4px rgba(0, 0, 0, 0.1)'
                  }}
                />
              </motion.div>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.6 }}
          className="mb-12"
        >
          <div className="backdrop-blur-xl bg-white/10 border border-white/20 rounded-3xl p-8 shadow-2xl"
               style={{
                 boxShadow: '0 8px 32px rgba(31, 38, 135, 0.37), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
               }}>
            <h2 className="text-3xl font-bold text-center mb-8 text-transparent bg-gradient-to-r from-green-400 to-blue-400 bg-clip-text">
              Osnovne Satnice
            </h2>

            <div className="flex items-center justify-center gap-4 mb-8">
              <Switch
                id="osnovnaSwitch"
                checked={dozvoliIzmenuOsnovne}
                onCheckedChange={setDozvoliIzmenuOsnovne}
                className="data-[state=checked]:bg-green-500"
              />
              <Label htmlFor="osnovnaSwitch" className="text-lg font-semibold text-white">
                Omogući izmenu osnovne satnice
              </Label>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              <motion.div
                whileHover={{ scale: 1.02 }}
                className="space-y-3"
              >
                <Label className="text-lg font-semibold text-green-300">Obična satnica</Label>
                <Input
                  type="number"
                  min={0}
                  value={obicni}
                  onChange={(e) => setObicni(e.target.value)}
                  disabled={!dozvoliIzmenuOsnovne}
                  placeholder="npr. 300"
                  className="backdrop-blur-xl bg-white/10 border-2 border-white/20 text-white text-lg px-6 py-4 rounded-2xl focus:border-green-400 focus:ring-4 focus:ring-green-400/30 transition-all duration-300"
                  style={{
                    boxShadow: 'inset 0 2px 4px rgba(0, 0, 0, 0.1)'
                  }}
                />
              </motion.div>
              
              <motion.div
                whileHover={{ scale: 1.02 }}
                className="space-y-3"
              >
                <Label className="text-lg font-semibold text-yellow-300">Prekovremena satnica</Label>
                <Input
                  value={prekovremeni}
                  disabled
                  className="backdrop-blur-xl bg-white/10 border-2 border-white/20 text-white text-lg px-6 py-4 rounded-2xl font-bold"
                  style={{
                    boxShadow: 'inset 0 2px 4px rgba(0, 0, 0, 0.1)'
                  }}
                />
              </motion.div>
              
              <motion.div
                whileHover={{ scale: 1.02 }}
                className="space-y-3"
              >
                <Label className="text-lg font-semibold text-purple-300">Specijalna satnica</Label>
                <Input
                  type="number"
                  min={0}
                  value={specijalni}
                  onChange={(e) => setSpecijalni(e.target.value)}
                  placeholder="npr. 450"
                  className="backdrop-blur-xl bg-white/10 border-2 border-white/20 text-white text-lg px-6 py-4 rounded-2xl focus:border-purple-400 focus:ring-4 focus:ring-purple-400/30 transition-all duration-300"
                  style={{
                    boxShadow: 'inset 0 2px 4px rgba(0, 0, 0, 0.1)'
                  }}
                />
              </motion.div>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.9 }}
          className="mb-12"
        >
          <div className="backdrop-blur-xl bg-white/10 border border-white/20 rounded-3xl p-8 shadow-2xl"
               style={{
                 boxShadow: '0 8px 32px rgba(31, 38, 135, 0.37), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
               }}>
            <div className="flex items-center justify-center gap-4 mb-8">
              <Switch
                id="zamenskiSwitch"
                checked={koristiZamenu}
                onCheckedChange={setKoristiZamenu}
                className="data-[state=checked]:bg-purple-500"
              />
              <Label htmlFor="zamenskiSwitch" className="text-lg font-semibold text-white">
                Ovaj radnik može raditi zamenski posao
              </Label>
            </div>

            <AnimatePresence>
              {koristiZamenu && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.5 }}
                  className="overflow-hidden"
                >
                  <div className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-2xl p-6">
                    <h3 className="text-2xl font-bold text-center mb-6 text-transparent bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text">
                      Satnice za Zamenski Posao
                    </h3>
                    
                    <div className="grid md:grid-cols-2 gap-6 mb-6">
                      <motion.div
                        whileHover={{ scale: 1.02 }}
                        className="space-y-3"
                      >
                        <Label className="text-lg font-semibold text-white">Naziv zamenskog posla</Label>
                        <Input
                          value={nazivZamene}
                          onChange={(e) => setNazivZamene(e.target.value)}
                          placeholder="npr. teren"
                          className="backdrop-blur-xl bg-white/10 border-2 border-white/20 text-white text-lg px-6 py-4 rounded-2xl focus:border-blue-400 focus:ring-4 focus:ring-blue-400/30 transition-all duration-300"
                          style={{
                            boxShadow: 'inset 0 2px 4px rgba(0, 0, 0, 0.1)'
                          }}
                        />
                      </motion.div>
                    </div>
                    
                    <div className="grid md:grid-cols-2 gap-6">
                      <motion.div
                        whileHover={{ scale: 1.02 }}
                        className="space-y-3"
                      >
                        <Label className="text-lg font-semibold text-purple-300">Zamenska obična satnica</Label>
                        <Input
                          type="number"
                          min={0}
                          value={zamenskiObicni}
                          onChange={(e) => setZamenskiObicni(e.target.value)}
                          placeholder="npr. 350"
                          className="backdrop-blur-xl bg-white/10 border-2 border-white/20 text-white text-lg px-6 py-4 rounded-2xl focus:border-purple-400 focus:ring-4 focus:ring-purple-400/30 transition-all duration-300"
                          style={{
                            boxShadow: 'inset 0 2px 4px rgba(0, 0, 0, 0.1)'
                          }}
                        />
                      </motion.div>
                      
                      <motion.div
                        whileHover={{ scale: 1.02 }}
                        className="space-y-3"
                      >
                        <Label className="text-lg font-semibold text-pink-300">Zamenska specijalna satnica</Label>
                        <Input
                          type="number"
                          min={0}
                          value={zamenskiSpecijalni}
                          onChange={(e) => setZamenskiSpecijalni(e.target.value)}
                          placeholder="npr. 500"
                          className="backdrop-blur-xl bg-white/10 border-2 border-white/20 text-white text-lg px-6 py-4 rounded-2xl focus:border-pink-400 focus:ring-4 focus:ring-pink-400/30 transition-all duration-300"
                          style={{
                            boxShadow: 'inset 0 2px 4px rgba(0, 0, 0, 0.1)'
                          }}
                        />
                      </motion.div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 1.2 }}
          className="flex justify-center gap-4"
        >
          <motion.div
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <Button
              onClick={() => navigate("/radnici")}
              disabled={saving}
              className="backdrop-blur-xl bg-gradient-to-r from-gray-600/80 to-gray-700/80 hover:from-gray-700/90 hover:to-gray-800/90 text-white px-8 py-4 text-xl font-bold rounded-2xl shadow-2xl hover:shadow-gray-500/40 transition-all duration-500 border border-white/20"
              style={{
                boxShadow: '0 10px 30px rgba(75, 85, 99, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
              }}
            >
              ❌ Otkaži
            </Button>
          </motion.div>

          <motion.div
            whileHover={{ scale: 1.05, rotateY: 5 }}
            whileTap={{ scale: 0.95 }}
          >
            <Button
              onClick={handleSave}
              disabled={saving || !ime.trim() || !pozicija.trim() || !obicni || !specijalni}
              className="backdrop-blur-xl bg-gradient-to-r from-blue-600/80 to-blue-700/80 hover:from-blue-700/90 hover:to-blue-800/90 text-white px-16 py-6 text-2xl font-bold rounded-2xl shadow-2xl hover:shadow-blue-500/40 transition-all duration-500 border border-white/20 disabled:opacity-50 disabled:cursor-not-allowed"
              style={{
                boxShadow: '0 10px 30px rgba(59, 130, 246, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
              }}
            >
              {saving ? "💾 Čuvanje..." : "💾 Sačuvaj Izmene"}
            </Button>
          </motion.div>
        </motion.div>
      </div>
    </PageWrapper>
  );
} 