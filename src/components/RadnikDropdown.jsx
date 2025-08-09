// src/components/RadnikDropdown.jsx
import { useState, useEffect } from "react";
import { db } from "@/lib/firebase";
import { collection, onSnapshot, query, orderBy } from "firebase/firestore";

export default function RadnikDropdown({ value, onChange, required = false }) {
  const [radnici, setRadnici] = useState([]);

  useEffect(() => {
    const q = query(collection(db, "radnici"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const lista = snapshot.docs.map((doc) => ({
        id: doc.id,
        ime: doc.data().ime,
      }));
      setRadnici(lista);
    });
    return () => unsubscribe();
  }, []);

  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full p-2 rounded bg-zinc-900 text-white dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
      required={required}
    >
      <option value="" disabled>
        Izaberi radnika
      </option>
      {radnici.map((r) => (
        <option key={r.id} value={r.ime}>
          {r.ime}
        </option>
      ))}
    </select>
  );
}
