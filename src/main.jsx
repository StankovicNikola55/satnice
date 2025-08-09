import React from "react";
import ReactDOM from "react-dom/client";
import { HashRouter } from "react-router-dom";
import { ThemeProvider } from "@/components/theme-provider";
import App from "./App";
import { SidebarProvider } from "@/context/SidebarContext"; // ✅ Dodaj OVDE
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <HashRouter>
      <ThemeProvider defaultTheme="dark" storageKey="vite-ui-theme">
        <SidebarProvider> {/* ⬅️ OVO JE KLJUČ */}
          <App />
        </SidebarProvider>
      </ThemeProvider>
    </HashRouter>
  </React.StrictMode>
);
