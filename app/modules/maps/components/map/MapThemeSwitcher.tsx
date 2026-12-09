"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/app/modules/maps/hooks/useTheme";

/**
 * MapThemeSwitcher - Toggle between light and dark themes
 * Also switches the base map tile layer accordingly
 */
export function MapThemeSwitcher() {
  const { theme, toggleTheme, mounted } = useTheme();

  // Prevent hydration mismatch
  if (!mounted) {
    return (
      <button className="rounded-full bg-surface-raised p-2 shadow-lg">
        <div className="h-5 w-5" />
      </button>
    );
  }

  return (
    <button
      onClick={toggleTheme}
      className="rounded-full bg-surface-raised p-2 shadow-lg hover:bg-surface-alt transition-colors"
      title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      aria-label={
        theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
      }
    >
      {theme === "dark" ? (
        <Sun className="h-5 w-5 text-ink-muted" />
      ) : (
        <Moon className="h-5 w-5 text-ink-muted" />
      )}
    </button>
  );
}
