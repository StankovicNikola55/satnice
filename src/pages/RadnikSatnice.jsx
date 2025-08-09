import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { doc, getDoc, collection, query, where, getDocs, orderBy } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { motion } from "framer-motion";
import PageWrapper from "@/components/PageWrapper";
import { Button } from "@/components/ui/button";

export default function RadnikSatnice() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [radnik, setRadnik] = useState(null);
  const [satnice, setSatnice] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function fetchRadnikAndSatnice() {
      if (!id) {
        setError("ID radnika nije pronađen");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);

        // Fetch worker details
        const radnikRef = doc(db, "radnici", id);
        const radnikSnap = await getDoc(radnikRef);

        if (!radnikSnap.exists()) {
          setError("Radnik nije pronađen u bazi podataka");
          setLoading(false);
          return;
        }

        const radnikData = radnikSnap.data();
        setRadnik({ id: radnikSnap.id, ...radnikData });

        // Fetch worker's time entries
        const satniceRef = collection(db, "satnice");
        const satniceQuery = query(
          satniceRef,
          where("radnikId", "==", id),
          orderBy("datum", "desc")
        );
        const satniceSnapshot = await getDocs(satniceQuery);

        const satniceData = satniceSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));

        setSatnice(satniceData);
      } catch (err) {
        console.error("Greška pri učitavanju podataka:", err);
        setError("Greška pri učitavanju podataka o radniku i satnicama");
      } finally {
        setLoading(false);
      }
    }

    fetchRadnikAndSatnice();
  }, [id]);

  const formatDate = (date) => {
    if (!date) return "N/A";
    const d = date.toDate ? date.toDate() : new Date(date);
    return d.toLocaleDateString('sr-RS');
  };

  const formatTime = (time) => {
    if (!time) return "N/A";
    const t = time.toDate ? time.toDate() : new Date(time);
    return t.toLocaleTimeString('sr-RS', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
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
            <h2 className="text-2xl font-bold">Učitavanje satnica...</h2>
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

  return (
    <PageWrapper>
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
          <h1 className="text-7xl font-black mb-6 bg-gradient-to-r from-blue-400 via-purple-500 via-pink-500 to-cyan-400 bg-clip-text text-transparent drop-shadow-2xl leading-tight py-2">
            Satnice Radnika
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

        {/* Worker Info */}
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
                {radnik?.ime?.charAt(0) || "?"}
              </div>
              <div>
                <h2 className="text-3xl font-bold text-white">{radnik?.ime || "Nepoznato ime"}</h2>
                <p className="text-zinc-300 text-lg">{radnik?.pozicija || "Nepoznata pozicija"}</p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Time Entries */}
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
              Istorija Satnica
            </h2>

            {satnice.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-6xl mb-4">📅</div>
                <h3 className="text-xl font-semibold mb-2">Nema unetih satnica</h3>
                <p className="text-gray-300">Ovaj radnik još uvek nema unetih satnica.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-white/20">
                      <th className="py-4 px-6 font-semibold">Datum</th>
                      <th className="py-4 px-6 font-semibold">Početak</th>
                      <th className="py-4 px-6 font-semibold">Kraj</th>
                      <th className="py-4 px-6 font-semibold">Ukupno sati</th>
                      <th className="py-4 px-6 font-semibold">Tip</th>
                    </tr>
                  </thead>
                  <tbody>
                    {satnice.map((satnica, index) => (
                      <motion.tr
                        key={satnica.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, delay: index * 0.1 }}
                        className="border-b border-white/10 hover:bg-white/5 transition-colors"
                      >
                        <td className="py-4 px-6">{formatDate(satnica.datum)}</td>
                        <td className="py-4 px-6">{formatTime(satnica.pocetak)}</td>
                        <td className="py-4 px-6">{formatTime(satnica.kraj)}</td>
                        <td className="py-4 px-6">{satnica.ukupnoSati || "N/A"}</td>
                        <td className="py-4 px-6">
                          <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                            satnica.tip === 'specijalni' 
                              ? 'bg-purple-500/20 text-purple-300' 
                              : 'bg-blue-500/20 text-blue-300'
                          }`}>
                            {satnica.tip === 'specijalni' ? 'Specijalni' : 'Obični'}
                          </span>
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </motion.div>

        {/* Back Button */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.9 }}
          className="flex justify-center"
        >
          <Button
            onClick={() => navigate("/radnici")}
            className="backdrop-blur-xl bg-gradient-to-r from-blue-600/80 to-blue-700/80 hover:from-blue-700/90 hover:to-blue-800/90 text-white px-8 py-4 text-xl font-bold rounded-2xl shadow-2xl hover:shadow-blue-500/40 transition-all duration-500 border border-white/20"
            style={{
              boxShadow: '0 10px 30px rgba(59, 130, 246, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
            }}
          >
            ← Nazad na listu radnika
          </Button>
        </motion.div>
      </div>
    </PageWrapper>
  );
} 