import { SPECIAL } from "@/data/quotes";
import type { OccasionId, Quote } from "@/data/types";
import { dateFromIndex } from "@/lib/daily";

export type Occasion = {
  id: OccasionId;
  name: string; // etiqueta de la tarjeta
  greeting: string; // título de la notificación
  days: number; // cuántos días dura
  // ¿El día (mes 0-11, día del mes, día de la semana 0 = domingo) es parte de la festividad?
  // Devuelve el número de día dentro de la festividad (0, 1...) o -1.
  match: (month: number, date: number, weekday: number) => number;
};

const on = (m: number, d: number, days = 1) => (month: number, date: number) =>
  month === m && date >= d && date < d + days ? date - d : -1;

export const OCCASIONS: Occasion[] = [
  { id: "anio-nuevo", name: "Año Nuevo", days: 1, greeting: "¡Feliz Año Nuevo!", match: on(0, 1) },
  { id: "amor-amistad", name: "Amor y amistad", days: 1, greeting: "¡Feliz día del amor y la amistad!", match: on(1, 14) },
  { id: "dia-mujer", name: "Día de la Mujer", days: 1, greeting: "Día Internacional de la Mujer", match: on(2, 8) },
  { id: "primavera", name: "Primavera", days: 1, greeting: "¡Llegó la primavera!", match: on(2, 21) },
  { id: "dia-nino", name: "Día del Niño", days: 1, greeting: "¡Feliz Día del Niño!", match: on(3, 30) },
  { id: "dia-madres", name: "Día de las Madres", days: 1, greeting: "¡Feliz Día de las Madres!", match: on(4, 10) },
  { id: "dia-maestro", name: "Día del Maestro", days: 1, greeting: "¡Feliz Día del Maestro!", match: on(4, 15) },
  {
    id: "dia-padre",
    name: "Día del Padre",
    greeting: "¡Feliz Día del Padre!",
    days: 1,
    // tercer domingo de junio
    match: (month, date, weekday) => (month === 5 && weekday === 0 && date >= 15 && date <= 21 ? 0 : -1),
  },
  { id: "fiestas-patrias", name: "Fiestas patrias", days: 2, greeting: "¡Viva México!", match: on(8, 15, 2) },
  { id: "dia-muertos", name: "Día de Muertos", days: 2, greeting: "Día de Muertos", match: on(10, 1, 2) },
  { id: "navidad", name: "Navidad", days: 2, greeting: "¡Feliz Navidad!", match: on(11, 24, 2) },
  { id: "fin-de-anio", name: "Fin de año", days: 1, greeting: "¡Último día del año!", match: on(11, 31) },
];

const byId = new Map(OCCASIONS.map((o) => [o.id, o]));
export const occasionById = (id: OccasionId) => byId.get(id);

// Festividad del día (si hay) y en qué día de ella vamos
export function occasionOn(day: number): { occasion: Occasion; offset: number; year: number } | undefined {
  const d = dateFromIndex(day);
  const [month, date, weekday, year] = [d.getUTCMonth(), d.getUTCDate(), d.getUTCDay(), d.getUTCFullYear()];
  for (const occasion of OCCASIONS) {
    const offset = occasion.match(month, date, weekday);
    if (offset >= 0) return { occasion, offset, year };
  }
  return undefined;
}

const quotesByOccasion = new Map<OccasionId, Quote[]>();
SPECIAL.forEach((q) => {
  if (!q.occasion) return;
  quotesByOccasion.set(q.occasion, [...(quotesByOccasion.get(q.occasion) ?? []), q]);
});

// Frase de la festividad: cambia cada año y no se repite entre los días de una misma festividad
export function occasionQuote(occasion: Occasion, year: number, offset: number): Quote | undefined {
  const list = quotesByOccasion.get(occasion.id);
  if (!list?.length) return undefined;
  return list[(year * occasion.days + offset) % list.length];
}

// Etiqueta que se muestra en la tarjeta: la festividad o la categoría
export function occasionLabel(q: Quote) {
  return q.occasion ? occasionById(q.occasion)?.name : undefined;
}
