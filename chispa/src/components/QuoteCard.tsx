import { View, Text, ImageBackground, StyleSheet, type ImageSourcePropType } from "react-native";
import type { Quote } from "@/data/types";
import { occasionLabel } from "@/lib/occasions";

export const categoryLabels: Record<Quote["category"], string> = {
  disciplina: "Disciplina",
  animo: "Ánimo",
  calma: "Calma",
  exito: "Éxito",
  gratitud: "Gratitud",
};

type Props = {
  quote: Quote;
  image: ImageSourcePropType;
  flat?: boolean; // sin esquinas redondeadas (para la imagen que se comparte)
  watermark?: string; // texto de marca al pie
};

// Etiqueta de la tarjeta: la festividad si es una frase especial, si no la categoría
export function quoteLabel(quote: Quote) {
  return occasionLabel(quote) ?? categoryLabels[quote.category];
}

export function quoteA11yLabel(quote: Quote) {
  return `${quoteLabel(quote)}. ${quote.text}${quote.author ? `. ${quote.author}` : ""}`;
}

// Frases largas usan letra más chica para que nunca se corten
function quoteFont(length: number) {
  const size = length <= 45 ? 32 : length <= 65 ? 28 : 25;
  return { fontSize: size, lineHeight: Math.round(size * 1.25) };
}

export default function QuoteCard({ quote, image, flat, watermark }: Props) {
  const category = quoteLabel(quote);

  return (
    <ImageBackground
      source={image}
      resizeMode="cover"
      style={[styles.card, flat && { borderRadius: 0 }]}
      accessible
      accessibilityLabel={quoteA11yLabel(quote)}
    >
      <View style={styles.overlay} />
      <View style={styles.content}>
        <View style={styles.chip}>
          <Text style={styles.chipText} maxFontSizeMultiplier={1.3}>
            {category}
          </Text>
        </View>
        <Text
          style={[styles.quote, quoteFont(quote.text.length)]}
          maxFontSizeMultiplier={1.3}
        >
          {quote.text}
        </Text>
        {quote.author && (
          <Text style={styles.author} maxFontSizeMultiplier={1.3}>
            {quote.author}
          </Text>
        )}
      </View>
      {watermark && (
        <Text style={styles.watermark} maxFontSizeMultiplier={1}>
          {watermark}
        </Text>
      )}
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, borderRadius: 28, overflow: "hidden", backgroundColor: "#1B1A24" },
  overlay: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(0,0,0,0.35)" },
  content: { flex: 1, padding: 28, alignItems: "center", justifyContent: "center", gap: 24 },
  chip: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 16, backgroundColor: "rgba(0,0,0,0.4)" },
  chipText: { fontFamily: "Inter_600SemiBold", fontSize: 13, color: "#F7F3EA" },
  quote: { fontFamily: "Fraunces_600SemiBold", textAlign: "center", color: "#F7F3EA" },
  author: { fontFamily: "Inter_500Medium", fontSize: 15, color: "#F7F3EA" },
  watermark: {
    position: "absolute",
    bottom: 24,
    alignSelf: "center",
    fontFamily: "Fraunces_600SemiBold",
    fontSize: 16,
    color: "rgba(247,243,234,0.85)",
  },
});
