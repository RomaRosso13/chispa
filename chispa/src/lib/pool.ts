import { useMemo } from "react";
import { useShallow } from "zustand/react/shallow";
import { LEGACY_IMAGES, images } from "@/data/images";
import { QUOTES } from "@/data/quotes";
import type { Quote } from "@/data/types";
import { getDailyByIndex } from "@/lib/daily";
import { occasionOn, occasionQuote, type Occasion } from "@/lib/occasions";
import { useApp, type Category, type CategoryPeriod, type ContentPeriod } from "@/store/app";

const cache = new Map<string, Quote[]>();

// Frases disponibles según las categorías y la versión del contenido (nunca vacío).
// Devuelve la misma lista para los mismos datos.
export function getPool(categories: Category[], count = QUOTES.length): Quote[] {
  const key = `${count}:${[...categories].sort().join(",")}`;
  let pool = cache.get(key);
  if (!pool) {
    const available = QUOTES.slice(0, count);
    const filtered = available.filter((q) => categories.includes(q.category));
    pool = filtered.length ? filtered : available;
    cache.set(key, pool);
  }
  return pool;
}

// Último periodo que empezó en o antes del día (los registros están ordenados por fecha)
function periodOn<T extends { from: number }>(day: number, log: T[]): T | undefined {
  let found: T | undefined;
  for (const p of log) {
    if (p.from <= day) found = p;
    else break;
  }
  return found;
}

// Categorías que estaban activas en un día dado
export function categoriesOn(day: number, log: CategoryPeriod[], current: Category[]): Category[] {
  return log.length ? (periodOn(day, log)?.categories ?? current) : current;
}

// Versión del contenido de un día dado
export function contentOn(day: number, log: ContentPeriod[]): Required<Omit<ContentPeriod, "from">> {
  const p = periodOn(day, log);
  return p
    ? { count: p.count, specials: p.specials, images: p.images ?? LEGACY_IMAGES }
    : { count: QUOTES.length, specials: true, images: images.length };
}

const imageSets = new Map<number, typeof images>();
// Fondos disponibles en un día (los primeros `count`); misma lista para el mismo número
function imagesUpTo(count: number) {
  let set = imageSets.get(count);
  if (!set) {
    set = images.slice(0, count);
    imageSets.set(count, set);
  }
  return set;
}

export type DayState = { categories: Category[]; categoryLog: CategoryPeriod[]; contentLog: ContentPeriod[] };

// Frases normales de un día (para la frase del día y las extras)
export function poolFor(day: number, s: DayState) {
  return getPool(categoriesOn(day, s.categoryLog, s.categories), contentOn(day, s.contentLog).count);
}

export type DailyQuote = { quote: Quote; image: (typeof images)[number]; imageIndex: number; occasion?: Occasion };

// La frase del día: la de la festividad si la hay, si no la que toca según categorías y contenido de ese día
export function dailyFor(day: number, s: DayState): DailyQuote {
  const content = contentOn(day, s.contentLog);
  const base = getDailyByIndex(poolFor(day, s), imagesUpTo(content.images), day);
  const special = content.specials ? occasionOn(day) : undefined;
  const quote = special && occasionQuote(special.occasion, special.year, special.offset);
  return quote ? { ...base, quote, occasion: special.occasion } : base;
}

export function useDayState(): DayState {
  return useApp(useShallow((s) => ({ categories: s.categories, categoryLog: s.categoryLog, contentLog: s.contentLog })));
}

// Atajos memorizados para las pantallas
export function useDaily() {
  const s = useDayState();
  return useMemo(
    () => ({ dailyFor: (day: number) => dailyFor(day, s), poolFor: (day: number) => poolFor(day, s) }),
    [s]
  );
}
