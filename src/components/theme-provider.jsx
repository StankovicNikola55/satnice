// src/components/theme-provider.jsx
"use client";

import * as React from "react";
import { ThemeProvider as NextThemesProvider } from "next-themes";
import { useEffect } from "react";

export function ThemeProvider({ children, ...props }) {
  useEffect(() => {
    const root = document.documentElement;

    // Dodajemo tranziciju samo na svetlu/temu pozadine
    root.classList.add("transition-colors", "duration-500", "ease-in-out");

    return () => {
      root.classList.remove("transition-colors", "duration-500", "ease-in-out");
    };
  }, []);

  return <NextThemesProvider {...props}>{children}</NextThemesProvider>;
}
