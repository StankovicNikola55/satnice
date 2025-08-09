// src/components/PageWrapper.jsx
import { motion } from "framer-motion";
import { useLocation } from "react-router-dom";

export default function PageWrapper({ children }) {
  const location = useLocation();

  return (
    <motion.div
      key={location.pathname} // ✅ Ključno za pokretanje animacije pri svakoj promeni rute
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.4, ease: "easeInOut" }}
      className="w-full h-full"
    >
      {children}
    </motion.div>
  );
}
