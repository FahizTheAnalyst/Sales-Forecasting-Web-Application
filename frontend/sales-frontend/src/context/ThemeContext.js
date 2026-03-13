import { createContext, useContext, useState, useEffect } from "react";
 
const ThemeContext = createContext();
 
export function ThemeProvider({ children }) {
  const [isDark, setIsDark] = useState(() => {
    return localStorage.getItem("theme") !== "light";
  });
 
  const toggleTheme = () => {
    setIsDark((prev) => {
      const next = !prev;
      localStorage.setItem("theme", next ? "dark" : "light");
      return next;
    });
  };
 
  // Apply CSS variables to :root on every toggle
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.style.setProperty("--bg-base",       "#080c18");
      root.style.setProperty("--bg-card",       "#0d1220");
      root.style.setProperty("--bg-hover",      "#111827");
      root.style.setProperty("--border",        "rgba(255,255,255,0.05)");
      root.style.setProperty("--border-accent", "rgba(240,219,143,0.2)");
      root.style.setProperty("--text-primary",  "#f1f5f9");
      root.style.setProperty("--text-secondary","#94a3b8");
      root.style.setProperty("--text-muted",    "#64748b");
      root.style.setProperty("--accent",        "#f0db8f");
      root.style.setProperty("--accent-dim",    "rgba(240,219,143,0.08)");
      root.style.setProperty("--green",         "#6ee7b7");
      root.style.setProperty("--red",           "#fc814a");
      root.style.setProperty("--chart-grid",    "rgba(255,255,255,0.04)");
      root.style.setProperty("--sidebar-bg",    "#0a0e1a");
    } else {
      root.style.setProperty("--bg-base",       "#f1f5f9");
      root.style.setProperty("--bg-card",       "#ffffff");
      root.style.setProperty("--bg-hover",      "#f8fafc");
      root.style.setProperty("--border",        "rgba(0,0,0,0.07)");
      root.style.setProperty("--border-accent", "rgba(180,140,40,0.3)");
      root.style.setProperty("--text-primary",  "#0f172a");
      root.style.setProperty("--text-secondary","#475569");
      root.style.setProperty("--text-muted",    "#94a3b8");
      root.style.setProperty("--accent",        "#b8900a");
      root.style.setProperty("--accent-dim",    "rgba(184,144,10,0.08)");
      root.style.setProperty("--green",         "#059669");
      root.style.setProperty("--red",           "#dc2626");
      root.style.setProperty("--chart-grid",    "rgba(0,0,0,0.06)");
      root.style.setProperty("--sidebar-bg",    "#1e293b");
    }
    document.body.style.background = isDark ? "#080c18" : "#f1f5f9";
  }, [isDark]);
 
  return (
    <ThemeContext.Provider value={{ isDark, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}
 
export function useTheme() {
  return useContext(ThemeContext);
}