import { useEffect } from "react";
import { Appearance, StyleSheet, useColorScheme } from "react-native";
import { useApp } from "@/store/app";

export const APP_NAME = "Chispa";

export type ThemeName = "light" | "dark";
export type ThemePreference = "system" | ThemeName;

const dark = {
  bg: "#1B1A24",
  surface: "#26242F",
  border: "#4A4757",
  divider: "#34323F",
  text: "#F7F3EA",
  muted: "#B9B4C4",
  accent: "#F2A33A",
  onAccent: "#1B1A24", // texto e iconos sobre el color de acento
  pressed: "rgba(255,255,255,0.06)",
  backdrop: "rgba(0,0,0,0.5)",
};

export type Colors = typeof dark;

// Contraste AA verificado: acento 4.6:1 sobre el fondo, texto secundario 5:1
const light: Colors = {
  bg: "#F7F3EA",
  surface: "#FFFFFF",
  border: "#D9D2C3",
  divider: "#ECE6DA",
  text: "#1B1A24",
  muted: "#6B6578",
  accent: "#A85A0A",
  onAccent: "#FFFFFF",
  pressed: "rgba(0,0,0,0.05)",
  backdrop: "rgba(0,0,0,0.35)",
};

export const palettes: Record<ThemeName, Colors> = { light, dark };

// Tema efectivo según la preferencia guardada y el modo del sistema
export function useTheme() {
  const preference = useApp((s) => s.theme);
  const system = useColorScheme();
  const name: ThemeName = preference === "system" ? (system === "light" ? "light" : "dark") : preference;
  return { name, colors: palettes[name] };
}

export function useColors() {
  return useTheme().colors;
}

// Hace que los componentes nativos (Switch, selector de hora, alertas) sigan la preferencia
export function useApplyThemePreference() {
  const preference = useApp((s) => s.theme);
  useEffect(() => {
    Appearance.setColorScheme(preference === "system" ? "unspecified" : preference);
  }, [preference]);
}

// Mismo tipo que acepta StyleSheet.create (RN 0.88 no exporta NamedStyles)
type StyleMap = Parameters<typeof StyleSheet.create>[0];

// Estilos que dependen del tema: se crean una vez por tema y se reutilizan
export function makeStyles<S extends StyleMap>(factory: (c: Colors) => S & StyleMap) {
  const cache = new Map<ThemeName, Readonly<S>>();
  return function useStyles(): Readonly<S> {
    const { name, colors } = useTheme();
    const cached = cache.get(name);
    if (cached) return cached;
    const styles = StyleSheet.create<S>(factory(colors));
    cache.set(name, styles);
    return styles;
  };
}
