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
  extraQuote?: boolean; // suma una frase extra diaria
};

export const REWARDS: Reward[] = [
  { day: 3, title: "Primera chispa", desc: "Tres días seguidos. ¡Ya empezó el hábito!", icon: "sparkles" },
  { day: 7, title: "Semana encendida", desc: "Ganas 1 frase extra más cada día.", icon: "calendar", extraQuote: true },
  { day: 14, title: "Constancia", desc: "Dos semanas sin fallar. Eso es disciplina.", icon: "ribbon" },
  { day: 30, title: "Mes de luz", desc: "Ganas otra frase extra más cada día.", icon: "sunny", extraQuote: true },
  { day: 60, title: "Imparable", desc: "Dos meses alimentando tu chispa.", icon: "rocket" },
  { day: 100, title: "Centenario", desc: "Cien días. Muy poca gente llega aquí.", icon: "trophy" },
  { day: 200, title: "Leyenda", desc: "Tu constancia ya es parte de ti.", icon: "diamond" },
  { day: 365, title: "Un año encendido", desc: "Un año entero, un día a la vez.", icon: "star" },
];

export const rewardFor = (day: number) => REWARDS.find((r) => r.day === day);

export const nextReward = (streak: number) => REWARDS.find((r) => r.day > streak);

// Frases extra por día: 3 base + 1 por cada premio de frase extra ganado
const BASE_EXTRAS = 3;
export function extrasPerDay(bestStreak: number) {
  return BASE_EXTRAS + REWARDS.filter((r) => r.extraQuote && bestStreak >= r.day).length;
}
