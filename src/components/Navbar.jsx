// src/components/Navbar.jsx
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuList,
} from "@/components/ui/navigation-menu";
import { Button } from "@/components/ui/button";
import { signOut } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useNavigate } from "react-router-dom";
import { useSidebar } from "@/context/SidebarContext";
import { useTheme } from "next-themes";
import { Moon, Sun, Zap } from "lucide-react";
import { useState } from "react";

function Navbar() {
  const navigate = useNavigate();
  const { toggleSidebar } = useSidebar();
  const { theme, setTheme } = useTheme();
  const [flash, setFlash] = useState(false);

  const handleLogout = async () => {
    await signOut(auth);
    navigate("/login");
  };

  const toggleTheme = () => {
    const nextTheme = theme === "light" ? "dark" : "light";
    setTheme(nextTheme);

    // ⚡️ Lightning flash
    setFlash(true);
    setTimeout(() => setFlash(false), 300); // Reset after 300ms
  };

  return (
    <header className="bg-gray-900 text-white px-8 py-4 shadow-md relative overflow-hidden">
      {/* ⚡️ Lightning flash effect */}
      {flash && (
        <div className="absolute inset-0 bg-white opacity-80 animate-pulse z-50 pointer-events-none" />
      )}

      <div className="flex items-center justify-between max-w-7xl mx-auto">
        <div className="flex items-center gap-6">
          <Button
            onClick={toggleSidebar}
            className="text-white bg-gray-700 hover:bg-gray-600 px-3 py-1"
          >
            ☰
          </Button>

          <h1 className="text-2xl font-bold tracking-tight">Satnice 💼</h1>
        </div>

        <div className="flex items-center gap-4">
          <NavigationMenu>
            <NavigationMenuList className="gap-6">
              <NavigationMenuItem><a href="/radnici" className="hover:underline">Radnici</a></NavigationMenuItem>
              <NavigationMenuItem><a href="/satnice" className="hover:underline">Satnice</a></NavigationMenuItem>
              <NavigationMenuItem><a href="/izvestaji" className="hover:underline">Izveštaji</a></NavigationMenuItem>
              <NavigationMenuItem><a href="/pametni-dashboard" className="hover:underline">🧠 Pametni Dashboard</a></NavigationMenuItem>
            </NavigationMenuList>
          </NavigationMenu>

          {/* 🔄 Theme toggle dugme */}
          <Button
            variant="ghost"
            onClick={toggleTheme}
            className="hover:bg-gray-800 p-2"
          >
            {theme === "light" ? (
              <Sun className="w-5 h-5 text-yellow-400" />
            ) : (
              <Zap className="w-5 h-5 text-cyan-400" />
            )}
          </Button>

          <Button
            variant="outline"
            onClick={handleLogout}
            className="text-white border-white hover:bg-white hover:text-black"
          >
            Odjavi se
          </Button>
        </div>
      </div>
    </header>
  );
}

export default Navbar;
