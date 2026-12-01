import { create } from "zustand";
import { useSyncExternalStore } from "react";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { dayIndex } from "@/lib/daily";
import { extrasPerDay, rewardFor } from "@/lib/streak";
import { LEGACY_COUNT, QUOTES } from "@/data/quotes";
import { LEGACY_IMAGES, images } from "@/data/images";
import type { Quote } from "@/data/types";
import type { ThemePreference } from "@/theme";

export type Category = Quote["category"];

export type Favorite = { id: string; img: number };
// Desde qué día aplica cada selección de categorías (para que el historial no cambie)
export type CategoryPeriod = { from: number; categories: Category[] };
// Desde qué día aplica cada versión del contenido: cuántas frases normales había y si existían las festivas.
// Así agregar frases en una actualización no cambia las frases de días pasados.
// `images` falta en registros creados antes de que hubiera más fondos: se toma como LEGACY_IMAGES.
export type ContentPeriod = { from: number; count: number; specials: boolean; images?: number };

export type Settings = {
  notifEnabled: boolean;
  hour: number;
  minute: number;
  days: number[]; // 0 = lunes ... 6 = domingo
  categories: Category[];
  streakReminder: boolean; // aviso si un día no has abierto la app
  reminderHour: number;
  reminderMinute: number;
};

const defaults: Settings = {
  notifEnabled: true,
  hour: 8,
  minute: 0,
  days: [0, 1, 2, 3, 4, 5, 6],
  categories: ["disciplina", "animo", "calma", "exito", "gratitud"],
  streakReminder: true,
  reminderHour: 20,
  reminderMinute: 0,
};

type AppState = Settings & {
  favorites: Favorite[];
  categoryLog: CategoryPeriod[];
  contentLog: ContentPeriod[];
  collection: string[]; // frases descubiertas (frase del día y extras), en orden
  collect: (id: string) => void;
  syncContent: () => void;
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
  // Premios por ver un anuncio recompensado (máximo AD_REWARDS_PER_DAY de cada tipo al día)
  adExtraDay: number | null;
  adExtraCount: number; // frases extra adicionales ganadas hoy
  adUnlockDay: number | null;
  adUnlockCount: number; // veces que hoy se desbloquearon frases de la colección
  adUnlocks: number; // total de frases de colección ganadas con anuncios (permanente)
  extrasLimit: (day: number) => number;
  grantAdExtra: (day: number) => boolean;
  grantAdUnlocks: (day: number) => boolean;
  recordVisit: (day: number) => number | null; // devuelve la nueva racha si cambió
  clearReward: () => void;
  unlockExtra: (day: number) => number; // devuelve cuántas extras hay hoy
  toggleFavorite: (id: string, img: number) => void;
  setOnboarded: (v: boolean) => void;
  setFirstDay: (d: number) => void;
  setSettings: (patch: Partial<Settings>) => void;
};

const MAX_VISITS = 400;
export const AD_REWARDS_PER_DAY = 3;
export const AD_UNLOCKS_PER_REWARD = 3;

export const useApp = create<AppState>()(
  persist(
    (set, get) => ({
      ...defaults,
      favorites: [],
      categoryLog: [],
      contentLog: [],
      collection: [],
      collect: (id) => {
        if (!get().collection.includes(id)) set((s) => ({ collection: [...s.collection, id] }));
      },
      syncContent: () => {
        const s = get();
        const today = dayIndex();
        // Usuarios de la primera versión: lo anterior a hoy queda con las 440 frases originales
        const isUpgrade = s.contentLog.length === 0 && s.lastVisit != null;
        let log: ContentPeriod[] = s.contentLog.length
          ? s.contentLog
          : isUpgrade
            ? [{ from: 0, count: LEGACY_COUNT, specials: false, images: LEGACY_IMAGES }]
            : [];
        const last = log.at(-1);
        if (last && last.count === QUOTES.length && last.specials && (last.images ?? LEGACY_IMAGES) === images.length) return;
        const entry = { from: log.length ? today : 0, count: QUOTES.length, specials: true, images: images.length };
        log = [...log.filter((p) => p.from < entry.from), entry];
        set({ contentLog: log });
      },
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
      adExtraDay: null,
      adExtraCount: 0,
      adUnlockDay: null,
      adUnlockCount: 0,
      adUnlocks: 0,
      extrasLimit: (day) => {
        const s = get();
        return extrasPerDay(s.bestStreak) + (s.adExtraDay === day ? s.adExtraCount : 0);
      },
      grantAdExtra: (day) => {
        const s = get();
        const today = s.adExtraDay === day ? s.adExtraCount : 0;
        if (today >= AD_REWARDS_PER_DAY) return false;
        set({ adExtraDay: day, adExtraCount: today + 1 });
        return true;
      },
      grantAdUnlocks: (day) => {
        const s = get();
        const today = s.adUnlockDay === day ? s.adUnlockCount : 0;
        if (today >= AD_REWARDS_PER_DAY) return false;
        set({ adUnlockDay: day, adUnlockCount: today + 1, adUnlocks: s.adUnlocks + AD_UNLOCKS_PER_REWARD });
        return true;
      },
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
        const next = Math.min(current + 1, get().extrasLimit(day));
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
      setSettings: (patch) =>
        set((s) => {
          if (!patch.categories) return patch;
          const today = dayIndex();
          // La primera vez, lo anterior a hoy queda con las categorías que había
          const log = s.categoryLog.length ? s.categoryLog : [{ from: 0, categories: s.categories }];
          const kept = log.filter((p) => p.from < today).slice(-50);
          return { ...patch, categoryLog: [...kept, { from: today, categories: patch.categories }] };
        }),
    }),
    {
      name: "app-store",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({
        favorites: s.favorites,
        categoryLog: s.categoryLog,
        contentLog: s.contentLog,
        collection: s.collection,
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
        adExtraDay: s.adExtraDay,
        adExtraCount: s.adExtraCount,
        adUnlockDay: s.adUnlockDay,
        adUnlockCount: s.adUnlockCount,
        adUnlocks: s.adUnlocks,
        notifEnabled: s.notifEnabled,
        hour: s.hour,
        minute: s.minute,
        days: s.days,
        categories: s.categories,
        streakReminder: s.streakReminder,
        reminderHour: s.reminderHour,
        reminderMinute: s.reminderMinute,
      }),
      onRehydrateStorage: () => (state) => {
        if (state && state.firstDay == null) state.setFirstDay(dayIndex());
        state?.syncContent();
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