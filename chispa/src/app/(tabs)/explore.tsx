import { useMemo, useState } from "react";
import { View, Text, Pressable, ScrollView, FlatList } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Screen from "@/components/Screen";
import Chip from "@/components/Chip";
import QuoteCard, { categoryLabels, quoteA11yLabel } from "@/components/QuoteCard";
import AnimatedHeart from "@/components/AnimatedHeart";
import quotesData from "@/data/quotes.json";
import { images } from "@/data/images";
import type { Quote } from "@/data/types";
import { imageIndexFor, shuffled } from "@/lib/daily";
import { haptic } from "@/lib/haptics";
import { copyQuote, shareQuoteText } from "@/lib/share";
import { useApp, type Category } from "@/store/app";
import { makeStyles, useColors } from "@/theme";

type Filter = Category | "todas";

const all = quotesData as Quote[];
const FILTERS: { id: Filter; label: string }[] = [
  { id: "todas", label: "Todas" },
  ...Object.entries(categoryLabels).map(([id, label]) => ({ id: id as Category, label })),
];

// Orden fijo y mezclado para que las categorías no salgan en bloques
const ORDERED = shuffled(all, 4242);

export default function Explore() {
  const styles = useStyles();
  const colors = useColors();
  const [filter, setFilter] = useState<Filter>("todas");
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);

  const items = useMemo(() => (filter === "todas" ? ORDERED : ORDERED.filter((q) => q.category === filter)), [filter]);
  const current = items[Math.min(index, items.length - 1)];

  const toggle = useApp((s) => s.toggleFavorite);
  const saved = useApp((s) => s.favorites.some((f) => f.id === current?.id));

  const choose = (f: Filter) => {
    setFilter(f);
    setIndex(0);
  };

  return (
    <Screen title="Explorar">
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
          {FILTERS.map((f) => (
            <Chip key={f.id} label={f.label} selected={filter === f.id} onPress={() => choose(f.id)} />
          ))}
        </ScrollView>
      </View>

      <View style={styles.pager} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {width > 0 && (
          <FlatList
            key={filter} // al cambiar de categoría vuelve a la primera tarjeta
            data={items}
            keyExtractor={(q) => q.id}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
            initialNumToRender={2}
            maxToRenderPerBatch={3}
            windowSize={5}
            onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
            renderItem={({ item }) => (
              <Pressable
                style={{ width, paddingHorizontal: 4 }}
                onLongPress={() => copyQuote(item)}
                accessibilityLabel={quoteA11yLabel(item)}
                accessibilityHint="Desliza para ver otra frase. Mantén presionado para copiar"
              >
                <QuoteCard quote={item} image={images[imageIndexFor(item.id, images.length)]} />
              </Pressable>
            )}
          />
        )}
      </View>

      {current && (
        <View style={styles.footer}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={saved ? "Quitar de favoritos" : "Guardar en favoritos"}
            onPress={() => {
              haptic.light();
              toggle(current.id, imageIndexFor(current.id, images.length));
            }}
            style={styles.iconBtn}
          >
            <AnimatedHeart id={current.id} saved={saved} size={26} idleColor={colors.text} />
          </Pressable>

          <Text style={styles.counter} maxFontSizeMultiplier={1.3} accessibilityLabel={`Frase ${index + 1} de ${items.length}`}>
            {index + 1} / {items.length}
          </Text>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Compartir frase como texto"
            onPress={() => {
              haptic.light();
              shareQuoteText(current);
            }}
            style={styles.iconBtn}
          >
            <Ionicons name="share-social-outline" size={24} color={colors.text} />
          </Pressable>
        </View>
      )}
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  filters: { gap: 8, paddingHorizontal: 4, paddingBottom: 12 },
  pager: { flex: 1, marginHorizontal: -4 },
  footer: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 12, paddingHorizontal: 8 },
  iconBtn: { width: 52, height: 52, borderRadius: 26, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  counter: { fontFamily: "Inter_500Medium", fontSize: 14, color: colors.muted },
}));
