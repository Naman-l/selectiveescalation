"use client";

import { useEffect, useState } from "react";

type Theme = "light" | "dark";

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme | null>(null);

  useEffect(() => {
    const saved = window.localStorage.getItem("se-theme");
    if (saved === "light" || saved === "dark") {
      document.documentElement.dataset.theme = saved;
      setTheme(saved);
      return;
    }
    const prefersDark = window.matchMedia(
      "(prefers-color-scheme: dark)",
    ).matches;
    setTheme(prefersDark ? "dark" : "light");
  }, []);

  function toggle() {
    const next: Theme = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    window.localStorage.setItem("se-theme", next);
    setTheme(next);
  }

  const label = theme === "dark" ? "Paper" : "Night";

  return (
    <button
      type="button"
      className="se-btn se-btn--text se-theme-toggle"
      onClick={toggle}
      aria-label={`Switch to ${label} theme`}
    >
      {label}
    </button>
  );
}
