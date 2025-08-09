import { useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import { collection, getDocs, onSnapshot } from "firebase/firestore";
import { motion, AnimatePresence } from "framer-motion";
import PageWrapper from "@/components/PageWrapper";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  Legend
} from "recharts";

const getCurrentMonth = () => {
  const today = new Date();
  return {
    godina: today.getFullYear(),
    mesec: String(today.getMonth() + 1).padStart(2, "0"),
  };
};

export default function AIAnaliza() {
  const [radnici, setRadnici] = useState([]);
  const [satnice, setSatnice] = useState([]);
  const [prilagodbe, setPrilagodbe] = useState([]);
  const [kpis, setKpis] = useState({});
  const [trends, setTrends] = useState([]);
  const [insights, setInsights] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const { godina: defaultGodina, mesec: defaultMesec } = getCurrentMonth();
  const [selectedGodina, setSelectedGodina] = useState(defaultGodina);
  const [selectedMesec, setSelectedMesec] = useState(defaultMesec);

  useEffect(() => {
    const unsubscribeRadnici = onSnapshot(collection(db, "radnici"), (snapshot) => {
      setRadnici(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
    });

    const unsubscribeSatnice = onSnapshot(collection(db, "satnice"), (snapshot) => {
      setSatnice(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
    });

    const unsubscribePrilagodbe = onSnapshot(collection(db, "prilagodbeZarade"), (snapshot) => {
      setPrilagodbe(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
    });

    return () => {
      unsubscribeRadnici();
      unsubscribeSatnice();
      unsubscribePrilagodbe();
    };
  }, []);

  useEffect(() => {
    if (radnici.length === 0 || satnice.length === 0) return;

    const filterPrefix = `${selectedGodina}-${selectedMesec}`;
    const currentMonthData = satnice.filter(s => s.datum?.startsWith(filterPrefix));
    const currentMonthAdjustments = prilagodbe.filter(p => 
      String(p.godina) === String(selectedGodina) && String(p.mesec) === String(selectedMesec)
    );



    // Calculate KPIs
    const totalHours = currentMonthData.reduce((sum, s) => 
      sum + (s.obicni || 0) + (s.prekovremeni || 0) + (s.specijalni || 0) + (s.intervencijaSati || 0), 0
    );
    
    const totalOvertime = currentMonthData.reduce((sum, s) => sum + (s.prekovremeni || 0), 0);
    const totalAdjustments = currentMonthAdjustments.reduce((sum, adj) => sum + (adj.iznos || 0), 0);
    
    const activeEmployees = radnici.filter(radnik => 
      currentMonthData.some(s => s.radnikId === radnik.id)
    ).length;

    const averageHoursPerEmployee = activeEmployees > 0 ? totalHours / activeEmployees : 0;
    const overtimePercentage = totalHours > 0 ? (totalOvertime / totalHours) * 100 : 0;

    setKpis({
      totalHours: Math.round(totalHours),
      totalOvertime: Math.round(totalOvertime),
      totalAdjustments: Math.round(totalAdjustments),
      activeEmployees,
      averageHoursPerEmployee: Math.round(averageHoursPerEmployee * 10) / 10,
      overtimePercentage: Math.round(overtimePercentage * 10) / 10
    });

    // Generate insights
    const newInsights = [];
    
    if (overtimePercentage > 20) {
      newInsights.push({
        type: "warning",
        icon: "⚠️",
        title: "Visok procenat prekovremenih",
        message: `${overtimePercentage}% ukupnih sati su prekovremeni. Razmotrite dodatno zapošljavanje.`
      });
    }

    if (totalAdjustments > 0) {
      newInsights.push({
        type: "info",
        icon: "💰",
        title: "Korekcije zarade",
        message: `Ukupno ${totalAdjustments.toLocaleString()} RSD korekcija ovog meseca.`
      });
    }

    if (activeEmployees < radnici.length * 0.8) {
      newInsights.push({
        type: "alert",
        icon: "👥",
        title: "Nizak nivo aktivnosti",
        message: `Samo ${activeEmployees} od ${radnici.length} radnika ima unose ovog meseca.`
      });
    }

    if (averageHoursPerEmployee > 160) {
      newInsights.push({
        type: "success",
        icon: "📈",
        title: "Visoka produktivnost",
        message: `Prosečno ${averageHoursPerEmployee}h po radniku - odličan rezultat!`
      });
    }

    setInsights(newInsights);

    // Generate trends data
    const employeeTrends = radnici.map(radnik => {
      const employeeData = currentMonthData.filter(s => s.radnikId === radnik.id);
      const totalEmployeeHours = employeeData.reduce((sum, s) => 
        sum + (s.obicni || 0) + (s.prekovremeni || 0) + (s.specijalni || 0) + (s.intervencijaSati || 0), 0
      );
      
      return {
        ime: radnik.ime,
        sati: totalEmployeeHours,
        prekovremeni: employeeData.reduce((sum, s) => sum + (s.prekovremeni || 0), 0)
      };
    }).filter(e => e.sati > 0).sort((a, b) => b.sati - a.sati);

    setTrends(employeeTrends);

    // Generate alerts
    const newAlerts = [];
    
    if (overtimePercentage > 25) {
      newAlerts.push({
        severity: "high",
        message: "Kritičan nivo prekovremenih sati"
      });
    }

    if (activeEmployees < radnici.length * 0.7) {
      newAlerts.push({
        severity: "medium",
        message: "Nizak nivo aktivnosti radnika"
      });
    }

    setAlerts(newAlerts);

  }, [radnici, satnice, prilagodbe, selectedGodina, selectedMesec]);

  const pieData = [
    { name: "Obični sati", value: kpis.totalHours - kpis.totalOvertime, color: "#22c55e" },
    { name: "Prekovremeni sati", value: kpis.totalOvertime, color: "#eab308" },
  ];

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
                     <h1 className="text-7xl font-black mb-6 bg-gradient-to-r from-blue-400 via-purple-500 via-pink-500 to-cyan-400 bg-clip-text text-transparent drop-shadow-2xl leading-tight py-2"
               style={{
                 textShadow: '0 0 30px rgba(59, 130, 246, 0.5), 0 0 60px rgba(147, 51, 234, 0.3)'
               }}>
            Pametni Dashboard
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

        {/* Month Selection */}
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
              Izaberi Period
            </h2>
            
            <div className="flex justify-center gap-8 flex-wrap">
              <motion.div
                whileHover={{ scale: 1.02 }}
                className="flex items-center gap-4"
              >
                <label htmlFor="godina" className="text-lg font-semibold text-white">Godina:</label>
                <select
                  id="godina"
                  value={selectedGodina}
                  onChange={(e) => setSelectedGodina(e.target.value)}
                  className="backdrop-blur-xl bg-white/10 border-2 border-white/20 text-white text-lg px-6 py-4 rounded-2xl focus:border-blue-400 focus:ring-4 focus:ring-blue-400/30 transition-all duration-300"
                  style={{
                    boxShadow: 'inset 0 2px 4px rgba(0, 0, 0, 0.1)'
                  }}
                >
                  {Array.from({ length: 10 }, (_, i) => new Date().getFullYear() - 5 + i).map((g) => (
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
                  value={selectedMesec}
                  onChange={(e) => setSelectedMesec(e.target.value)}
                  className="backdrop-blur-xl bg-white/10 border-2 border-white/20 text-white text-lg px-6 py-4 rounded-2xl focus:border-purple-400 focus:ring-4 focus:ring-purple-400/30 transition-all duration-300"
                  style={{
                    boxShadow: 'inset 0 2px 4px rgba(0, 0, 0, 0.1)'
                  }}
                >
                  {[
                    { label: "Januar", value: "01" },
                    { label: "Februar", value: "02" },
                    { label: "Mart", value: "03" },
                    { label: "April", value: "04" },
                    { label: "Maj", value: "05" },
                    { label: "Jun", value: "06" },
                    { label: "Jul", value: "07" },
                    { label: "Avgust", value: "08" },
                    { label: "Septembar", value: "09" },
                    { label: "Oktobar", value: "10" },
                    { label: "Novembar", value: "11" },
                    { label: "Decembar", value: "12" }
                  ].map((m) => (
                    <option key={m.value} value={m.value} className="bg-zinc-800 text-white">{m.label}</option>
                  ))}
                </select>
              </motion.div>
            </div>
          </div>
        </motion.div>

        {/* KPIs Section */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.3 }}
          className="mb-12"
        >
          <h2 className="text-3xl font-bold text-center mb-8 text-transparent bg-gradient-to-r from-green-400 to-blue-400 bg-clip-text"
               style={{
                 textShadow: '0 0 20px rgba(34, 197, 94, 0.4), 0 0 40px rgba(59, 130, 246, 0.2)'
               }}>
            Ključni Pokazatelji (KPIs)
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <motion.div
              whileHover={{ scale: 1.05 }}
              className="backdrop-blur-xl bg-white/10 border border-white/20 rounded-3xl p-6 shadow-2xl"
              style={{
                boxShadow: '0 8px 32px rgba(31, 38, 135, 0.37), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
              }}
            >
              <div className="text-center">
                <div className="text-4xl mb-2">📊</div>
                <div className="text-3xl font-bold text-blue-400">{kpis.totalHours || 0}</div>
                <div className="text-lg text-white">Ukupno Sati</div>
              </div>
            </motion.div>

            <motion.div
              whileHover={{ scale: 1.05 }}
              className="backdrop-blur-xl bg-white/10 border border-white/20 rounded-3xl p-6 shadow-2xl"
              style={{
                boxShadow: '0 8px 32px rgba(31, 38, 135, 0.37), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
              }}
            >
              <div className="text-center">
                <div className="text-4xl mb-2">⏰</div>
                <div className="text-3xl font-bold text-yellow-400">{kpis.totalOvertime || 0}</div>
                <div className="text-lg text-white">Prekovremeni Sati</div>
              </div>
            </motion.div>

            <motion.div
              whileHover={{ scale: 1.05 }}
              className="backdrop-blur-xl bg-white/10 border border-white/20 rounded-3xl p-6 shadow-2xl"
              style={{
                boxShadow: '0 8px 32px rgba(31, 38, 135, 0.37), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
              }}
            >
              <div className="text-center">
                <div className="text-4xl mb-2">👥</div>
                <div className="text-3xl font-bold text-green-400">{kpis.activeEmployees || 0}</div>
                <div className="text-lg text-white">Aktivni Radnici</div>
              </div>
            </motion.div>

            <motion.div
              whileHover={{ scale: 1.05 }}
              className="backdrop-blur-xl bg-white/10 border border-white/20 rounded-3xl p-6 shadow-2xl"
              style={{
                boxShadow: '0 8px 32px rgba(31, 38, 135, 0.37), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
              }}
            >
              <div className="text-center">
                <div className="text-4xl mb-2">📈</div>
                <div className="text-3xl font-bold text-purple-400">{kpis.averageHoursPerEmployee || 0}</div>
                <div className="text-lg text-white">Prosek po Radniku</div>
              </div>
            </motion.div>

            <motion.div
              whileHover={{ scale: 1.05 }}
              className="backdrop-blur-xl bg-white/10 border border-white/20 rounded-3xl p-6 shadow-2xl"
              style={{
                boxShadow: '0 8px 32px rgba(31, 38, 135, 0.37), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
              }}
            >
              <div className="text-center">
                <div className="text-4xl mb-2">💰</div>
                <div className="text-3xl font-bold text-pink-400">{kpis.totalAdjustments?.toLocaleString() || 0}</div>
                <div className="text-lg text-white">Korekcije (RSD)</div>
              </div>
            </motion.div>

            <motion.div
              whileHover={{ scale: 1.05 }}
              className="backdrop-blur-xl bg-white/10 border border-white/20 rounded-3xl p-6 shadow-2xl"
              style={{
                boxShadow: '0 8px 32px rgba(31, 38, 135, 0.37), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
              }}
            >
              <div className="text-center">
                <div className="text-4xl mb-2">⚡</div>
                <div className="text-3xl font-bold text-cyan-400">{kpis.overtimePercentage || 0}%</div>
                <div className="text-lg text-white">% Prekovremenih</div>
              </div>
            </motion.div>
          </div>
        </motion.div>

        {/* Charts Section */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.6 }}
          className="mb-12"
        >
          <h2 className="text-3xl font-bold text-center mb-8 text-transparent bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text"
               style={{
                 textShadow: '0 0 20px rgba(147, 51, 234, 0.4), 0 0 40px rgba(236, 72, 153, 0.2)'
               }}>
            Analitika i Trendovi
          </h2>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <motion.div
              whileHover={{ scale: 1.02 }}
              className="backdrop-blur-xl bg-white/10 border border-white/20 rounded-3xl p-8 shadow-2xl"
              style={{
                boxShadow: '0 8px 32px rgba(31, 38, 135, 0.37), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
              }}
            >
              <h3 className="text-2xl font-bold mb-6 text-center text-transparent bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text">
                Raspodela Sati
              </h3>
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
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Legend />
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </motion.div>

            <motion.div
              whileHover={{ scale: 1.02 }}
              className="backdrop-blur-xl bg-white/10 border border-white/20 rounded-3xl p-8 shadow-2xl"
              style={{
                boxShadow: '0 8px 32px rgba(31, 38, 135, 0.37), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
              }}
            >
              <h3 className="text-2xl font-bold mb-6 text-center text-transparent bg-gradient-to-r from-green-400 to-blue-400 bg-clip-text">
                Produktivnost po Radniku
              </h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={trends.slice(0, 8)}>
                  <XAxis dataKey="ime" stroke="#ccc" />
                  <YAxis stroke="#ccc" />
                  <Tooltip />
                  <Bar dataKey="sati" fill="#3b82f6" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </motion.div>
          </div>
        </motion.div>

        {/* Insights Section */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.9 }}
          className="mb-12"
        >
          <h2 className="text-3xl font-bold text-center mb-8 text-transparent bg-gradient-to-r from-yellow-400 to-orange-400 bg-clip-text"
               style={{
                 textShadow: '0 0 20px rgba(234, 179, 8, 0.4), 0 0 40px rgba(249, 115, 22, 0.2)'
               }}>
            Pametni Uvidi
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {insights.map((insight, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className={`backdrop-blur-xl border rounded-3xl p-6 shadow-2xl ${
                  insight.type === 'warning' ? 'bg-red-500/10 border-red-400/30' :
                  insight.type === 'success' ? 'bg-green-500/10 border-green-400/30' :
                  insight.type === 'alert' ? 'bg-yellow-500/10 border-yellow-400/30' :
                  'bg-blue-500/10 border-blue-400/30'
                }`}
              >
                <div className="flex items-start gap-4">
                  <div className="text-3xl">{insight.icon}</div>
                  <div>
                    <h3 className="text-xl font-bold text-white mb-2">{insight.title}</h3>
                    <p className="text-gray-300">{insight.message}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Alerts Section */}
        {alerts.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 1.2 }}
            className="mb-12"
          >
            <h2 className="text-3xl font-bold text-center mb-8 text-transparent bg-gradient-to-r from-red-400 to-pink-400 bg-clip-text"
                 style={{
                   textShadow: '0 0 20px rgba(239, 68, 68, 0.4), 0 0 40px rgba(236, 72, 153, 0.2)'
                 }}>
              Upozorenja
            </h2>
            
            <div className="space-y-4">
              {alerts.map((alert, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className={`backdrop-blur-xl border rounded-3xl p-6 shadow-2xl ${
                    alert.severity === 'high' ? 'bg-red-500/10 border-red-400/30' :
                    'bg-yellow-500/10 border-yellow-400/30'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div className="text-2xl">
                      {alert.severity === 'high' ? '🚨' : '⚠️'}
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-white">
                        {alert.severity === 'high' ? 'Kritično Upozorenje' : 'Upozorenje'}
                      </h3>
                      <p className="text-gray-300">{alert.message}</p>
                    </div>
                  </div>
            </motion.div>
          ))}
        </div>
          </motion.div>
        )}
      </div>
    </PageWrapper>
  );
}
