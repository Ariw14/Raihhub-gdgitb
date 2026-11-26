"use client";

import { THEME_STORAGE_KEY } from "@/lib/theme";
import { MoonIcon, SunIcon } from "./Icons";

export default function ThemeToggle() {
  function toggleTheme() {
    const root = document.documentElement;
    const theme = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = theme;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Tema tetap berubah jika penyimpanan browser diblokir.
    }
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-inner border border-line text-ink hover:border-line-strong hover:bg-surface"
    >
      <span className="theme-action-dark">
        <MoonIcon />
        <span className="sr-only">Aktifkan mode gelap</span>
      </span>
      <span className="theme-action-light">
        <SunIcon />
        <span className="sr-only">Aktifkan mode terang</span>
      </span>
    </button>
  );
}
