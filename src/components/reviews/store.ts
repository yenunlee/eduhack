"use client";

import { useSyncExternalStore } from "react";
import type { Audience, SavedReview, SavedTool } from "@/lib/reviews";

/**
 * What this browser remembers for the demo account. DEMO: there is no account or backend, so
 * reviews and saved tools live in localStorage, shared by every tab through the storage event.
 */
function listStore<T>(key: string) {
  const EMPTY: T[] = [];
  const listeners = new Set<() => void>();
  let cache: T[] | null = null;

  const read = (): T[] => {
    if (cache) return cache;
    try {
      const parsed = JSON.parse(localStorage.getItem(key) ?? "[]");
      cache = Array.isArray(parsed) ? parsed : [];
    } catch {
      cache = [];
    }
    return cache ?? EMPTY;
  };

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    const onStorage = (e: StorageEvent) => {
      if (e.key === key) {
        cache = null;
        listener();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  };

  const write = (next: T[]) => {
    cache = next;
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* storage blocked: it still counts for this visit */
    }
    listeners.forEach((l) => l());
  };

  return { read, write, use: () => useSyncExternalStore(subscribe, read, () => EMPTY) };
}

const reviews = listStore<SavedReview>("meno.reviews.v1");
const saved = listStore<SavedTool>("meno.saved.v1");

/** One review per tool and audience: a new one replaces the last. */
export function saveReview(review: SavedReview) {
  reviews.write([...reviews.read().filter((r) => !(r.toolId === review.toolId && r.audience === review.audience)), review]);
}

export function useSavedReviews(): SavedReview[] {
  return reviews.use();
}

export function findReview(list: SavedReview[], toolId: string, audience: Audience): SavedReview | null {
  return list.find((r) => r.toolId === toolId && r.audience === audience) ?? null;
}

/** A tool the teacher saved from their results, to use and review later. */
export function toggleSavedTool(toolId: string) {
  const list = saved.read();
  saved.write(list.some((s) => s.toolId === toolId) ? list.filter((s) => s.toolId !== toolId) : [...list, { toolId, at: Date.now() }]);
}

export function useSavedTools(): SavedTool[] {
  return saved.use();
}
