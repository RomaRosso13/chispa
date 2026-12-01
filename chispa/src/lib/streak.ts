import type { Ionicons } from "@expo/vector-icons";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

export function daysLabel(n: number) {
  return n === 1 ? "1 día" : `${n} días`;
}

// La flama crece y cambia de color según la racha actual
export type Level = { min: number; name: string; color: string; glow: string; size: number };

export const LEVELS: Level[] = [
  { min: 0, name: "Chispa", color: "#F7C95C", glow: "rgba(247,201,92,0.35)", size: 76 },
  { min: 3, name: "Llamita", color: "#F2A33A", glow: "rgba(242,163,58,0.38)", size: 92 },
  { min: 7, name: "Fogata", color: "#EF7F2E", glow: "rgba(239,127,46,0.4)", size: 106 },
  { min: 14, name: "Hoguera", color: "#E85A2A", glow: "rgba(232,90,42,0.42)", size: 118 },
  { min: 30, name: "Llama eterna", color: "#E2456B", glow: "rgba(226,69,107,0.42)", size: 130 },
  { min: 100, name: "Sol interior", color: "#B86BF0", glow: "rgba(184,107,240,0.45)", size: 142 },
];

export function levelFor(streak: number) {
  let index = 0;
  LEVELS.forEach((l, i) => {
    if (streak >= l.min) index = i;
  });
  return { level: LEVELS[index], index, next: LEVELS[index + 1] as Level | undefined };
}

// Premios del camino. Se ganan para siempre al alcanzar el día (según la mejor racha).
export type Reward = {
  day: number;
  title: string;
  desc: string;
  icon: IconName;
  unlocks: number; // frases que se desbloquean en la colección de Explorar
  extraQuote?: boolean; // suma una frase extra diaria
};

export const REWARDS: Reward[] = [
  { day: 3, title: "Primera chispa", desc: "Tres días seguidos. ¡Ya empezó el hábito!", icon: "sparkles", unlocks: 5 },
  { day: 7, title: "Semana encendida", desc: "Una semana completa encendiendo tu chispa.", icon: "calendar", unlocks: 5, extraQuote: true },
  { day: 14, title: "Constancia", desc: "Dos semanas sin fallar. Eso es disciplina.", icon: "ribbon", unlocks: 10 },
  { day: 30, title: "Mes de luz", desc: "Un mes entero de constancia. Eso merece celebrarse.", icon: "sunny", unlocks: 10, extraQuote: true },
  { day: 60, title: "Imparable", desc: "Dos meses alimentando tu chispa.", icon: "rocket", unlocks: 15 },
  { day: 100, title: "Centenario", desc: "Cien días. Muy poca gente llega aquí.", icon: "trophy", unlocks: 20 },
  { day: 200, title: "Leyenda", desc: "Tu constancia ya es parte de ti.", icon: "diamond", unlocks: 25 },
  { day: 365, title: "Un año encendido", desc: "Un año entero, un día a la vez.", icon: "star", unlocks: 30 },
];

export const rewardFor = (day: number) => REWARDS.find((r) => r.day === day);

export const nextReward = (streak: number) => REWARDS.find((r) => r.day > streak);

// Frases de la colección de Explorar desbloqueadas por la racha (además de las que ya te tocaron)
const BASE_UNLOCKS = 5;
export function collectionBonus(bestStreak: number) {
  return BASE_UNLOCKS + REWARDS.filter((r) => bestStreak >= r.day).reduce((sum, r) => sum + r.unlocks, 0);
}

// Lo que se gana con un premio, en frases cortas para mostrar
export function rewardPerks(r: Reward) {
  return [r.extraQuote ? "+1 frase extra cada día" : null, `+${r.unlocks} frases en tu colección`].filter((x): x is string => x !== null);
}

// Frases extra por día: 3 base + 1 por cada premio de frase extra ganado
const BASE_EXTRAS = 3;
export function extrasPerDay(bestStreak: number) {
  return BASE_EXTRAS + REWARDS.filter((r) => r.extraQuote && bestStreak >= r.day).length;
}

export type StreakState = { lastVisit: number | null; streak: number };

// Texto del recordatorio de racha para el día `day`, o null si no tiene sentido enviarlo
export function streakReminderContent(s: StreakState, day: number) {
  if (s.lastVisit !== day - 1) return null; // la racha ya se rompió o ese día ya se abrió la app
  const reward = rewardFor(s.streak + 1);
  if (reward) {
    return { title: "¡Hoy ganas un premio!", body: `Abre Chispa antes de medianoche y consigue “${reward.title}”.` };
  }
  if (s.streak >= 2) {
    return { title: "¡No pierdas tu racha!", body: `Tu racha de ${daysLabel(s.streak)} se apaga a medianoche. Abre Chispa y mantenla viva.` };
  }
  return { title: "Tu chispa te espera", body: "Vuelve hoy para empezar tu racha y que tu flama crezca." };
}
