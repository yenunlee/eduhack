"use client";

import { useSyncExternalStore } from "react";
import { orb } from "@/components/orb/engine";
import { soundOn, subscribeSound } from "./sound";
import { THEME_KEY } from "./theme-boot";

export type Theme = "light" | "dark";

const listeners = new Set<() => void>();

export function getTheme(): Theme {
  if (typeof document === "undefined") return "light";
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

export function setTheme(theme: Theme) {
  const root = document.documentElement;
  // Colours cross-fade for a moment instead of snapping.
  root.classList.add("theme-switching");
  window.setTimeout(() => root.classList.remove("theme-switching"), 450);
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    /* storage blocked */
  }
  orb.setTheme(theme);
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, getTheme, () => "light");
}

export function useSound(): boolean {
  return useSyncExternalStore(subscribeSound, soundOn, () => true);
}
