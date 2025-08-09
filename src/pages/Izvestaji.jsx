import { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { db } from "@/lib/firebase";
import { collection, onSnapshot, addDoc, serverTimestamp, deleteDoc, doc, query, orderBy } from "firebase/firestore";
import { motion, AnimatePresence } from "framer-motion";
import PageWrapper from "@/components/PageWrapper";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend
} from "recharts";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";


const removeDiacritics = (str) =>
  str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "dj")
    .replace(/Đ/g, "Dj");

const getCurrentMonth = () => {
  const today = new Date();
  return {
    godina: today.getFullYear(),
    mesec: String(today.getMonth() + 1).padStart(2, "0"),
  };
};

export default function Izvestaji() {
  const [radnici, setRadnici] = useState([]);
  const [satnice, setSatnice] = useState([]);
  const [adjustments, setAdjustments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const { godina: defaultGodina, mesec: defaultMesec } = getCurrentMonth();
  const [godina, setGodina] = useState(defaultGodina);
  const [mesec, setMesec] = useState(defaultMesec);
  const [imeFilter, setImeFilter] = useState("");
  const [selectedRadnici, setSelectedRadnici] = useState([]);
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportType, setExportType] = useState("");
  const [showMoneyAdjustmentModal, setShowMoneyAdjustmentModal] = useState(false);
  const [selectedEmployeeForAdjustment, setSelectedEmployeeForAdjustment] = useState(null);
  const [adjustmentAmount, setAdjustmentAmount] = useState("");
  const [adjustmentComment, setAdjustmentComment] = useState("");
  const [adjustmentType, setAdjustmentType] = useState("add");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Refs for cleanup
  const unsubscribeRefs = useRef([]);

  // Optimized data fetching with error handling
  useEffect(() => {
    const unsubscribes = [];
    
    try {
      // Subscribe to radnici with ordering
      const radniciQuery = query(collection(db, "radnici"), orderBy("ime"));
      const radniciUnsubscribe = onSnapshot(radniciQuery, 
        (snapshot) => {
          setRadnici(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
        },
        (error) => {
          console.error('Radnici listener error:', error);
          // Don't show error if it's just a network issue
          if (error.code !== 'unavailable' && error.code !== 'failed-precondition') {
            setError('Greška pri učitavanju radnika');
          }
        }
      );
      unsubscribes.push(radniciUnsubscribe);

      // Subscribe to satnice
      const satniceQuery = query(collection(db, "satnice"), orderBy("datum", "desc"));
      const satniceUnsubscribe = onSnapshot(satniceQuery, 
        (snapshot) => {
          setSatnice(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
        },
        (error) => {
          console.error('Satnice listener error:', error);
          // Don't show error if it's just a network issue
          if (error.code !== 'unavailable' && error.code !== 'failed-precondition') {
            setError('Greška pri učitavanju satnica');
          }
        }
      );
      unsubscribes.push(satniceUnsubscribe);

      // Subscribe to adjustments
      const adjustmentsQuery = query(collection(db, "prilagodbeZarade"), orderBy("datum", "desc"));
      const adjustmentsUnsubscribe = onSnapshot(adjustmentsQuery, 
        (snapshot) => {
          setAdjustments(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
        },
        (error) => {
          console.error('Adjustments listener error:', error);
          // Don't show error if it's just a network issue
          if (error.code !== 'unavailable' && error.code !== 'failed-precondition') {
            setError('Greška pri učitavanju korekcija');
          }
        }
      );
      unsubscribes.push(adjustmentsUnsubscribe);

      setLoading(false);
      setError(null);
    } catch (err) {
      console.error('Data fetching setup error:', err);
      setError('Greška pri pokretanju aplikacije');
      setLoading(false);
    }

    // Store unsubscribe functions for cleanup
    unsubscribeRefs.current = unsubscribes;

    // Cleanup function
    return () => {
      unsubscribeRefs.current.forEach(unsubscribe => {
        if (unsubscribe && typeof unsubscribe === 'function') {
          unsubscribe();
        }
      });
      unsubscribeRefs.current = [];
    };
  }, []);

  const meseciLatinica = [
    "Januar", "Februar", "Mart", "April", "Maj", "Jun",
    "Jul", "Avgust", "Septembar", "Oktobar", "Novembar", "Decembar"
  ];

  const meseciOpcije = Array.from({ length: 12 }, (_, i) => ({
    label: meseciLatinica[i],
    value: String(i + 1).padStart(2, "0"),
  }));

  const godineOpcije = Array.from({ length: 10 }, (_, i) => new Date().getFullYear() - 5 + i);

  const filterPrefix = `${godina}-${mesec}`;
  const prikazMeseca = meseciLatinica[parseInt(mesec, 10) - 1];

  const resetujFiltere = () => setImeFilter("");

  const handleMoneyAdjustment = useCallback(async () => {
    if (isSubmitting) return; // Prevent double submission
    
    if (!selectedEmployeeForAdjustment || !adjustmentAmount || !adjustmentComment) {
      alert("Molimo popunite sva polja.");
      return;
    }

    const amount = parseFloat(adjustmentAmount);
    if (isNaN(amount) || amount <= 0) {
      alert("Molimo unesite validan iznos.");
      return;
    }

    setIsSubmitting(true);

    try {
      const adjustmentData = {
        radnikId: selectedEmployeeForAdjustment.id,
        radnikIme: selectedEmployeeForAdjustment.ime,
        iznos: adjustmentType === "add" ? amount : -amount,
        komentar: adjustmentComment.trim(),
        godina: godina,
        mesec: mesec,
        datum: serverTimestamp(),
        tip: adjustmentType
      };

      console.log('Attempting to save adjustment:', adjustmentData);
      const docRef = await addDoc(collection(db, "prilagodbeZarade"), adjustmentData);
      console.log('Successfully saved adjustment with ID:', docRef.id);
      
      // Reset form
      setAdjustmentAmount("");
      setAdjustmentComment("");
      setAdjustmentType("add");
      setSelectedEmployeeForAdjustment(null);
      setShowMoneyAdjustmentModal(false);
      
      alert("Korekcija zarade uspešno sačuvana!");
    } catch (error) {
      console.error("Greška pri čuvanju korekcije:", error);
      console.error("Error details:", {
        message: error.message,
        code: error.code,
        stack: error.stack
      });
      alert("Greška pri čuvanju korekcije zarade.");
    } finally {
      setIsSubmitting(false);
    }
  }, [selectedEmployeeForAdjustment, adjustmentAmount, adjustmentComment, adjustmentType, godina, mesec, isSubmitting]);

  const handleDeleteAdjustment = useCallback(async (adjustmentId) => {
    if (!adjustmentId) {
      alert("Neispravan ID korekcije.");
      return;
    }

    if (confirm("Da li ste sigurni da želite da obrišete ovu korekciju?")) {
      try {
        await deleteDoc(doc(db, "prilagodbeZarade", adjustmentId));
        alert("Korekcija uspešno obrisana!");
      } catch (error) {
        console.error("Greška pri brisanju korekcije:", error);
        alert("Greška pri brisanju korekcije.");
      }
    }
  }, []);

  // Memoized data processing to prevent unnecessary recalculations
  const processedData = useMemo(() => {
    if (loading || error) return { tabelaRadnici: [], barData: [], totals: {} };

    const barData = [];
    let ukupnoObicni = 0, ukupnoPrekovremeni = 0, ukupnoSpecijalni = 0, ukupnoIntervencija = 0;

    const tabelaRadnici = radnici
      .map((radnik) => {
        const unosi = satnice.filter(
          (s) => s.radnikId === radnik.id && s.datum?.startsWith(filterPrefix)
        );

        let obicni = 0, prekovremeni = 0, specijalni = 0, intervencija = 0;
        let zaradaObicni = 0, zaradaPrekovremeni = 0, zaradaSpecijalni = 0, zaradaIntervencija = 0;

        unosi.forEach((s) => {
          const koristiZamenski = s.tipPosla === "Zamenski posao";

          const obicna = koristiZamenski
            ? Number(radnik?.zamenskiPosao?.obicni || 0)
            : Number(radnik?.obicni || 0);
          const prekovremena = koristiZamenski
            ? Number(radnik?.zamenskiPosao?.prekovremeni || 0)
            : Number(radnik?.prekovremeni || 0);
          const specijalna = koristiZamenski
            ? Number(radnik?.zamenskiPosao?.specijalni || 0)
            : Number(radnik?.specijalni || 0);

          const o = Number(s.obicni || 0);
          const p = Number(s.prekovremeni || 0);
          const sp = Number(s.specijalni || 0);
          const i = Number(s.intervencijaSati || 0);

          obicni += o;
          prekovremeni += p;
          specijalni += sp;
          intervencija += i;

          zaradaObicni += o * obicna;
          zaradaPrekovremeni += p * prekovremena;
          zaradaSpecijalni += sp * specijalna;
          zaradaIntervencija += i * Number(s.intervencijaSatnica || 0);
        });

        const ukupno = obicni + prekovremeni + specijalni + intervencija;
        const zarada = zaradaObicni + zaradaPrekovremeni + zaradaSpecijalni + zaradaIntervencija;

        // Add adjustments for this employee and month
        const employeeAdjustments = adjustments.filter(
          (adj) => adj.radnikId === radnik.id && adj.godina === godina && adj.mesec === mesec
        );
        const totalAdjustment = employeeAdjustments.reduce((sum, adj) => sum + (adj.iznos || 0), 0);
        const finalZarada = zarada + totalAdjustment;

        barData.push({ ime: removeDiacritics(radnik.ime), zarada: finalZarada });
        ukupnoObicni += obicni;
        ukupnoPrekovremeni += prekovremeni;
        ukupnoSpecijalni += specijalni;
        ukupnoIntervencija += intervencija;

        if (
          imeFilter &&
          !removeDiacritics(radnik.ime).toLowerCase().includes(removeDiacritics(imeFilter.toLowerCase()))
        ) {
          return null;
        }

        return {
          id: radnik.id,
          ime: radnik.ime,
          obicni,
          prekovremeni,
          specijalni,
          intervencija,
          ukupno,
          zarada,
          zaradaObicni,
          zaradaPrekovremeni,
          zaradaSpecijalni,
          zaradaIntervencija,
          korekcije: employeeAdjustments,
          ukupnaKorekcija: totalAdjustment,
          finalnaZarada: finalZarada,
        };
      })
      .filter(Boolean);

    return {
      tabelaRadnici,
      barData,
      totals: {
        ukupnoObicni,
        ukupnoPrekovremeni,
        ukupnoSpecijalni,
        ukupnoIntervencija
      }
    };
  }, [radnici, satnice, adjustments, godina, mesec, imeFilter, filterPrefix, loading, error]);

  // Destructure processed data
  const { tabelaRadnici, barData, totals } = processedData;
  const { ukupnoObicni, ukupnoPrekovremeni, ukupnoSpecijalni, ukupnoIntervencija } = totals;

  // Memoized chart data
  const pieData = useMemo(() => [
    { name: "Obicni", value: ukupnoObicni },
    { name: "Prekovremeni", value: ukupnoPrekovremeni },
    { name: "Specijalni", value: ukupnoSpecijalni },
    { name: "Intervencija", value: ukupnoIntervencija },
  ], [ukupnoObicni, ukupnoPrekovremeni, ukupnoSpecijalni, ukupnoIntervencija]);

  const pieColors = useMemo(() => ["#22c55e", "#eab308", "#a855f7", "#ef4444"], []);

  const eksportujPDF = (selectedEmployees = null) => {
    const employeesToExport = selectedEmployees || tabelaRadnici;
    const isAllEmployees = !selectedEmployees || selectedEmployees.length === tabelaRadnici.length;
    
    console.log('PDF Export Debug:', {
      selectedEmployees,
      employeesToExport,
      isAllEmployees,
      tabelaRadniciLength: tabelaRadnici.length
    });
    const doc = new jsPDF();
    let currentY = 16;
    
    // Only show main summary table if exporting all employees
    if (isAllEmployees) {
      doc.text(`Izvestaj za ${prikazMeseca} ${godina}`, 14, currentY);
      currentY += 6;
      
      autoTable(doc, {
        head: [["Radnik", "Obicni", "Prekovremeni", "Specijalni", "Intervencija", "Ukupno", "Korekcija", "Zarada"]],
        body: employeesToExport.map((r) => {
          const korekcijeText = r.korekcije.length > 0 
            ? r.korekcije.map(k => `${k.komentar} (${k.iznos > 0 ? '+' : ''}${k.iznos.toLocaleString()} RSD)`).join('; ')
            : '-';
          
          return [
            removeDiacritics(r.ime),
            `${r.obicni}h`,
            `${r.prekovremeni}h`,
            `${r.specijalni}h`,
            `${r.intervencija}h`,
            `${r.ukupno}h`,
            korekcijeText,
            `${r.finalnaZarada.toLocaleString()} RSD`
          ];
        }),
        startY: currentY,
      });
    }
    
    // Add detailed breakdown for each employee
    employeesToExport.forEach((r) => {
      const radnik = radnici.find(rad => rad.id === r.id);
      const unosi = satnice.filter(
        (s) => s.radnikId === radnik.id && s.datum?.startsWith(filterPrefix)
      ).sort((a, b) => new Date(a.datum) - new Date(b.datum));

      if (unosi.length > 0) {
        // Group entries by date
        const dani = {};
        unosi.forEach((unos) => {
          const dan = new Date(unos.datum).getDate();
          if (!dani[dan]) dani[dan] = [];
          dani[dan].push(unos);
        });

        // For single employee export, start from the top
        if (!isAllEmployees) {
          currentY = 16;
          doc.text(`Izvestaj za ${prikazMeseca} ${godina}`, 14, currentY);
          currentY += 6;
          doc.text(`Detaljni pregled za ${radnik.ime}`, 14, currentY);
          currentY += 6;
        } else {
          currentY = doc.lastAutoTable.finalY + 10;
          doc.text(`Detaljni pregled za ${radnik.ime}`, 14, currentY);
          currentY += 6;
        }

        const detaljniPodaci = [];
        let ukupnoZarada = 0;
        let ukupnoObicni = 0, ukupnoPrekovremeni = 0, ukupnoSpecijalni = 0, ukupnoIntervencija = 0;
        let ukupnoZaradaObicni = 0, ukupnoZaradaPrekovremeni = 0, ukupnoZaradaSpecijalni = 0, ukupnoZaradaIntervencija = 0;

        Object.keys(dani).sort((a, b) => parseInt(a) - parseInt(b)).forEach((dan) => {
          const unosiZaDan = dani[dan];
          let prviRed = true;

          unosiZaDan.forEach((unos) => {
            const koristiZamenski = unos.tipPosla === "Zamenski posao";
            const obicna = koristiZamenski
              ? Number(radnik?.zamenskiPosao?.obicni || 0)
              : Number(radnik?.obicni || 0);
            const prekovremena = koristiZamenski
              ? Number(radnik?.zamenskiPosao?.prekovremeni || 0)
              : Number(radnik?.prekovremeni || 0);
            const specijalna = koristiZamenski
              ? Number(radnik?.zamenskiPosao?.specijalni || 0)
              : Number(radnik?.specijalni || 0);

            const obicni = Number(unos.obicni || 0);
            const prekovremeni = Number(unos.prekovremeni || 0);
            const specijalni = Number(unos.specijalni || 0);
            const intervencijaSati = Number(unos.intervencijaSati || 0);
            const intervencijaSatnica = Number(unos.intervencijaSatnica || 0);

            const zaradaObicni = obicni * obicna;
            const zaradaPrekovremeni = prekovremeni * prekovremena;
            const zaradaSpecijalni = specijalni * specijalna;
            const zaradaIntervencija = intervencijaSati * intervencijaSatnica;
            const zaradaZaDan = zaradaObicni + zaradaPrekovremeni + zaradaSpecijalni + zaradaIntervencija;

            ukupnoZarada += zaradaZaDan;
            ukupnoObicni += obicni;
            ukupnoPrekovremeni += prekovremeni;
            ukupnoSpecijalni += specijalni;
            ukupnoIntervencija += intervencijaSati;
            ukupnoZaradaObicni += zaradaObicni;
            ukupnoZaradaPrekovremeni += zaradaPrekovremeni;
            ukupnoZaradaSpecijalni += zaradaSpecijalni;
            ukupnoZaradaIntervencija += zaradaIntervencija;

            const datum = `${dan}.${mesec}.${godina}`;
            const nazivUnosa = unos.nazivUnosa || "Unos";

            detaljniPodaci.push([
              prviRed ? datum : "",
              nazivUnosa,
              obicni > 0 ? `${obicni}h (${obicna} din/h) = ${zaradaObicni.toLocaleString()} din` : "",
              prekovremeni > 0 ? `${prekovremeni}h (${prekovremena} din/h) = ${zaradaPrekovremeni.toLocaleString()} din` : "",
              specijalni > 0 ? `${specijalni}h (${specijalna} din/h) = ${zaradaSpecijalni.toLocaleString()} din` : "",
              intervencijaSati > 0 ? `${intervencijaSati}h (${intervencijaSatnica} din/h) = ${zaradaIntervencija.toLocaleString()} din` : "",
              `${zaradaZaDan.toLocaleString()} din`
            ]);

            prviRed = false;
          });
        });

        // Add summary rows exactly like in the image
        detaljniPodaci.push([""]);
        detaljniPodaci.push(["UKUPNO SATI", "", `${ukupnoObicni}h`, `${ukupnoPrekovremeni}h`, `${ukupnoSpecijalni}h`, `${ukupnoIntervencija}h`, ""]);
        detaljniPodaci.push(["UKUPNO ZARADA", "", `${ukupnoZaradaObicni.toLocaleString()} din`, `${ukupnoZaradaPrekovremeni.toLocaleString()} din`, `${ukupnoZaradaSpecijalni.toLocaleString()} din`, `${ukupnoZaradaIntervencija.toLocaleString()} din`, `${ukupnoZarada.toLocaleString()} din`]);

        autoTable(doc, {
          head: [["Datum", "Naziv unosa", "Obicni", "Prekovremeni", "Specijalni", "Intervencija", "Zarada za dan"]],
          body: detaljniPodaci,
          startY: currentY,
        });

        // Add adjustments section if there are any
        const employeeAdjustments = adjustments.filter(
          (adj) => adj.radnikId === radnik.id && adj.godina === godina && adj.mesec === mesec
        );

        if (employeeAdjustments.length > 0) {
          currentY = doc.lastAutoTable.finalY + 10;
          doc.text(`Korekcije zarade za ${radnik.ime}`, 14, currentY);
          currentY += 6;

          const korekcijePodaci = [];

          employeeAdjustments.forEach((korekcija) => {
            const datum = korekcija.datum ? new Date(korekcija.datum.toDate()).toLocaleDateString('sr-RS') : 'N/A';
            korekcijePodaci.push([
              datum,
              korekcija.tip === 'add' ? 'Dodavanje' : 'Oduzimanje',
              `${korekcija.iznos > 0 ? '+' : ''}${korekcija.iznos.toLocaleString()} RSD`,
              korekcija.komentar
            ]);
          });

          // Add total adjustment
          const totalAdjustment = employeeAdjustments.reduce((sum, adj) => sum + (adj.iznos || 0), 0);
          korekcijePodaci.push([""]);
          korekcijePodaci.push(["UKUPNA KOREKCIJA", "", `${totalAdjustment > 0 ? '+' : ''}${totalAdjustment.toLocaleString()} RSD`, ""]);
          korekcijePodaci.push(["FINALNA ZARADA", "", `${ukupnoZarada + totalAdjustment} RSD`, ""]);

          autoTable(doc, {
            head: [["Datum", "Tip", "Iznos", "Komentar"]],
            body: korekcijePodaci,
            startY: currentY,
          });
        }
      }
    });
    
    const employeeNames = employeesToExport.map(r => removeDiacritics(r.ime)).join("_");
    doc.save(`Izvestaj_${employeeNames}_${prikazMeseca}_${godina}.pdf`);
  };

  const eksportujExcel = (selectedEmployees = null) => {
    const employeesToExport = selectedEmployees || tabelaRadnici;
    const isAllEmployees = !selectedEmployees || selectedEmployees.length === tabelaRadnici.length;
    const wb = XLSX.utils.book_new();
    
    // Only add main summary sheet if exporting all employees
    if (isAllEmployees) {
      const wsData = [
        ["Radnik", "Obicni", "Prekovremeni", "Specijalni", "Intervencija", "Ukupno", "Korekcija", "Zarada"]
      ];
      employeesToExport.forEach((r) => {
        const korekcijeText = r.korekcije.length > 0 
          ? r.korekcije.map(k => `${k.komentar} (${k.iznos > 0 ? '+' : ''}${k.iznos.toLocaleString()} RSD)`).join('; ')
          : '-';
        
        wsData.push([
          removeDiacritics(r.ime),
          r.obicni,
          r.prekovremeni,
          r.specijalni,
          r.intervencija,
          r.ukupno,
          korekcijeText,
          r.finalnaZarada
        ]);
      });
      const ws = XLSX.utils.aoa_to_sheet(wsData);
      XLSX.utils.book_append_sheet(wb, ws, "Pregled");
    }
    
    // Add detailed sheet for each employee
    employeesToExport.forEach((r) => {
      const radnik = radnici.find(rad => rad.id === r.id);
      const unosi = satnice.filter(
        (s) => s.radnikId === radnik.id && s.datum?.startsWith(filterPrefix)
      ).sort((a, b) => new Date(a.datum) - new Date(b.datum));

      if (unosi.length > 0) {
        // Group entries by date
        const dani = {};
        unosi.forEach((unos) => {
          const dan = new Date(unos.datum).getDate();
          if (!dani[dan]) dani[dan] = [];
          dani[dan].push(unos);
        });

        const detaljniPodaci = [
          [`Izvestaj za ${prikazMeseca} ${godina}`],
          [`Detaljni pregled za ${radnik.ime}`],
          [""],
          ["Datum", "Naziv unosa", "Obicni", "Prekovremeni", "Specijalni", "Intervencija", "Zarada za dan"]
        ];

        let ukupnoZarada = 0;
        let ukupnoObicni = 0, ukupnoPrekovremeni = 0, ukupnoSpecijalni = 0, ukupnoIntervencija = 0;
        let ukupnoZaradaObicni = 0, ukupnoZaradaPrekovremeni = 0, ukupnoZaradaSpecijalni = 0, ukupnoZaradaIntervencija = 0;

        Object.keys(dani).sort((a, b) => parseInt(a) - parseInt(b)).forEach((dan) => {
          const unosiZaDan = dani[dan];
          let prviRed = true;

          unosiZaDan.forEach((unos) => {
            const koristiZamenski = unos.tipPosla === "Zamenski posao";
            const obicna = koristiZamenski
              ? Number(radnik?.zamenskiPosao?.obicni || 0)
              : Number(radnik?.obicni || 0);
            const prekovremena = koristiZamenski
              ? Number(radnik?.zamenskiPosao?.prekovremeni || 0)
              : Number(radnik?.prekovremeni || 0);
            const specijalna = koristiZamenski
              ? Number(radnik?.zamenskiPosao?.specijalni || 0)
              : Number(radnik?.specijalni || 0);

            const obicni = Number(unos.obicni || 0);
            const prekovremeni = Number(unos.prekovremeni || 0);
            const specijalni = Number(unos.specijalni || 0);
            const intervencijaSati = Number(unos.intervencijaSati || 0);
            const intervencijaSatnica = Number(unos.intervencijaSatnica || 0);

            const zaradaObicni = obicni * obicna;
            const zaradaPrekovremeni = prekovremeni * prekovremena;
            const zaradaSpecijalni = specijalni * specijalna;
            const zaradaIntervencija = intervencijaSati * intervencijaSatnica;
            const zaradaZaDan = zaradaObicni + zaradaPrekovremeni + zaradaSpecijalni + zaradaIntervencija;

            ukupnoZarada += zaradaZaDan;
            ukupnoObicni += obicni;
            ukupnoPrekovremeni += prekovremeni;
            ukupnoSpecijalni += specijalni;
            ukupnoIntervencija += intervencijaSati;
            ukupnoZaradaObicni += zaradaObicni;
            ukupnoZaradaPrekovremeni += zaradaPrekovremeni;
            ukupnoZaradaSpecijalni += zaradaSpecijalni;
            ukupnoZaradaIntervencija += zaradaIntervencija;

            const datum = `${dan}.${mesec}.${godina}`;
            const nazivUnosa = unos.nazivUnosa || "Unos";

            detaljniPodaci.push([
              prviRed ? datum : "",
              nazivUnosa,
              obicni > 0 ? `${obicni}h (${obicna} din/h) = ${zaradaObicni.toLocaleString()} din` : "",
              prekovremeni > 0 ? `${prekovremeni}h (${prekovremena} din/h) = ${zaradaPrekovremeni.toLocaleString()} din` : "",
              specijalni > 0 ? `${specijalni}h (${specijalna} din/h) = ${zaradaSpecijalni.toLocaleString()} din` : "",
              intervencijaSati > 0 ? `${intervencijaSati}h (${intervencijaSatnica} din/h) = ${zaradaIntervencija.toLocaleString()} din` : "",
              `${zaradaZaDan.toLocaleString()} din`
            ]);

            prviRed = false;
          });
        });

         // Add summary rows exactly like in the image
         detaljniPodaci.push([""]);
         detaljniPodaci.push(["UKUPNO SATI", "", `${ukupnoObicni}h`, `${ukupnoPrekovremeni}h`, `${ukupnoSpecijalni}h`, `${ukupnoIntervencija}h`, ""]);
         detaljniPodaci.push(["UKUPNO ZARADA", "", `${ukupnoZaradaObicni.toLocaleString()} din`, `${ukupnoZaradaPrekovremeni.toLocaleString()} din`, `${ukupnoZaradaSpecijalni.toLocaleString()} din`, `${ukupnoZaradaIntervencija.toLocaleString()} din`, `${ukupnoZarada.toLocaleString()} din`]);

        const detaljniWs = XLSX.utils.aoa_to_sheet(detaljniPodaci);
        XLSX.utils.book_append_sheet(wb, detaljniWs, removeDiacritics(radnik.ime));

        // Add adjustments sheet if there are any
        const employeeAdjustments = adjustments.filter(
          (adj) => adj.radnikId === radnik.id && adj.godina === godina && adj.mesec === mesec
        );

        if (employeeAdjustments.length > 0) {
          const korekcijePodaci = [
            [`Korekcije zarade za ${radnik.ime} - ${prikazMeseca} ${godina}`],
            [""],
            ["Datum", "Tip", "Iznos", "Komentar"]
          ];

          employeeAdjustments.forEach((korekcija) => {
            const datum = korekcija.datum ? new Date(korekcija.datum.toDate()).toLocaleDateString('sr-RS') : 'N/A';
            korekcijePodaci.push([
              datum,
              korekcija.tip === 'add' ? 'Dodavanje' : 'Oduzimanje',
              korekcija.iznos,
              korekcija.komentar
            ]);
          });

          // Add total adjustment
          const totalAdjustment = employeeAdjustments.reduce((sum, adj) => sum + (adj.iznos || 0), 0);
          korekcijePodaci.push([""]);
          korekcijePodaci.push(["UKUPNA KOREKCIJA", "", totalAdjustment, ""]);
          korekcijePodaci.push(["FINALNA ZARADA", "", ukupnoZarada + totalAdjustment, ""]);

          const korekcijeWs = XLSX.utils.aoa_to_sheet(korekcijePodaci);
          XLSX.utils.book_append_sheet(wb, korekcijeWs, `${removeDiacritics(radnik.ime)}_Korekcije`);
        }
      }
    });
    
    const employeeNames = employeesToExport.map(r => removeDiacritics(r.ime)).join("_");
    const excelBuffer = XLSX.write(wb, { bookType: "xlsx", type: "array" });
    const file = new Blob([excelBuffer], { type: "application/octet-stream" });
    saveAs(file, `Izvestaj_${employeeNames}_${prikazMeseca}_${godina}.xlsx`);
  };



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
        <style>{`
        select option {
          background-color: #1f2937 !important;
          color: white !important;
        }
        select option:hover {
          background-color: #374151 !important;
        }
        select option:checked {
          background-color: #3b82f6 !important;
        }
      `}</style>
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
            Izveštaji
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
          <h2 className="text-3xl font-bold text-center mb-8 text-transparent bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text"
               style={{
                 textShadow: '0 0 20px rgba(59, 130, 246, 0.4), 0 0 40px rgba(147, 51, 234, 0.2)'
               }}>
            Pregled za: {prikazMeseca} {godina}
          </h2>
          
          <div className="flex justify-center gap-8 flex-wrap">
            <motion.div
              whileHover={{ scale: 1.02 }}
              className="flex items-center gap-4"
            >
              <label htmlFor="godina" className="text-lg font-semibold text-white">Godina:</label>
              <select
                id="godina"
                value={godina}
                onChange={(e) => setGodina(e.target.value)}
                className="backdrop-blur-xl bg-white/10 border-2 border-white/20 text-white text-lg px-6 py-4 rounded-2xl focus:border-blue-400 focus:ring-4 focus:ring-blue-400/30 transition-all duration-300"
                style={{
                  boxShadow: 'inset 0 2px 4px rgba(0, 0, 0, 0.1)'
                }}
              >
                {godineOpcije.map((g) => (
                  <option key={g} value={g} className="bg-zinc-800 text-white">{g}</option>
                ))}
              </select>
            </motion.div>
            
            <motion.div
              whileHover={{ scale: 1.02 }}
              className="flex items-center gap-4"
            >
              <label htmlFor="mesec" className="text-lg font-semibold text-white">Mesec:</label>
              <select
                id="mesec"
                value={mesec}
                onChange={(e) => setMesec(e.target.value)}
                className="backdrop-blur-xl bg-white/10 border-2 border-white/20 text-white text-lg px-6 py-4 rounded-2xl focus:border-purple-400 focus:ring-4 focus:ring-purple-400/30 transition-all duration-300"
                style={{
                  boxShadow: 'inset 0 2px 4px rgba(0, 0, 0, 0.1)'
                }}
              >
                {meseciOpcije.map((m) => (
                  <option key={m.value} value={m.value} className="bg-zinc-800 text-white">{m.label}</option>
                ))}
              </select>
            </motion.div>
            
            <motion.div
              whileHover={{ scale: 1.02 }}
              className="flex items-center gap-4"
            >
              <label htmlFor="imeFilter" className="text-lg font-semibold text-white">Filter:</label>
              <input
                id="imeFilter"
                type="text"
                value={imeFilter}
                onChange={(e) => setImeFilter(e.target.value)}
                placeholder="Unesite ime radnika..."
                className="backdrop-blur-xl bg-white/10 border-2 border-white/20 text-white text-lg px-6 py-4 rounded-2xl focus:border-green-400 focus:ring-4 focus:ring-green-400/30 transition-all duration-300"
                style={{
                  boxShadow: 'inset 0 2px 4px rgba(0, 0, 0, 0.1)'
                }}
              />
            </motion.div>
            
            <motion.div
              whileHover={{ scale: 1.05, rotateY: 5 }}
              whileTap={{ scale: 0.95 }}
            >
              <button
                onClick={resetujFiltere}
                className="backdrop-blur-xl bg-gradient-to-r from-red-600/80 to-red-700/80 hover:from-red-700/90 hover:to-red-800/90 text-white px-8 py-4 text-lg font-bold rounded-2xl shadow-2xl hover:shadow-red-500/40 transition-all duration-500 border border-white/20"
                style={{
                  boxShadow: '0 10px 30px rgba(239, 68, 68, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
                }}
              >
                🔄 Resetuj
              </button>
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
          <h3 className="text-2xl font-bold text-center mb-8 text-transparent bg-gradient-to-r from-green-400 to-blue-400 bg-clip-text"
               style={{
                 textShadow: '0 0 15px rgba(34, 197, 94, 0.4), 0 0 30px rgba(59, 130, 246, 0.2)'
               }}>
            Eksport Izveštaja
          </h3>
          
          <div className="flex justify-center gap-8">
            <motion.div
              whileHover={{ scale: 1.05, rotateY: 5 }}
              whileTap={{ scale: 0.95 }}
            >
              <button
                onClick={() => {
                  setExportType("pdf");
                  setShowExportModal(true);
                }}
                className="backdrop-blur-xl bg-gradient-to-r from-blue-600/80 to-blue-700/80 hover:from-blue-700/90 hover:to-blue-800/90 text-white px-12 py-6 text-xl font-bold rounded-2xl shadow-2xl hover:shadow-blue-500/40 transition-all duration-500 border border-white/20"
                style={{
                  boxShadow: '0 10px 30px rgba(59, 130, 246, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
                }}
              >
                📄 Eksportuj PDF
              </button>
            </motion.div>
            
            <motion.div
              whileHover={{ scale: 1.05, rotateY: 5 }}
              whileTap={{ scale: 0.95 }}
            >
              <button
                onClick={() => {
                  setExportType("excel");
                  setShowExportModal(true);
                }}
                className="backdrop-blur-xl bg-gradient-to-r from-green-600/80 to-green-700/80 hover:from-green-700/90 hover:to-green-800/90 text-white px-12 py-6 text-xl font-bold rounded-2xl shadow-2xl hover:shadow-green-500/40 transition-all duration-500 border border-white/20"
                style={{
                  boxShadow: '0 10px 30px rgba(34, 197, 94, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
                }}
              >
                📊 Eksportuj Excel
              </button>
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
        <div className="backdrop-blur-xl bg-white/10 border border-white/20 rounded-3xl overflow-hidden shadow-2xl"
             style={{
               boxShadow: '0 8px 32px rgba(31, 38, 135, 0.37), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
             }}>
          <div className="backdrop-blur-xl bg-white/10 p-6 border-b border-white/20 flex justify-between items-center">
            <h3 className="text-2xl font-bold text-center text-transparent bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text"
                 style={{
                   textShadow: '0 0 15px rgba(147, 51, 234, 0.4), 0 0 30px rgba(236, 72, 153, 0.2)'
                 }}>
              Detaljni Izveštaj
            </h3>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setShowMoneyAdjustmentModal(true)}
              className="backdrop-blur-xl bg-gradient-to-r from-green-600/80 to-green-700/80 hover:from-green-700/90 hover:to-green-800/90 text-white px-6 py-3 text-lg font-bold rounded-2xl shadow-2xl hover:shadow-green-500/40 transition-all duration-500 border border-white/20"
              style={{
                boxShadow: '0 10px 30px rgba(34, 197, 94, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
              }}
            >
              💰 Korekcija Zarade
            </motion.button>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="backdrop-blur-xl bg-white/10">
                <tr>
                  <th className="px-6 py-4 border-b border-white/20 text-white font-bold">Radnik</th>
                  <th className="px-6 py-4 border-b border-white/20 text-white font-bold">Obični sati</th>
                  <th className="px-6 py-4 border-b border-white/20 text-white font-bold">Prekovremeni sati</th>
                  <th className="px-6 py-4 border-b border-white/20 text-white font-bold">Specijalni sati</th>
                  <th className="px-6 py-4 border-b border-white/20 text-white font-bold">Intervencija sati</th>
                  <th className="px-6 py-4 border-b border-white/20 text-white font-bold">Ukupno sati</th>
                  <th className="px-6 py-4 border-b border-white/20 text-white font-bold">Korekcija (RSD)</th>
                  <th className="px-6 py-4 border-b border-white/20 text-white font-bold">Zarada (RSD)</th>
                  <th className="px-6 py-4 border-b border-white/20 text-white font-bold">Eksport</th>
                </tr>
              </thead>
                      <tbody>
            {tabelaRadnici.map((r) => (
              <tr key={r.id} className="border-b border-white/10 hover:bg-white/5 transition-colors duration-300">
                <td className="px-6 py-4 text-white font-semibold">{r.ime}</td>
                <td className="px-6 py-4 text-green-400">{r.obicni}h</td>
                <td className="px-6 py-4 text-yellow-400">{r.prekovremeni}h</td>
                <td className="px-6 py-4 text-purple-400">{r.specijalni}h</td>
                <td className="px-6 py-4 text-red-400">{r.intervencija}h</td>
                <td className="px-6 py-4 text-blue-300 font-bold">{r.ukupno}h</td>
                <td className="px-6 py-4 text-orange-400 font-bold">
                  {r.ukupnaKorekcija !== 0 ? (
                    <div className="space-y-2">
                      <div className={`font-semibold text-sm ${r.ukupnaKorekcija > 0 ? 'text-green-400' : 'text-red-400'}`}>
                        Ukupno: {r.ukupnaKorekcija > 0 ? '+' : ''}{r.ukupnaKorekcija.toLocaleString()} RSD
                      </div>
                      {r.korekcije.map((korekcija, index) => (
                        <div key={korekcija.id} className="text-xs border-l-2 border-orange-400 pl-2 py-1 bg-white/5 rounded">
                          <div className="flex items-center justify-between group">
                            <span className="text-white font-medium">{korekcija.komentar}</span>
                            <button
                              onClick={() => handleDeleteAdjustment(korekcija.id)}
                              className="ml-2 text-red-400 hover:text-red-300 opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                              title="Obriši korekciju"
                            >
                              🗑️
                            </button>
                          </div>
                          <div className={`text-xs mt-1 ${korekcija.iznos > 0 ? 'text-green-400' : 'text-red-400'}`}>
                            {korekcija.iznos > 0 ? '+' : ''}{korekcija.iznos.toLocaleString()} RSD
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <span className="text-gray-400">-</span>
                  )}
                </td>
                <td className="px-6 py-4 text-pink-400 font-bold">
                  <div className="space-y-2">
                    <div className="text-lg">
                      {r.finalnaZarada.toLocaleString()} RSD
                    </div>
                    <div className="text-xs text-white space-y-1">
                      <div>Osnovna zarada: {r.zarada.toLocaleString()} RSD</div>
                      <div>Obični: {r.zaradaObicni.toLocaleString()} RSD</div>
                      <div>Prekovremeni: {r.zaradaPrekovremeni.toLocaleString()} RSD</div>
                      <div>Specijalni: {r.zaradaSpecijalni.toLocaleString()} RSD</div>
                      <div>Intervencija: {r.zaradaIntervencija.toLocaleString()} RSD</div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        console.log('Exporting single employee PDF:', r.ime, [r]);
                        eksportujPDF([r]);
                      }}
                      className="backdrop-blur-xl bg-gradient-to-r from-blue-600/80 to-blue-700/80 hover:from-blue-700/90 hover:to-blue-800/90 text-white px-3 py-1 text-sm font-bold rounded-lg shadow-lg hover:shadow-blue-500/40 transition-all duration-300 border border-white/20"
                      title="Eksportuj PDF"
                    >
                      📄 PDF
                    </button>
                    <button
                      onClick={() => {
                        console.log('Exporting single employee Excel:', r.ime, [r]);
                        eksportujExcel([r]);
                      }}
                      className="backdrop-blur-xl bg-gradient-to-r from-green-600/80 to-green-700/80 hover:from-green-700/90 hover:to-green-800/90 text-white px-3 py-1 text-sm font-bold rounded-lg shadow-lg hover:shadow-green-500/40 transition-all duration-300 border border-white/20"
                      title="Eksportuj Excel"
                    >
                      📊 Excel
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
          </div>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 1.2 }}
        className="mt-12"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <motion.div
            whileHover={{ scale: 1.02 }}
            className="backdrop-blur-xl bg-white/10 border border-white/20 rounded-3xl p-8 shadow-2xl"
            style={{
              boxShadow: '0 8px 32px rgba(31, 38, 135, 0.37), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
            }}
          >
            <h2 className="text-2xl font-bold mb-6 text-center text-transparent bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text"
                 style={{
                   textShadow: '0 0 15px rgba(59, 130, 246, 0.4), 0 0 30px rgba(34, 211, 238, 0.2)'
                 }}>
              Zarada po Radniku
            </h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={barData}>
                <XAxis dataKey="ime" stroke="#ccc" />
                <YAxis stroke="#ccc" />
                <Tooltip />
                <Bar dataKey="zarada" fill="#3b82f6" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </motion.div>
          
          <motion.div
            whileHover={{ scale: 1.02 }}
            className="backdrop-blur-xl bg-white/10 border border-white/20 rounded-3xl p-8 shadow-2xl"
            style={{
              boxShadow: '0 8px 32px rgba(31, 38, 135, 0.37), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
            }}
          >
            <h2 className="text-2xl font-bold mb-6 text-center text-transparent bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text"
                 style={{
                   textShadow: '0 0 15px rgba(147, 51, 234, 0.4), 0 0 30px rgba(236, 72, 153, 0.2)'
                 }}>
              Raspodela Zarade
            </h2>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  outerRadius={100}
                  fill="#8884d8"
                  label
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={pieColors[index]} />
                  ))}
                </Pie>
                <Legend />
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </motion.div>
        </div>
      </motion.div>

       {/* Export Selection Modal */}
       <AnimatePresence>
         {showExportModal && (
           <motion.div
             initial={{ opacity: 0 }}
             animate={{ opacity: 1 }}
             exit={{ opacity: 0 }}
             className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
           >
             <motion.div
               initial={{ scale: 0.8, opacity: 0, y: 50 }}
               animate={{ scale: 1, opacity: 1, y: 0 }}
               exit={{ scale: 0.8, opacity: 0, y: 50 }}
               transition={{ type: "spring", damping: 25, stiffness: 300 }}
               className="backdrop-blur-2xl bg-white/10 border border-white/20 rounded-3xl p-8 shadow-2xl max-w-md w-full"
               style={{
                 boxShadow: '0 25px 50px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
               }}
             >
               <h3 className="text-2xl font-bold text-white mb-6 text-center"
                    style={{
                      textShadow: '0 0 15px rgba(255, 255, 255, 0.4), 0 0 30px rgba(255, 255, 255, 0.2)'
                    }}>
                 Izaberi Radnike za Eksport
               </h3>
               <p className="text-white/80 text-center mb-4 text-sm">
                 Možete izabrati pojedinačne radnike ili sve radnike za eksport
               </p>
             
             <div className="mb-4">
               <button
                 onClick={() => {
                   setSelectedRadnici(tabelaRadnici);
                   setShowExportModal(false);
                   if (exportType === "pdf") {
                     eksportujPDF(tabelaRadnici);
                   } else {
                     eksportujExcel(tabelaRadnici);
                   }
                   setSelectedRadnici([]);
                 }}
                 className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg mb-2"
               >
                 Eksportuj sve radnike
               </button>
             </div>

             <div className="max-h-60 overflow-y-auto mb-4">
               {tabelaRadnici.map((radnik) => (                       
                 <div key={radnik.id} className="flex items-center gap-3 mb-2">
                   <input
                     type="checkbox"
                     id={radnik.id}
                     checked={selectedRadnici.some(r => r.id === radnik.id)}
                     onChange={(e) => {
                       if (e.target.checked) {
                         setSelectedRadnici([...selectedRadnici, radnik]);
                       } else {
                         setSelectedRadnici(selectedRadnici.filter(r => r.id !== radnik.id));
                       }
                     }}
                     className="w-4 h-4 text-blue-600 bg-zinc-700 border-zinc-600 rounded focus:ring-blue-500"
                   />
                   <label htmlFor={radnik.id} className="text-white cursor-pointer">
                     {radnik.ime} ({radnik.ukupno}h - {radnik.zarada.toLocaleString()} RSD)
                   </label>
                 </div>
               ))}
             </div>

             <div className="flex gap-3">
               <button
                 onClick={() => {
                   if (selectedRadnici.length > 0) {
                     setShowExportModal(false);
                     if (exportType === "pdf") {
                       eksportujPDF(selectedRadnici);
                     } else {
                       eksportujExcel(selectedRadnici);
                     }
                     setSelectedRadnici([]);
                   }
                 }}
                 disabled={selectedRadnici.length === 0}
                 className="flex-1 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg"
               >
                 Eksportuj izabrane ({selectedRadnici.length})
               </button>
               <button
                 onClick={() => {
                   setShowExportModal(false);
                   setSelectedRadnici([]);
                 }}
                 className="flex-1 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg"
               >
                 Otkaži
               </button>
             </div>
             </motion.div>
           </motion.div>
         )}
       </AnimatePresence>

       {/* Money Adjustment Modal */}
       <AnimatePresence>
         {showMoneyAdjustmentModal && (
           <motion.div
             initial={{ opacity: 0 }}
             animate={{ opacity: 1 }}
             exit={{ opacity: 0 }}
             className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
           >
             <motion.div
               initial={{ scale: 0.8, opacity: 0, y: 50 }}
               animate={{ scale: 1, opacity: 1, y: 0 }}
               exit={{ scale: 0.8, opacity: 0, y: 50 }}
               transition={{ type: "spring", damping: 25, stiffness: 300 }}
               className="backdrop-blur-2xl bg-white/10 border border-white/20 rounded-3xl p-8 shadow-2xl max-w-md w-full"
               style={{
                 boxShadow: '0 25px 50px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
               }}
             >
               <h3 className="text-2xl font-bold text-white mb-6 text-center"
                    style={{
                      textShadow: '0 0 15px rgba(255, 255, 255, 0.4), 0 0 30px rgba(255, 255, 255, 0.2)'
                    }}>
                 Korekcija Zarade
               </h3>
             
               <div className="space-y-4">
                 <div>
                   <label className="block text-white text-sm font-semibold mb-2">Izaberi radnika:</label>
                   <select
                     value={selectedEmployeeForAdjustment?.id || ""}
                     onChange={(e) => {
                       const employee = tabelaRadnici.find(r => r.id === e.target.value);
                       setSelectedEmployeeForAdjustment(employee || null);
                     }}
                     className="w-full backdrop-blur-xl bg-white/10 border-2 border-white/20 text-white px-4 py-3 rounded-xl focus:border-green-400 focus:ring-4 focus:ring-green-400/30 transition-all duration-300"
                   >
                     <option value="">Izaberi radnika...</option>
                     {tabelaRadnici.map((radnik) => (
                       <option key={radnik.id} value={radnik.id} className="bg-zinc-800 text-white">
                         {radnik.ime} - {radnik.zarada.toLocaleString()} RSD
                       </option>
                     ))}
                   </select>
                 </div>

                 <div>
                   <label className="block text-white text-sm font-semibold mb-2">Tip korekcije:</label>
                   <div className="flex gap-4">
                     <label className="flex items-center">
                       <input
                         type="radio"
                         value="add"
                         checked={adjustmentType === "add"}
                         onChange={(e) => setAdjustmentType(e.target.value)}
                         className="mr-2 text-green-500"
                       />
                       <span className="text-white">Dodaj (+)</span>
                     </label>
                     <label className="flex items-center">
                       <input
                         type="radio"
                         value="subtract"
                         checked={adjustmentType === "subtract"}
                         onChange={(e) => setAdjustmentType(e.target.value)}
                         className="mr-2 text-red-500"
                       />
                       <span className="text-white">Oduzmi (-)</span>
                     </label>
                   </div>
                 </div>

                 <div>
                   <label className="block text-white text-sm font-semibold mb-2">Iznos (RSD):</label>
                   <input
                     type="number"
                     value={adjustmentAmount}
                     onChange={(e) => setAdjustmentAmount(e.target.value)}
                     placeholder="Unesite iznos..."
                     className="w-full backdrop-blur-xl bg-white/10 border-2 border-white/20 text-white px-4 py-3 rounded-xl focus:border-green-400 focus:ring-4 focus:ring-green-400/30 transition-all duration-300"
                   />
                 </div>

                 <div>
                   <label className="block text-white text-sm font-semibold mb-2">Komentar:</label>
                   <textarea
                     value={adjustmentComment}
                     onChange={(e) => setAdjustmentComment(e.target.value)}
                     placeholder="Unesite razlog korekcije..."
                     rows="3"
                     className="w-full backdrop-blur-xl bg-white/10 border-2 border-white/20 text-white px-4 py-3 rounded-xl focus:border-green-400 focus:ring-4 focus:ring-green-400/30 transition-all duration-300 resize-none"
                   />
                 </div>
               </div>

               <div className="flex gap-3 mt-6">
                 <button
                   onClick={handleMoneyAdjustment}
                   className="flex-1 bg-green-600 hover:bg-green-700 text-white px-4 py-3 rounded-xl font-semibold transition-all duration-300"
                 >
                   Sačuvaj Korekciju
                 </button>
                 <button
                   onClick={() => {
                     setShowMoneyAdjustmentModal(false);
                     setSelectedEmployeeForAdjustment(null);
                     setAdjustmentAmount("");
                     setAdjustmentComment("");
                     setAdjustmentType("add");
                   }}
                   className="flex-1 bg-red-600 hover:bg-red-700 text-white px-4 py-3 rounded-xl font-semibold transition-all duration-300"
                 >
                   Otkaži
                 </button>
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