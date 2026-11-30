import { create } from "zustand";
import { useSyncExternalStore } from "react";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { dayIndex } from "@/lib/daily";
import { extrasPerDay, rewardFor } from "@/lib/streak";
import type { Quote } from "@/data/types";
import type { ThemePreference } from "@/theme";

export type Category = Quote["category"];

export type Favorite = { id: string; img: number };

export type Settings = {
  notifEnabled: boolean;
  hour: number;
  minute: number;
  days: number[]; // 0 = lunes ... 6 = domingo
  categories: Category[];
};

const defaults: Settings = {
  notifEnabled: true,
  hour: 8,
  minute: 0,
  days: [0, 1, 2, 3, 4, 5, 6],
  categories: ["disciplina", "animo", "calma", "exito", "gratitud"],
};

type AppState = Settings & {
  favorites: Favorite[];
  theme: ThemePreference;
  setTheme: (t: ThemePreference) => void;
  onboarded: boolean;
  firstDay: number | null;
  // Racha: días seguidos abriendo la app
  lastVisit: number | null;
  streak: number;
  bestStreak: number;
  visits: number[]; // días en que se abrió la app (ordenados, máx. ~1 año)
  pendingReward: number | null; // premio recién ganado que falta celebrar
  // Frases extra desbloqueadas hoy
  extraDay: number | null;
  extraCount: number;
  recordVisit: (day: number) => number | null; // devuelve la nueva racha si cambió
  clearReward: () => void;
  unlockExtra: (day: number) => number; // devuelve cuántas extras hay hoy
  toggleFavorite: (id: string, img: number) => void;
  setOnboarded: (v: boolean) => void;
  setFirstDay: (d: number) => void;
  setSettings: (patch: Partial<Settings>) => void;
};

const MAX_VISITS = 400;

export const useApp = create<AppState>()(
  persist(
    (set, get) => ({
      ...defaults,
      favorites: [],
      theme: "system",
      setTheme: (theme) => set({ theme }),
      onboarded: false,
      firstDay: null,
      lastVisit: null,
      streak: 0,
      bestStreak: 0,
      visits: [],
      pendingReward: null,
      extraDay: null,
      extraCount: 0,
      recordVisit: (day) => {
        const { lastVisit, streak, bestStreak } = get();
        let visits = get().visits;
        // Usuarios de versiones anteriores: reconstruye los días de la racha que ya tenían
        if (visits.length === 0 && lastVisit != null && streak > 0) {
          visits = Array.from({ length: streak }, (_, i) => lastVisit - streak + 1 + i);
        }
        if (lastVisit === day) {
          if (visits !== get().visits) set({ visits });
          return null;
        }
        const next = lastVisit === day - 1 ? streak + 1 : 1;
        const newReward = next > bestStreak && rewardFor(next) ? next : null;
        set((s) => ({
          lastVisit: day,
          streak: next,
          bestStreak: Math.max(bestStreak, next),
          visits: [...visits.filter((v) => v > day - MAX_VISITS && v !== day), day],
          pendingReward: newReward ?? s.pendingReward,
        }));
        return next;
      },
      clearReward: () => set({ pendingReward: null }),
      unlockExtra: (day) => {
        const { extraDay, extraCount } = get();
        const current = extraDay === day ? extraCount : 0;
        const next = Math.min(current + 1, extrasPerDay(get().bestStreak));
        set({ extraDay: day, extraCount: next });
        return next;
      },
      toggleFavorite: (id, img) =>
        set((s) => ({
          favorites: s.favorites.some((f) => f.id === id)
            ? s.favorites.filter((f) => f.id !== id)
            : [{ id, img }, ...s.favorites],
        })),
      setOnboarded: (v) => set({ onboarded: v }),
      setFirstDay: (d) => set({ firstDay: d }),
      setSettings: (patch) => set(patch),
    }),
    {
      name: "app-store",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({
        favorites: s.favorites,
        theme: s.theme,
        onboarded: s.onboarded,
        firstDay: s.firstDay,
        lastVisit: s.lastVisit,
        streak: s.streak,
        bestStreak: s.bestStreak,
        visits: s.visits,
        pendingReward: s.pendingReward,
        extraDay: s.extraDay,
        extraCount: s.extraCount,
        notifEnabled: s.notifEnabled,
        hour: s.hour,
        minute: s.minute,
        days: s.days,
        categories: s.categories,
      }),
      onRehydrateStorage: () => (state) => {
        if (state && state.firstDay == null) state.setFirstDay(dayIndex());
      },
    }
  )
);

// true cuando el store ya leyó los datos guardados en AsyncStorage
export function useHydrated() {
  return useSyncExternalStore(
    (onChange) => useApp.persist.onFinishHydration(onChange),
    () => useApp.persist.hasHydrated()
  );
}