// src/components/Layout.jsx
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/Sidebar";
import UpdateNotification from "@/components/UpdateNotification";
import NetworkStatus from "@/components/NetworkStatus";
import { Outlet, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import clsx from "clsx";
import { useSidebar } from "@/context/SidebarContext"; // ⬅️ Dodato

function Layout() {
  const location = useLocation();
  const isAIPage = location.pathname === "/ai-analiza";
  const { isOpen, toggleSidebar } = useSidebar(); // ⬅️ Kontekst

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-gray-950">
      {/* 🎥 Video pozadina */}
      <video
        src="/background.mp4"
        autoPlay
        muted
        loop
        playsInline
        style={{ pointerEvents: "none" }}
        className={clsx(
          "fixed top-0 left-0 w-screen h-screen object-cover z-0 transition-opacity duration-700 ease-in-out",
          isAIPage ? "opacity-100" : "opacity-0"
        )}
      />

      {/* 🟤 Crni blur sloj */}
      <div
        className={clsx(
          "fixed top-0 left-0 w-screen h-screen z-10 transition-opacity duration-700 ease-in-out",
          isAIPage ? "opacity-100 bg-black/70 backdrop-blur-sm" : "opacity-0 pointer-events-none"
        )}
      />

      {/* 🔘 Dugme za Sidebar (mobilni prikaz) */}
      <button
        onClick={toggleSidebar}
        className="fixed top-4 left-4 z-40 bg-zinc-800 hover:bg-zinc-700 text-white p-2 rounded-xl shadow-lg md:hidden"
      >
        ☰
      </button>

      {/* 🧱 Glavni sadržaj */}
      <div className="relative z-20 flex flex-col h-full w-full">
        <Navbar />

        <div className="flex flex-1 overflow-hidden relative">
          {/* 🟦 Sidebar za velike ekrane */}
          <div className="hidden md:block w-64">
            <Sidebar />
          </div>

          {/* 🟦 Sidebar za male ekrane (animiran) */}
          <AnimatePresence>
            {isOpen && (
              <motion.div
                key="mobile-sidebar"
                initial={{ x: -300 }}
                animate={{ x: 0 }}
                exit={{ x: -300 }}
                transition={{ duration: 0.3, ease: "easeInOut" }}
                className="fixed top-0 left-0 z-30 h-full w-64 bg-gray-800 shadow-lg md:hidden"
              >
                <Sidebar />
              </motion.div>
            )}
          </AnimatePresence>

          {/* ⬇️ Sadržaj */}
          <div className="flex-1 w-full relative overflow-hidden p-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.4, ease: "easeInOut" }}
                className="w-full h-full overflow-y-auto"
              >
                <Outlet />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
      
      {/* Update Notification */}
      <UpdateNotification />
      
      {/* Network Status */}
      <NetworkStatus />
    </div>
  );
}

export default Layout;
