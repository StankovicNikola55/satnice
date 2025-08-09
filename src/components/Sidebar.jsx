import { Button } from "@/components/ui/button";
import { Link, useLocation } from "react-router-dom";
import { useSidebar } from "@/context/SidebarContext";
import { Tooltip } from "@/components/ui/tooltip";
import { motion } from "framer-motion";
import clsx from "clsx";

function Sidebar() {
  const { pathname } = useLocation();
  const { isOpen } = useSidebar();

  const navItems = [
    { path: "/radnici", label: "Radnici", icon: "👤" },
    { path: "/satnice", label: "Satnice", icon: "🕒" },
    { path: "/izvestaji", label: "Izveštaji", icon: "📊" },
    { path: "/pametni-dashboard", label: "Pametni Dashboard", icon: "🧠" },
  ];

  return (
    <motion.aside
      initial={{ x: -100, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      className={clsx(
        "bg-white/10 backdrop-blur-xl border-r border-white/20 h-full p-6 overflow-y-auto transition-all duration-300 ease-in-out relative z-10",
        isOpen ? "w-72" : "w-20"
      )}
    >
      {/* Logo/Brand */}
      <motion.div 
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.2, duration: 0.6 }}
        className="text-center mb-8"
      >
        <h2 className={clsx(
          "font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent transition-all duration-300",
          isOpen ? "text-2xl" : "text-xl"
        )}>
          {isOpen ? "Satnice 💼" : "💼"}
        </h2>
        {isOpen && (
          <motion.div 
            initial={{ width: 0 }}
            animate={{ width: "4rem" }}
            transition={{ delay: 0.4, duration: 0.6 }}
            className="w-16 h-1 bg-gradient-to-r from-blue-400 to-purple-400 mx-auto mt-2 rounded-full"
          />
        )}
      </motion.div>

      {/* Navigation */}
      <nav className="flex flex-col gap-3">
        {navItems.map(({ path, label, icon }, index) => (
          <motion.div
            key={path}
            initial={{ x: -50, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: 0.3 + index * 0.1, duration: 0.5 }}
          >
            <Tooltip content={isOpen ? "" : label} side="right">
              <Link to={path}>
                <motion.div
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className={clsx(
                    "group flex items-center gap-4 p-4 rounded-xl transition-all duration-300 backdrop-blur-sm",
                    pathname === path 
                      ? "bg-blue-500/30 border border-blue-400/50 text-blue-200 shadow-lg shadow-blue-500/25" 
                      : "bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 text-white hover:text-blue-300"
                  )}
                >
                  <motion.span 
                    className="text-xl"
                    whileHover={{ scale: 1.1, rotate: 5 }}
                    transition={{ type: "spring", stiffness: 300 }}
                  >
                    {icon}
                  </motion.span>
                  {isOpen && (
                    <motion.span 
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.1, duration: 0.3 }}
                      className="font-medium"
                    >
                      {label}
                    </motion.span>
                  )}
                </motion.div>
              </Link>
            </Tooltip>
          </motion.div>
        ))}
      </nav>
    </motion.aside>
  );
}

export default Sidebar;
