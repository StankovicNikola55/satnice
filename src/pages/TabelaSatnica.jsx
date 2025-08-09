// src/pages/TabelaSatnica.jsx
import { useEffect, useState, useCallback, useMemo } from "react";
import { db } from "@/lib/firebase";
import {
  collection,
  addDoc,
  onSnapshot,
  serverTimestamp,
  doc,
  getDoc,
  deleteDoc,
  query,
  where,
  getDocs,
} from "firebase/firestore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import PageWrapper from "@/components/PageWrapper";
import { motion, AnimatePresence } from "framer-motion";

const DAYS_IN_MONTH = 31;
const getCurrentMonth = () => {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
};
const getNazivDana = (datumStr) => {
  const dani = ["nedelja", "ponedeljak", "utorak", "sreda", "četvrtak", "petak", "subota"];
  const datum = new Date(datumStr);
  return dani[datum.getDay()];
};

export default function TabelaSatnica() {
  const [radnici, setRadnici] = useState([]);
  const [satnice, setSatnice] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalData, setModalData] = useState({
    radnikId: "",
    ime: "",
    dan: 0,
    obicni: "",
    prekovremeni: "",
    specijalni: "",
    koristiZamenski: false,
    nazivUnosa: "", // Custom name for the entry
    naIntervenciji: false, // Whether employee was on emergency call duty
    intervencijaSati: "", // Hours spent on intervention
    intervencijaSatnica: "", // Hourly rate for intervention (din per hour)
  });
  const [mesec, setMesec] = useState(getCurrentMonth());

  // Optimized data fetching with proper cleanup
  useEffect(() => {
    let unsubscribeRadnici, unsubscribeSatnice;
    
    try {
      // Subscribe to radnici
      unsubscribeRadnici = onSnapshot(
        collection(db, "radnici"), 
        (snapshot) => {
          setRadnici(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
        },
        (error) => {
          console.error('Radnici listener error:', error);
        }
      );

      // Subscribe to satnice
      unsubscribeSatnice = onSnapshot(
        collection(db, "satnice"), 
        (snapshot) => {
          setSatnice(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
        },
        (error) => {
          console.error('Satnice listener error:', error);
        }
      );

      setLoading(false);
    } catch (err) {
      console.error('Data fetching setup error:', err);
      setLoading(false);
    }

    return () => {
      if (unsubscribeRadnici) unsubscribeRadnici();
      if (unsubscribeSatnice) unsubscribeSatnice();
    };
  }, []);

    // Reset modal data when modal opens - optimized to prevent input lag
  useEffect(() => {
    if (modalOpen && !loading) {
      // Use requestAnimationFrame for better performance and avoid blocking input
      const focusTimer = requestAnimationFrame(() => {
        const nazivInput = document.querySelector('input[type="text"]');
        if (nazivInput && document.activeElement !== nazivInput) {
          nazivInput.focus();
          nazivInput.select();
        }
      });

      return () => cancelAnimationFrame(focusTimer);
    }
  }, [modalOpen, loading]);

  // Optimized onChange handlers to prevent input lag
  const handleModalDataChange = useCallback((field, value) => {
    setModalData(prev => ({ ...prev, [field]: value }));
  }, []);

  // Memoized computations to prevent re-renders during input
  const memoizedSatniceData = useMemo(() => {
    const data = {};
    radnici.forEach((radnik) => {
      const dnevneSatnice = satnice.filter(
        (s) => s.radnikId === radnik.id && s.datum?.startsWith(mesec)
      );
      const dani = {};
      dnevneSatnice.forEach((s) => {
        const dan = new Date(s.datum).getDate();
        if (!dani[dan]) dani[dan] = [];
        dani[dan].push(s);
      });
      const ukupno = dnevneSatnice.reduce(
        (sum, s) => sum + (s.obicni || 0) + (s.prekovremeni || 0) + (s.specijalni || 0) + (s.intervencijaSati || 0), 0
      );
      data[radnik.id] = { dani, ukupno, dnevneSatnice };
    });
    return data;
  }, [radnici, satnice, mesec]);

  const handleModalSave = async () => {
    const { radnikId, ime, dan, koristiZamenski, nazivUnosa } = modalData;
    if (!radnikId) return alert("Greška: Radnik nije validan.");
    
    // Check if any hours are entered
    const obicniCheck = parseFloat(modalData.obicni) || 0;
    const prekovremeniCheck = parseFloat(modalData.prekovremeni) || 0;
    const specijalniCheck = parseFloat(modalData.specijalni) || 0;
    const intervencijaSatiCheck = parseFloat(modalData.intervencijaSati) || 0;
    const ukupnoSati = obicniCheck + prekovremeniCheck + specijalniCheck + intervencijaSatiCheck;
    
    if (ukupnoSati === 0) {
      alert("Greška: Morate uneti bar jedan sat da biste sačuvali unos.");
      return;
    }

    const [year, month] = mesec.split("-");
    const datumStr = `${year}-${month}-${String(dan).padStart(2, "0")}`;
    const datum = new Date(datumStr);
    const danUNedelji = datum.getDay();

    let obicni = parseFloat(modalData.obicni) || 0;
    let prekovremeni = parseFloat(modalData.prekovremeni) || 0;
    let ukupno = obicni + prekovremeni;

    if (danUNedelji === 0 || danUNedelji === 6) {
      prekovremeni = ukupno;
      obicni = 0;
    } else if (ukupno > 8) {
      obicni = 8;
      prekovremeni = ukupno - 8;
    }

    try {
      const radnikDoc = await getDoc(doc(db, "radnici", radnikId));
      if (!radnikDoc.exists()) return alert("Radnik nije pronađen.");
      const radnik = radnikDoc.data();

      let satnicaObicni = radnik.obicni || 0;
      let satnicaPrekovremeni = radnik.prekovremeni || 0;
      let satnicaSpecijalni = radnik.specijalni || 0;

      let nazivZamenskog = "";
      if (koristiZamenski && radnik.zamenskiObicni) {
        satnicaObicni = radnik.zamenskiObicni;
        satnicaPrekovremeni = radnik.zamenskiObicni * 1.2;
        satnicaSpecijalni = radnik.zamenskiSpecijalni || 0;
        nazivZamenskog =
          typeof radnik.zamenskiPosao === "object"
            ? radnik.zamenskiPosao?.naziv || "Nepoznat"
            : String(radnik.zamenskiPosao || "");
      }

      const tipPoslaFinal = koristiZamenski ? "Zamenski posao" : "Osnovni posao";
      const nazivUnosaFinal = nazivUnosa || "Unos";

      await addDoc(collection(db, "satnice"), {
        radnikId,
        ime,
        datum: datumStr,
        godina: year,
        mesec: month,
        obicni,
        prekovremeni,
        specijalni: Math.max(parseFloat(modalData.specijalni) || 0, 0),
        tipPosla: tipPoslaFinal,
        nazivZamenskog,
        satnicaObicni,
        satnicaPrekovremeni,
        satnicaSpecijalni,
        nazivUnosa: nazivUnosaFinal,
        naIntervenciji: modalData.naIntervenciji,
        intervencijaSati: parseFloat(modalData.intervencijaSati) || 0,
        intervencijaSatnica: parseFloat(modalData.intervencijaSatnica) || 0,
        timestamp: serverTimestamp(),
      });

      setModalOpen(false);
    } catch (err) {
      console.error("Greška pri unosu satnice:", err);
      alert("Došlo je do greške pri unosu satnice.");
    }
  };

  const handleDeleteSatnica = async () => {
    try {
      const { radnikId, dan } = modalData;
      const [year, month] = mesec.split("-");
      const datumStr = `${year}-${month}-${String(dan).padStart(2, "0")}`;

      // Prvo proveri da li postoje unosi za taj dan
      const q = query(
        collection(db, "satnice"),
        where("radnikId", "==", radnikId),
        where("datum", "==", datumStr)
      );
      const snapshot = await getDocs(q);
      
      if (snapshot.empty) {
        alert("Nema satnica za taj dan.");
        return;
      }

      // Ako ima samo jedan unos, obriši ga
      if (snapshot.docs.length === 1) {
        await deleteDoc(doc(db, "satnice", snapshot.docs[0].id));
        alert("Satnica uspešno obrisana.");
        setModalOpen(false);
        return;
      }

      // Ako ima više unosa, prikaži listu za biranje
      const unosi = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));

      const unosZaBrisanje = prompt(
        `Izaberi unos za brisanje (1-${unosi.length}):\n` +
        unosi.map((unos, index) => 
          `${index + 1}. ${unos.nazivUnosa || "Unos"} - ${unos.obicni || 0}h obični, ${unos.prekovremeni || 0}h prekovremeni, ${unos.specijalni || 0}h specijalni`
        ).join('\n')
      );

      if (!unosZaBrisanje) return;

      const index = parseInt(unosZaBrisanje) - 1;
      if (index >= 0 && index < unosi.length) {
        await deleteDoc(doc(db, "satnice", unosi[index].id));
        alert("Satnica uspešno obrisana.");
        setModalOpen(false);
      } else {
        alert("Nevažeći izbor.");
      }
    } catch (err) {
      console.error("Greška pri brisanju satnice:", err);
      alert("Došlo je do greške pri brisanju satnice.");
    }
  };

  const handleDeleteAllSatniceForDay = async () => {
    try {
      const { radnikId, dan } = modalData;
      const [year, month] = mesec.split("-");
      const datumStr = `${year}-${month}-${String(dan).padStart(2, "0")}`;

      const q = query(
        collection(db, "satnice"),
        where("radnikId", "==", radnikId),
        where("datum", "==", datumStr)
      );
      const snapshot = await getDocs(q);
      if (snapshot.empty) {
        alert("Satnica za taj dan nije pronađena.");
        return;
      }

      for (const docSnap of snapshot.docs) {
        await deleteDoc(doc(db, "satnice", docSnap.id));
      }

      alert("Sve satnice za taj dan uspešno obrisane.");
      setModalOpen(false);
    } catch (err) {
      console.error("Greška pri brisanju satnica:", err);
      alert("Došlo je do greške pri brisanju satnica.");
    }
  };

  const meseciLatinica = [
    "Januar", "Februar", "Mart", "April", "Maj", "Jun",
    "Jul", "Avgust", "Septembar", "Oktobar", "Novembar", "Decembar"
  ];

  const godine = Array.from({ length: 6 }, (_, i) => new Date().getFullYear() - 2 + i);
  const meseciOpcije = Array.from({ length: 12 }, (_, i) => ({
    label: meseciLatinica[i],
    value: String(i + 1).padStart(2, "0"),
  }));

  const selectedGodina = useMemo(() => mesec.split("-")[0], [mesec]);
  const selectedMesec = useMemo(() => mesec.split("-")[1], [mesec]);

  // Show loading state
  if (loading) {
    return (
      <PageWrapper>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
            <p className="text-white text-lg">Učitavanje podataka...</p>
          </div>
        </div>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper>
      <div className={loading ? "pointer-events-none opacity-50" : ""}>
      <style>{`
        select {
          z-index: 10;
        }
        select:focus {
          outline: none;
        }
        select option {
          background-color: #1f2937 !important;
          color: white !important;
          z-index: 1000 !important;
        }
        select option:hover {
          background-color: #374151 !important;
        }
        select option:checked {
          background-color: #3b82f6 !important;
        }
        select {
          transform-origin: top left !important;
        }
        select:focus {
          transform-origin: top left !important;
        }
        select option {
          position: relative !important;
          top: auto !important;
          bottom: auto !important;
        }
        .dropdown-select {
          position: relative !important;
        }
        .dropdown-select option {
          position: static !important;
        }
        select {
          direction: ltr;
        }
        select option {
          direction: ltr;
        }
        select:focus {
          outline: none;
        }
        select::-ms-expand {
          display: none;
        }
        select {
          -webkit-appearance: none;
          -moz-appearance: none;
          appearance: none;
        }
        select:focus option {
          background-color: #374151 !important;
        }
        select option:checked {
          background: linear-gradient(0deg, #3b82f6 0%, #3b82f6 100%) !important;
        }
        select option:hover {
          background: linear-gradient(0deg, #374151 0%, #374151 100%) !important;
        }
        select {
          direction: ltr !important;
        }
        select option {
          direction: ltr !important;
        }
        select:focus {
          outline: none;
        }
        select::-ms-expand {
          display: none;
        }
        select {
          -webkit-appearance: none;
          -moz-appearance: none;
          appearance: none;
        }
        select:focus option {
          background-color: #374151 !important;
        }
        select option:checked {
          background: linear-gradient(0deg, #3b82f6 0%, #3b82f6 100%) !important;
        }
        select option:hover {
          background: linear-gradient(0deg, #374151 0%, #374151 100%) !important;
        }
        select {
          direction: ltr !important;
        }
        select option {
          direction: ltr !important;
        }
        select:focus {
          outline: none;
        }
        select::-ms-expand {
          display: none;
        }
        select {
          -webkit-appearance: none;
          -moz-appearance: none;
          appearance: none;
        }
        select:focus option {
          background-color: #374151 !important;
        }
        select option:checked {
          background: linear-gradient(0deg, #3b82f6 0%, #3b82f6 100%) !important;
        }
        select option:hover {
          background: linear-gradient(0deg, #374151 0%, #374151 100%) !important;
        }
        select {
          direction: ltr !important;
        }
        select option {
          direction: ltr !important;
        }
        select:focus {
          outline: none;
        }
        select::-ms-expand {
          display: none;
        }
        select {
          -webkit-appearance: none;
          -moz-appearance: none;
          appearance: none;
        }
        select:focus option {
          background-color: #374151 !important;
        }
        select option:checked {
          background: linear-gradient(0deg, #3b82f6 0%, #3b82f6 100%) !important;
        }
        select option:hover {
          background: linear-gradient(0deg, #374151 0%, #374151 100%) !important;
        }
        select {
          direction: ltr !important;
        }
        select option {
          direction: ltr !important;
        }
        select:focus {
          outline: none;
        }
        select::-ms-expand {
          display: none;
        }
        select {
          -webkit-appearance: none;
          -moz-appearance: none;
          appearance: none;
        }
        select:focus option {
          background-color: #374151 !important;
        }
        select option:checked {
          background: linear-gradient(0deg, #3b82f6 0%, #3b82f6 100%) !important;
        }
        select option:hover {
          background: linear-gradient(0deg, #374151 0%, #374151 100%) !important;
        }
        select {
          direction: ltr !important;
        }
        select option {
          direction: ltr !important;
        }
        select:focus {
          outline: none;
        }
        select::-ms-expand {
          display: none;
        }
        select {
          -webkit-appearance: none;
          -moz-appearance: none;
          appearance: none;
        }
        select:focus option {
          background-color: #374151 !important;
        }
        select option:checked {
          background: linear-gradient(0deg, #3b82f6 0%, #3b82f6 100%) !important;
        }
        select option:hover {
          background: linear-gradient(0deg, #374151 0%, #374151 100%) !important;
        }
        select {
          direction: ltr !important;
        }
        select option {
          direction: ltr !important;
        }
        select:focus {
          outline: none;
        }
        select::-ms-expand {
          display: none;
        }
        select {
          -webkit-appearance: none;
          -moz-appearance: none;
          appearance: none;
        }
        select:focus option {
          background-color: #374151 !important;
        }
        select option:checked {
          background: linear-gradient(0deg, #3b82f6 0%, #3b82f6 100%) !important;
        }
        select option:hover {
          background: linear-gradient(0deg, #374151 0%, #374151 100%) !important;
        }
        select {
          direction: ltr !important;
        }
        select option {
          direction: ltr !important;
        }
        select:focus {
          outline: none;
        }
        select::-ms-expand {
          display: none;
        }
        select {
          -webkit-appearance: none;
          -moz-appearance: none;
          appearance: none;
        }
        select:focus option {
          background-color: #374151 !important;
        }
        select option:checked {
          background: linear-gradient(0deg, #3b82f6 0%, #3b82f6 100%) !important;
        }
        select option:hover {
          background: linear-gradient(0deg, #374151 0%, #374151 100%) !important;
        }
        select {
          direction: ltr !important;
        }
        select option {
          direction: ltr !important;
        }
        select:focus {
          outline: none;
        }
        select::-ms-expand {
          display: none;
        }
        select {
          -webkit-appearance: none;
          -moz-appearance: none;
          appearance: none;
        }
        select:focus option {
          background-color: #374151 !important;
        }
        select option:checked {
          background: linear-gradient(0deg, #3b82f6 0%, #3b82f6 100%) !important;
        }
        select option:hover {
          background: linear-gradient(0deg, #374151 0%, #374151 100%) !important;
        }
        select {
          direction: ltr !important;
        }
        select option {
          direction: ltr !important;
        }
        select:focus {
          outline: none;
        }
        select::-ms-expand {
          display: none;
        }
        select {
          -webkit-appearance: none;
          -moz-appearance: none;
          appearance: none;
        }
        select:focus option {
          background-color: #374151 !important;
        }
        select option:checked {
          background: linear-gradient(0deg, #3b82f6 0%, #3b82f6 100%) !important;
        }
        select option:hover {
          background: linear-gradient(0deg, #374151 0%, #374151 100%) !important;
        }
        select {
          direction: ltr !important;
        }
        select option {
          direction: ltr !important;
        }
        select:focus {
          outline: none;
        }
        select::-ms-expand {
          display: none;
        }
        select {
          -webkit-appearance: none;
          -moz-appearance: none;
          appearance: none;
        }
        select:focus option {
          background-color: #374151 !important;
        }
        select option:checked {
          background: linear-gradient(0deg, #3b82f6 0%, #3b82f6 100%) !important;
        }
        select option:hover {
          background: linear-gradient(0deg, #374151 0%, #374151 100%) !important;
        }
        select {
          direction: ltr !important;
        }
        select option {
          direction: ltr !important;
        }
        select:focus {
          outline: none;
        }
        select::-ms-expand {
          display: none;
        }
        select {
          -webkit-appearance: none;
          -moz-appearance: none;
          appearance: none;
        }
        select:focus option {
          background-color: #374151 !important;
        }
        select option:checked {
          background: linear-gradient(0deg, #3b82f6 0%, #3b82f6 100%) !important;
        }
        select option:hover {
          background: linear-gradient(0deg, #374151 0%, #374151 100%) !important;
        }
        select {
          direction: ltr !important;
        }
        select option {
          direction: ltr !important;
        }
        select:focus {
          outline: none;
        }
        select::-ms-expand {
          display: none;
        }
        select {
          -webkit-appearance: none;
          -moz-appearance: none;
          appearance: none;
        }
        select:focus option {
          background-color: #374151 !important;
        }
        select option:checked {
          background: linear-gradient(0deg, #3b82f6 0%, #3b82f6 100%) !important;
        }
        select option:hover {
          background: linear-gradient(0deg, #374151 0%, #374151 100%) !important;
        }
        select {
          direction: ltr !important;
        }
        select option {
          direction: ltr !important;
        }
        select:focus {
          outline: none;
        }
        select::-ms-expand {
          display: none;
        }
        select {
          -webkit-appearance: none;
          -moz-appearance: none;
          appearance: none;
        }
        select:focus option {
          background-color: #374151 !important;
        }
        select option:checked {
          background: linear-gradient(0deg, #3b82f6 0%, #3b82f6 100%) !important;
        }
        select option:hover {
          background: linear-gradient(0deg, #374151 0%, #374151 100%) !important;
        }
        select {
          direction: ltr !important;
        }
        select option {
          direction: ltr !important;
        }
        select:focus {
          outline: none;
        }
        select::-ms-expand {
          display: none;
        }
        select {
          -webkit-appearance: none;
          -moz-appearance: none;
          appearance: none;
        }
        select:focus option {
          background-color: #374151 !important;
        }
        select option:checked {
          background: linear-gradient(0deg, #3b82f6 0%, #3b82f6 100%) !important;
        }
        select option:hover {
          background: linear-gradient(0deg, #374151 0%, #374151 100%) !important;
        }
        select {
          direction: ltr !important;
        }
        select option {
          direction: ltr !important;
        }
        select:focus {
          outline: none;
        }
        select::-ms-expand {
          display: none;
        }
        select {
          -webkit-appearance: none;
          -moz-appearance: none;
          appearance: none;
        }
        select:focus option {
          background-color: #374151 !important;
        }
        select option:checked {
          background: linear-gradient(0deg, #3b82f6 0%, #3b82f6 100%) !important;
        }
        select option:hover {
          background: linear-gradient(0deg, #374151 0%, #374151 100%) !important;
        }
        select {
          direction: ltr !important;
        }
        select option {
          direction: ltr !important;
        }
        select:focus {
          outline: none;
        }
        select::-ms-expand {
          display: none;
        }
        select {
          -webkit-appearance: none;
          -moz-appearance: none;
          appearance: none;
        }
        select:focus option {
          background-color: #374151 !important;
        }
        select option:checked {
          background: linear-gradient(0deg, #3b82f6 0%, #3b82f6 100%) !important;
        }
        select option:hover {
          background: linear-gradient(0deg, #374151 0%, #374151 100%) !important;
        }
        select {
          direction: ltr !important;
        }
        select option {
          direction: ltr !important;
        }
        select:focus {
          outline: none;
        }
        select::-ms-expand {
          display: none;
        }
        select {
          -webkit-appearance: none;
          -moz-appearance: none;
          appearance: none;
        }
        select:focus option {
          background-color: #374151 !important;
        }
        select option:checked {
          background: linear-gradient(0deg, #3b82f6 0%, #3b82f6 100%) !important;
        }
        select option:hover {
          background: linear-gradient(0deg, #374151 0%, #374151 100%) !important;
        }
        select {
          direction: ltr !important;
        }
        select option {
          direction: ltr !important;
        }
        select:focus {
          outline: none;
        }
        select::-ms-expand {
          display: none;
        }
        select {
          -webkit-appearance: none;
          -moz-appearance: none;
          appearance: none;
        }
        select:focus option {
          background-color: #374151 !important;
        }
        select option:checked {
          background: linear-gradient(0deg, #3b82f6 0%, #3b82f6 100%) !important;
        }
        select option:hover {
          background: linear-gradient(0deg, #374151 0%, #374151 100%) !important;
        }
        select {
          direction: ltr !important;
        }
        select option {
          direction: ltr !important;
        }
        select:focus {
          outline: none;
        }
        select::-ms-expand {
          display: none;
        }
        select {
          -webkit-appearance: none;
          -moz-appearance: none;
          appearance: none;
        }
        select:focus option {
          background-color: #374151 !important;
        }
        select option:checked {
          background: linear-gradient(0deg, #3b82f6 0%, #3b82f6 100%) !important;
        }
        select option:hover {
          background: linear-gradient(0deg, #374151 0%, #374151 100%) !important;
        }
        select {
          direction: ltr !important;
        }
        select option {
          direction: ltr !important;
        }
        select:focus {
          outline: none;
        }
        select::-ms-expand {
          display: none;
        }
        select {
          -webkit-appearance: none;
          -moz-appearance: none;
          appearance: none;
        }
        select:focus option {
          background-color: #374151 !important;
        }
        select option:checked {
          background: linear-gradient(0deg, #3b82f6 0%, #3b82f6 100%) !important;
        }
        select option:hover {
          background: linear-gradient(0deg, #374151 0%, #374151 100%) !important;
        }
        select {
          direction: ltr !important;
        }
        select option {
          direction: ltr !important;
        }
        select:focus {
          outline: none;
        }
        select::-ms-expand {
          display: none;
        }
        select {
          -webkit-appearance: none;
          -moz-appearance: none;
          appearance: none;
        }
        select:focus option {
          background-color: #374151 !important;
        }
        select option:checked {
          background: linear-gradient(0deg, #3b82f6 0%, #3b82f6 100%) !important;
        }
        select option:hover {
          background: linear-gradient(0deg, #374151 0%, #374151 100%) !important;
        }
        select {
          direction: ltr !important;
        }
        select option {
          direction: ltr !important;
        }
        select:focus {
          outline: none;
        }
        select::-ms-expand {
          display: none;
        }
        select {
          -webkit-appearance: none;
          -moz-appearance: none;
          appearance: none;
        }
        select:focus option {
          background-color: #374151 !important;
        }
        select option:checked {
          background: linear-gradient(0deg, #3b82f6 0%, #3b82f6 100%) !important;
        }
        select option:hover {
          background: linear-gradient(0deg, #374151 0%, #374151 100%) !important;
        }
        select {
          direction: ltr !important;
        }
        select option {
          direction: ltr !important;
        }
        select:focus {
          outline: none;
        }
        select::-ms-expand {
          display: none;
        }
        select {
          -webkit-appearance: none;
          -moz-appearance: none;
          appearance: none;
        }
        select:focus option {
          background-color: #374151 !important;
        }
        select option:checked {
          background: linear-gradient(0deg, #3b82f6 0%, #3b82f6 100%) !important;
        }
        select option:hover {
          background: linear-gradient(0deg, #374151 0%, #374151 100%) !important;
        }
        select {
          direction: ltr !important;
        }
        select option {
          direction: ltr !important;
        }
        select:focus {
          outline: none;
        }
        select::-ms-expand {
          display: none;
        }
        select {
          -webkit-appearance: none;
          -moz-appearance: none;
          appearance: none;
        }
        select:focus option {
          background-color: #374151 !important;
        }
        select option:checked {
          background: linear-gradient(0deg, #3b82f6 0%, #3b82f6 100%) !important;
        }
        select option:hover {
          background: linear-gradient(0deg, #374151 0%, #374151 100%) !important;
        }
        select {
          direction: ltr !important;
        }
        select option {
          direction: ltr !important;
        }
        select:focus {
          outline: none;
        }
        select::-ms-expand {
          display: none;
        }
        select {
          -webkit-appearance: none;
          -moz-appearance: none;
          appearance: none;
        }
        select:focus option {
          background-color: #374151 !important;
        }
        select option:checked {
          background: linear-gradient(0deg, #3b82f6 0%, #3b82f6 100%) !important;
        }
        select option:hover {
          background: linear-gradient(0deg, #374151 0%, #374151 100%) !important;
        }
        select {
          direction: ltr !important;
        }
        select option {
          direction: ltr !important;
        }
        select:focus {
          outline: none;
        }
        select::-ms-expand {
          display: none;
        }
        select {
          -webkit-appearance: none;
          -moz-appearance: none;
          appearance: none;
        }
        select:focus option {
          background-color: #374151 !important;
        }
        select option:checked {
          background: linear-gradient(0deg, #3b82f6 0%, #3b82f6 100%) !important;
        }
        select option:hover {
          background: linear-gradient(0deg, #374151 0%, #374151 100%) !important;
        }
        select {
          direction: ltr !important;
        }
        select option {
          direction: ltr !important;
        }
        select:focus {
          outline: none;
        }
        select::-ms-expand {
          display: none;
        }
        select {
          -webkit-appearance: none;
          -moz-appearance: none;
          appearance: none;
        }
        select:focus option {
          background-color: #374151 !important;
        }
        select option:checked {
          background: linear-gradient(0deg, #3b82f6 0%, #3b82f6 100%) !important;
        }
        select option:hover {
          background: linear-gradient(0deg, #374151 0%, #374151 100%) !important;
        }
      `}</style>
      <div className="overflow-auto text-white p-10 text-lg relative">
        {/* Animated background particles */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-20 left-10 w-2 h-2 bg-blue-400 rounded-full animate-pulse"></div>
          <div className="absolute top-40 right-20 w-1 h-1 bg-purple-400 rounded-full animate-ping"></div>
          <div className="absolute bottom-20 left-1/4 w-3 h-3 bg-cyan-400 rounded-full animate-bounce"></div>
          <div className="absolute top-1/2 right-1/3 w-1 h-1 bg-pink-400 rounded-full animate-pulse"></div>
        </div>
        
        <div className="text-center mb-12 relative z-10">
          <motion.h1 
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, type: "spring" }}
                            className="text-7xl font-black mb-6 bg-gradient-to-r from-blue-400 via-purple-500 via-pink-500 to-cyan-400 bg-clip-text text-transparent drop-shadow-2xl leading-tight py-2"
            style={{
              textShadow: '0 0 30px rgba(59, 130, 246, 0.5), 0 0 60px rgba(147, 51, 234, 0.3)'
            }}
          >
            Evidencija Satnica
          </motion.h1>
          <motion.div 
            initial={{ width: 0 }}
            animate={{ width: "200px" }}
            transition={{ duration: 1.5, delay: 0.5 }}
            className="h-1 bg-gradient-to-r from-blue-400 via-purple-500 to-cyan-400 mx-auto rounded-full shadow-lg"
            style={{
              boxShadow: '0 0 20px rgba(59, 130, 246, 0.5), 0 0 40px rgba(147, 51, 234, 0.3)'
            }}
          ></motion.div>
        </div>

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.3 }}
        className="mb-12"
      >
        <div className="backdrop-blur-xl bg-white/10 border border-white/20 rounded-3xl p-8 shadow-2xl relative z-50"
             style={{
               boxShadow: '0 8px 32px rgba(31, 38, 135, 0.37), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
             }}>
          <h2 className="text-3xl font-bold text-center mb-8 text-transparent bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text">
            Pregled za: {meseciLatinica[parseInt(selectedMesec) - 1]} {selectedGodina}
          </h2>
          
          <div className="flex justify-center gap-8 flex-wrap">
            <motion.div
              whileHover={{ scale: 1.02 }}
              className="flex items-center gap-4"
            >
              <label htmlFor="godina" className="text-lg font-semibold text-white">Godina:</label>
              <div className="relative">
                <select
                  id="godina"
                  value={selectedGodina}
                  onChange={(e) => setMesec(`${e.target.value}-${selectedMesec}`)}
                  className="backdrop-blur-xl bg-white/10 border-2 border-white/20 text-white text-lg px-6 py-4 pr-12 rounded-2xl focus:border-blue-400 focus:ring-4 focus:ring-blue-400/30 transition-all duration-300 dropdown-select"
                  style={{
                    boxShadow: 'inset 0 2px 4px rgba(0, 0, 0, 0.1)'
                  }}
                >
                  {godine.map((g) => (
                    <option key={g} value={g} className="bg-zinc-800 text-white">{g}</option>
                  ))}
                </select>
                <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>
            </motion.div>
            
            <motion.div
              whileHover={{ scale: 1.02 }}
              className="flex items-center gap-4"
            >
              <label htmlFor="mesec" className="text-lg font-semibold text-white">Mesec:</label>
              <div className="relative">
                <select
                  id="mesec"
                  value={selectedMesec}
                  onChange={(e) => setMesec(`${selectedGodina}-${e.target.value}`)}
                  className="backdrop-blur-xl bg-white/10 border-2 border-white/20 text-white text-lg px-6 py-4 pr-12 rounded-2xl focus:border-purple-400 focus:ring-4 focus:ring-purple-400/30 transition-all duration-300 dropdown-select"
                  style={{
                    boxShadow: 'inset 0 2px 4px rgba(0, 0, 0, 0.1)'
                  }}
                >
                  {meseciOpcije.map((m) => (
                    <option key={m.value} value={m.value} className="bg-zinc-800 text-white">{m.label}</option>
                  ))}
                </select>
                <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.5 }}
          className="rounded-3xl border border-white/20 overflow-x-auto backdrop-blur-xl bg-white/5 shadow-2xl"
          style={{
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
          }}
        >
          <table className="w-full text-base text-center">
            <thead className="sticky top-0 z-10 backdrop-blur-xl bg-white/10 text-white shadow-lg">
              <tr>
                <th className="border-2 border-zinc-600 px-8 py-6 text-left text-xl font-bold bg-gradient-to-r from-blue-900/50 to-purple-900/50">Radnik</th>
                {[...Array(DAYS_IN_MONTH)].map((_, i) => {
                  const datumStr = `${selectedGodina}-${selectedMesec}-${String(i + 1).padStart(2, "0")}`;
                  const dan = getNazivDana(datumStr);
                  const isWeekend = dan === "nedelja" || dan === "subota";
                  return (
                    <th key={i + 1} className={`border-2 border-zinc-600 px-4 py-4 text-lg min-w-[130px] font-semibold ${isWeekend ? 'bg-gradient-to-r from-red-900/30 to-orange-900/30' : 'bg-gradient-to-r from-green-900/30 to-blue-900/30'}`}>
                      <div className="flex flex-col">
                        <span className="text-sm text-zinc-300">Dan {i + 1}</span>
                        <span className={`text-xs ${isWeekend ? 'text-red-300' : 'text-green-300'}`}>({dan})</span>
                      </div>
                    </th>
                  );
                })}
                <th className="border-2 border-zinc-600 px-8 py-6 text-xl font-bold bg-gradient-to-r from-purple-900/50 to-cyan-900/50">Ukupno sati</th>
              </tr>
            </thead>
            <tbody>
              {radnici.map((radnik) => {
                const { dani, ukupno, dnevneSatnice } = memoizedSatniceData[radnik.id] || { dani: {}, ukupno: 0, dnevneSatnice: [] };

                return (
                  <tr key={radnik.id} className="hover:bg-gradient-to-r hover:from-zinc-800 hover:to-zinc-700 transition-all duration-300 group">
                    <td className="border-2 border-zinc-600 px-8 py-6 text-left font-bold text-lg bg-gradient-to-r from-zinc-800/50 to-zinc-700/50 group-hover:from-zinc-700 group-hover:to-zinc-600 transition-all">
                      <div className="flex items-center gap-3">
                        <div className="w-3 h-3 bg-gradient-to-r from-blue-400 to-purple-500 rounded-full"></div>
                        {radnik.ime}
                      </div>
                    </td>
                    {[...Array(DAYS_IN_MONTH)].map((_, i) => {
                      const dan = i + 1;
                      const unosi = dani[dan] || [];
                      const sum = unosi.reduce((total, unos) => 
                        total + (unos.obicni || 0) + (unos.prekovremeni || 0) + (unos.specijalni || 0) + (unos.intervencijaSati || 0), 0
                      );
                      const datumStr = `${selectedGodina}-${selectedMesec}-${String(dan).padStart(2, "0")}`;
                      const danUNedelji = new Date(datumStr).getDay();
                      const isWeekend = danUNedelji === 0 || danUNedelji === 6;
                      
                      let boja = "bg-gradient-to-br from-zinc-900 to-zinc-800";
                      if (sum > 0) {
                        if (sum > 12) boja = "bg-gradient-to-br from-red-600 to-orange-600 shadow-lg";
                        else if (sum > 8) boja = "bg-gradient-to-br from-yellow-600 to-orange-600 shadow-md";
                        else boja = "bg-gradient-to-br from-green-600 to-blue-600 shadow-md";
                      }

                                              return (
                          <td key={dan} className={`border border-white/10 px-3 py-4 ${isWeekend ? 'bg-white/5' : ''}`}>
                            <motion.div
                              whileHover={{ 
                                scale: 1.1, 
                                rotateY: 10, 
                                rotateX: 5,
                                z: 50 
                              }}
                              whileTap={{ scale: 0.95 }}
                              className={cn("rounded-2xl text-sm font-semibold text-white cursor-pointer p-3 transition-all duration-500 hover:shadow-2xl", boja)}
                              style={{
                                transformStyle: 'preserve-3d',
                                perspective: '1000px'
                              }}
                              onClick={() => {
                                if (loading) {
                                  alert("Molimo sačekajte da se podaci učitaju...");
                                  return;
                                }
                                setModalData({
                                  radnikId: radnik.id,
                                  ime: radnik.ime,
                                  dan,
                                  obicni: "",
                                  prekovremeni: "",
                                  specijalni: "",
                                  tipPosla: "",
                                  koristiZamenski: false,
                                  nazivUnosa: "",
                                  naIntervenciji: false,
                                  intervencijaSati: "",
                                  intervencijaSatnica: "",
                                });
                                if (loading) {
                                  alert("Molimo sačekajte da se podaci učitaju...");
                                  return;
                                }
                                setModalOpen(true);
                              }}
                          >
                            {sum > 0 ? (
                              <div className="space-y-2 text-sm leading-tight">
                                {unosi.map((unos, index) => (
                                  <div key={index} className="border border-blue-400/30 rounded-lg p-2 relative group bg-black/20 backdrop-blur-sm">
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        if (confirm(`Da li želiš da obrišeš unos "${unos.nazivUnosa || "Unos"}"?`)) {
                                          deleteDoc(doc(db, "satnice", unos.id));
                                        }
                                      }}
                                      className="absolute top-1 right-1 text-red-400 hover:text-red-300 text-xs opacity-0 group-hover:opacity-100 transition-all duration-200 bg-red-900/50 rounded-full w-5 h-5 flex items-center justify-center hover:bg-red-800/70"
                                      title="Obriši ovaj unos"
                                    >
                                      ✕
                                    </button>
                                    <div className="text-blue-200 text-xs font-bold mb-1">
                                      {unos.nazivUnosa || "Unos"}
                                    </div>
                                    <div className="grid grid-cols-1 gap-0.5 leading-none" style={{ fontSize: 'clamp(8px, 2vw, 11px)' }}>
                                      <div className="text-green-300">Obični: {unos.obicni || 0}h</div>
                                      <div className="text-yellow-300">Prekovremeni: {unos.prekovremeni || 0}h</div>
                                      <div className="text-purple-300">Specijalni: {unos.specijalni || 0}h</div>
                                      {unos.naIntervenciji && (
                                        <div className="text-red-300">Intervencija: {unos.intervencijaSati || 0}h</div>
                                      )}
                                    </div>
                                  </div>
                                ))}
                                <div className="text-white font-bold text-xs bg-gradient-to-r from-blue-600/50 to-purple-600/50 rounded-lg p-1 text-center">
                                  Ukupno: {sum}h
                                </div>
                              </div>
                            ) : (
                              <div className="text-zinc-500 text-xs text-center">—</div>
                            )}
                          </motion.div>
                        </td>
                      );
                    })}
                    <td className="border-2 border-zinc-600 px-8 py-6 font-bold text-lg bg-gradient-to-r from-purple-900/50 to-cyan-900/50">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-white">{ukupno}h</div>
                        <div className="text-xs text-zinc-300">ukupno</div>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </motion.div>

        <AnimatePresence>
          {modalOpen && !loading && (
            <motion.div 
              key={`modal-${modalData.radnikId}-${modalData.dan}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            >
              <motion.div 
                initial={{ scale: 0.8, opacity: 0, y: 50 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.8, opacity: 0, y: 50 }}
                transition={{ type: "spring", damping: 25, stiffness: 300 }}
                className="backdrop-blur-2xl bg-white/10 rounded-3xl shadow-2xl p-8 w-full max-w-3xl relative border border-white/20"
                style={{
                  boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
                }}
              >
              <div className="text-center mb-8">
                <h2 className="text-4xl font-bold text-transparent bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text mb-2">
                  Detaljan unos za dan {modalData.dan}
                </h2>
                <div className="w-32 h-1 bg-gradient-to-r from-blue-400 to-purple-400 mx-auto rounded-full"></div>
              </div>

              <button
                onClick={() => setModalOpen(false)}
                className="absolute top-6 right-8 text-zinc-400 hover:text-red-400 text-4xl transition-colors duration-200 hover:scale-110"
              >
                &times;
              </button>

                             <div className="mb-8">
                 <div>
                   <label className="block mb-3 text-lg font-semibold text-white">Naziv unosa</label>
                   <Input
                     type="text"
                     value={modalData.nazivUnosa}
                     onChange={(e) => handleModalDataChange('nazivUnosa', e.target.value)}
                     onFocus={(e) => e.target.select()}
                     autoFocus
                     placeholder="Unesite naziv unosa (npr. Jutarnja smena, Popodnevna smena, itd.)"
                     className="backdrop-blur-xl bg-white/10 border-2 border-white/20 text-white text-lg px-6 py-4 rounded-2xl focus:border-blue-400 focus:ring-4 focus:ring-blue-400/30 transition-all duration-300"
                     style={{
                       boxShadow: 'inset 0 2px 4px rgba(0, 0, 0, 0.1)'
                     }}
                   />
                 </div>
               </div>

                             <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
                 <div>
                   <label className="block mb-3 text-lg font-semibold text-green-300">Obični sati</label>
                   <Input
                     type="number"
                     min={0}
                     value={modalData.obicni}
                     onChange={(e) => handleModalDataChange('obicni', e.target.value)}
                     className="backdrop-blur-xl bg-white/10 border-2 border-white/20 text-white text-lg px-6 py-4 rounded-2xl focus:border-green-400 focus:ring-4 focus:ring-green-400/30 transition-all duration-300"
                     style={{
                       boxShadow: 'inset 0 2px 4px rgba(0, 0, 0, 0.1)'
                     }}
                     placeholder="0"
                   />
                 </div>
                 <div>
                   <label className="block mb-3 text-lg font-semibold text-yellow-300">Prekovremeni sati</label>
                   <Input
                     type="number"
                     min={0}
                     value={modalData.prekovremeni}
                     onChange={(e) => handleModalDataChange('prekovremeni', e.target.value)}
                     className="backdrop-blur-xl bg-white/10 border-2 border-white/20 text-white text-lg px-6 py-4 rounded-2xl focus:border-yellow-400 focus:ring-4 focus:ring-yellow-400/30 transition-all duration-300"
                     style={{
                       boxShadow: 'inset 0 2px 4px rgba(0, 0, 0, 0.1)'
                     }}
                     placeholder="0"
                   />
                 </div>
                 <div>
                   <label className="block mb-3 text-lg font-semibold text-purple-300">Specijalni sati</label>
                   <Input
                     type="number"
                     min={0}
                     value={modalData.specijalni}
                     onChange={(e) => handleModalDataChange('specijalni', e.target.value)}
                     className="backdrop-blur-xl bg-white/10 border-2 border-white/20 text-white text-lg px-6 py-4 rounded-2xl focus:border-purple-400 focus:ring-4 focus:ring-purple-400/30 transition-all duration-300"
                     style={{
                       boxShadow: 'inset 0 2px 4px rgba(0, 0, 0, 0.1)'
                     }}
                     placeholder="0"
                   />
                 </div>
               </div>

               <div className="mt-6 p-4 border border-zinc-600 rounded-lg bg-zinc-800">
                 <div className="flex items-center gap-3 mb-4">
                   <input
                     type="checkbox"
                     id="naIntervenciji"
                     checked={modalData.naIntervenciji}
                     onChange={(e) => handleModalDataChange('naIntervenciji', e.target.checked)}
                     className="w-4 h-4 text-blue-600 bg-zinc-700 border-zinc-600 rounded focus:ring-blue-500"
                   />
                   <label htmlFor="naIntervenciji" className="text-white font-semibold">
                     Na intervenciji
                   </label>
                 </div>
                 
                 {modalData.naIntervenciji && (
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     <div>
                       <label className="block mb-2">Sati intervencije</label>
                       <Input
                         type="number"
                         min={0}
                         value={modalData.intervencijaSati}
                         onChange={(e) => handleModalDataChange('intervencijaSati', e.target.value)}
                         placeholder="Unesite broj sati"
                       />
                     </div>
                     <div>
                       <label className="block mb-2">Satnica intervencije (din/h)</label>
                       <Input
                         type="number"
                         min={0}
                         value={modalData.intervencijaSatnica}
                         onChange={(e) => handleModalDataChange('intervencijaSatnica', e.target.value)}
                         placeholder="Unesite satnicu"
                       />
                     </div>
                   </div>
                 )}
               </div>

              {radnici.length > 0 && modalData.radnikId && (() => {
                const radnik = radnici.find((r) => r.id === modalData.radnikId);
                if (radnik && radnik.zamenskiPosao) {
                  const naziv =
                    typeof radnik.zamenskiPosao === "object"
                      ? radnik.zamenskiPosao.naziv || "Nepoznat"
                      : String(radnik.zamenskiPosao);

                  return (
                    <div className="mt-6">
                      <label className="block mb-2">Izbor satnice</label>
                      <select
                        className="bg-zinc-800 border border-zinc-600 rounded-lg px-4 py-2 text-white w-full"
                        value={modalData.koristiZamenski ? "zamenski" : "osnovni"}
                        onChange={(e) =>
                          setModalData({
                            ...modalData,
                            koristiZamenski: e.target.value === "zamenski",
                          })
                        }
                      >
                        <option value="osnovni">Osnovna satnica</option>
                        <option value="zamenski">Zamenski posao: {naziv}</option>
                      </select>
                    </div>
                  );
                }
                return null;
              })()}

              <div className="flex justify-end mt-10 gap-6">
                <motion.div
                  whileHover={{ scale: 1.05, rotateY: 5 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Button
                    onClick={handleModalSave}
                    className="backdrop-blur-xl bg-gradient-to-r from-blue-600/80 to-blue-700/80 hover:from-blue-700/90 hover:to-blue-800/90 text-white px-12 py-5 text-xl font-bold rounded-2xl shadow-2xl hover:shadow-blue-500/40 transition-all duration-500 border border-white/20"
                    style={{
                      boxShadow: '0 10px 30px rgba(59, 130, 246, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
                    }}
                  >
                    💾 Sačuvaj
                  </Button>
                </motion.div>
                <motion.div
                  whileHover={{ scale: 1.05, rotateY: -5 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Button
                    onClick={handleDeleteSatnica}
                    className="backdrop-blur-xl bg-gradient-to-r from-red-600/80 to-red-700/80 hover:from-red-700/90 hover:to-red-800/90 text-white px-10 py-5 text-xl font-bold rounded-2xl shadow-2xl hover:shadow-red-500/40 transition-all duration-500 border border-white/20"
                    style={{
                      boxShadow: '0 10px 30px rgba(239, 68, 68, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
                    }}
                  >
                    🗑️ Obriši unos
                  </Button>
                </motion.div>
                <motion.div
                  whileHover={{ scale: 1.05, rotateY: 5 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Button
                    onClick={handleDeleteAllSatniceForDay}
                    className="backdrop-blur-xl bg-gradient-to-r from-red-800/80 to-red-900/80 hover:from-red-900/90 hover:to-red-950/90 text-white px-10 py-5 text-xl font-bold rounded-2xl shadow-2xl hover:shadow-red-500/40 transition-all duration-500 border border-white/20"
                    style={{
                      boxShadow: '0 10px 30px rgba(185, 28, 28, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
                    }}
                  >
                    🗑️ Obriši sve
                  </Button>
                </motion.div>
              </div>
            </motion.div>
          </motion.div>
        )}
        </AnimatePresence>
      </div>
      </div>
    </PageWrapper>
  );
}