import normalData from "@/data/quotes.json";
import specialData from "@/data/special.json";
import type { Quote } from "@/data/types";

// Frases normales. Solo agrega al final: el orden decide la frase de cada día.
export const QUOTES = normalData as Quote[];

// Frases de festividades (salen solas en su fecha)
export const SPECIAL = specialData as Quote[];

// Cuántas frases normales tenía la primera versión publicada (para no cambiar su historial)
export const LEGACY_COUNT = 440;

export const TOTAL_QUOTES = QUOTES.length + SPECIAL.length;

const byId = new Map([...QUOTES, ...SPECIAL].map((q) => [q.id, q]));

export const quoteById = (id: string) => byId.get(id);
