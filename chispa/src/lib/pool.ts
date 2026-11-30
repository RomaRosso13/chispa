import { useMemo } from "react";
import quotesData from "@/data/quotes.json";
import type { Quote } from "@/data/types";
import { useApp, type Category } from "@/store/app";

const all = quotesData as Quote[];

// Frases disponibles según las categorías elegidas (nunca vacío)
export function getPool(categories: Category[]): Quote[] {
  const pool = all.filter((q) => categories.includes(q.category));
  return pool.length ? pool : all;
}

export function usePool(): Quote[] {
  const categories = useApp((s) => s.categories);
  return useMemo(() => getPool(categories), [categories]);
}