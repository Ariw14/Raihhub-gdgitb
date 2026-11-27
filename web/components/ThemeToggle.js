"use client";

import { THEME_STORAGE_KEY } from "@/lib/theme";
import { MoonIcon, SunIcon } from "./Icons";

export default function ThemeToggle() {
  function toggleTheme() {
    const root = document.documentElement;
    const current =
      root.dataset.theme ||
      (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    const nextTheme = current === "dark" ? "light" : "dark";
    root.dataset.theme = nextTheme;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch {}
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="btn btn-quiet btn-icon"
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
