import { Share } from "react-native";
import * as Clipboard from "expo-clipboard";
import type { Quote } from "@/data/types";
import { haptic } from "@/lib/haptics";
import { showToast } from "@/lib/toast";
import { APP_NAME } from "@/theme";

// Comillas según la RAE: « » por fuera; las frases usan “ ” cuando citan algo por dentro
export function formatQuote(q: Quote) {
  return `«${q.text}»${q.author ? ` — ${q.author}` : ""}`;
}

export async function shareQuoteText(q: Quote) {
  try {
    await Share.share({ message: `${formatQuote(q)}\n\nVía ${APP_NAME}` });
  } catch {
    showToast("No se pudo compartir");
  }
}

export async function copyQuote(q: Quote) {
  try {
    await Clipboard.setStringAsync(formatQuote(q));
    haptic.success();
    showToast("Frase copiada");
  } catch {
    showToast("No se pudo copiar");
  }
}
