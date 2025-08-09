// src/components/HeatmapRadnihDana.jsx
import React, { useEffect, useState } from "react";
import CalendarHeatmap from "react-calendar-heatmap";
import "react-calendar-heatmap/dist/styles.css";
import { subDays, format } from "date-fns";
import { collection, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";

export default function HeatmapRadnihDana() {
  const [podaci, setPodaci] = useState([]);

  useEffect(() => {
    const fetchSatnice = async () => {
      const snap = await getDocs(collection(db, "satnice"));
      const satnice = snap.docs.map((doc) => doc.data());

      // Grupisanje po datumu i sabiranje ukupnih sati
      const mapa = {};
      satnice.forEach(({ datum, obicni = 0, prekovremeni = 0, specijalni = 0 }) => {
        const dan = format(new Date(datum), "yyyy-MM-dd");
        mapa[dan] = (mapa[dan] || 0) + obicni + prekovremeni + specijalni;
      });

      // Format za heatmap
      const rezultati = Object.entries(mapa).map(([date, value]) => ({
        date,
        count: value,
      }));

      setPodaci(rezultati);
    };

    fetchSatnice();
  }, []);

  const danas = new Date();

  return (
    <div className="p-6 bg-card rounded-2xl shadow-xl">
      <h2 className="text-2xl font-bold mb-4">📅 Aktivnost po danima</h2>
      <CalendarHeatmap
        startDate={subDays(danas, 180)}
        endDate={danas}
        values={podaci}
        classForValue={(value) => {
          if (!value) return "color-empty";
          if (value.count >= 8) return "color-github-4";
          if (value.count >= 6) return "color-github-3";
          if (value.count >= 3) return "color-github-2";
          return "color-github-1";
        }}
        tooltipDataAttrs={(value) => ({
          "data-tip": value.date ? `${value.date}: ${value.count} sati` : "",
        })}
        showWeekdayLabels
      />
    </div>
  );
}
