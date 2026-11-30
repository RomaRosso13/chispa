import { View, Text, Pressable, Image, type ImageSourcePropType } from "react-native";
import AnimatedHeart from "@/components/AnimatedHeart";
import type { Quote } from "@/data/types";
import { haptic } from "@/lib/haptics";
import { copyQuote } from "@/lib/share";
import { makeStyles } from "@/theme";

type Props = {
  quote: Quote;
  image: ImageSourcePropType;
  label: string;
  saved: boolean;
  onToggle: () => void;
};

export default function QuoteRow({ quote, image, label, saved, onToggle }: Props) {
  const styles = useStyles();
  return (
    <View style={styles.row}>
      <Pressable
        style={styles.main}
        onLongPress={() => copyQuote(quote)}
        accessibilityLabel={`${label}. ${quote.text}${quote.author ? `. ${quote.author}` : ""}`}
        accessibilityHint="Mantén presionado para copiar la frase"
      >
        <Image source={image} resizeMode="cover" style={styles.thumb} />
        <View style={styles.texts}>
          <Text style={styles.label}>{label}</Text>
          <Text style={styles.quote}>{quote.text}</Text>
          {quote.author && <Text style={styles.label}>{quote.author}</Text>}
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={saved ? "Quitar de favoritos" : "Guardar en favoritos"}
        onPress={() => {
          haptic.light();
          onToggle();
        }}
        hitSlop={8}
        style={styles.heart}
      >
        <AnimatedHeart id={quote.id} saved={saved} size={24} />
      </Pressable>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  row: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: colors.surface, borderRadius: 20, padding: 12 },
  main: { flex: 1, flexDirection: "row", alignItems: "center", gap: 14 },
  thumb: { width: 72, height: 72, borderRadius: 14 },
  texts: { flex: 1, gap: 2 },
  label: { fontFamily: "Inter_400Regular", fontSize: 12, color: colors.muted },
  quote: { fontFamily: "Fraunces_600SemiBold", fontSize: 16, lineHeight: 21, color: colors.text },
  heart: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
}));
