// src/components/ThemeToggle.jsx
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sun, Moon, Zap } from "lucide-react";

export default function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const [lightning, setLightning] = useState(false);

  const toggleTheme = () => {
    setLightning(true); // pokreni animaciju udara
    setTimeout(() => {
      setTheme(theme === "light" ? "dark" : "light");
      setLightning(false);
    }, 300); // malo kašnjenje za efekat udara
  };

  return (
    <div className="relative z-50">
      <button
        onClick={toggleTheme}
        className="p-2 rounded-full border border-gray-500 hover:bg-gray-700 dark:hover:bg-gray-200 transition duration-300"
      >
        {theme === "dark" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
      </button>

      <AnimatePresence>
        {lightning && (
          <motion.div
            key="lightning"
            initial={{ opacity: 1 }}
            animate={{ opacity: 0 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 pointer-events-none"
          >
            <div className="w-full h-full bg-white flash" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
