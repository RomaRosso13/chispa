import { useMemo } from "react";
import { FlatList, Text } from "react-native";
import Screen from "@/components/Screen";
import QuoteRow from "@/components/QuoteRow";
import { categoryLabels } from "@/components/QuoteCard";
import quotesData from "@/data/quotes.json";
import { images } from "@/data/images";
import type { Quote } from "@/data/types";
import { useApp } from "@/store/app";
import { useColors } from "@/theme";

const quotesById = new Map((quotesData as Quote[]).map((q) => [q.id, q]));

export default function Favorites() {
  const favorites = useApp((s) => s.favorites);
  const toggle = useApp((s) => s.toggleFavorite);
  const colors = useColors();

  const items = useMemo(
    () =>
      favorites.flatMap((fav) => {
        const quote = quotesById.get(fav.id);
        return quote ? [{ fav, quote }] : [];
      }),
    [favorites]
  );

  return (
    <Screen title="Favoritos">
      <FlatList
        data={items}
        keyExtractor={(x) => x.fav.id}
        contentContainerStyle={{ gap: 12, paddingBottom: 16 }}
        ListEmptyComponent={
          <Text style={{ color: colors.muted, fontFamily: "Inter_400Regular", fontSize: 15, padding: 8 }}>
            Aún no tienes favoritas. Toca el corazón en la frase del día.
          </Text>
        }
        renderItem={({ item }) => (
          <QuoteRow
            quote={item.quote}
            image={images[item.fav.img] ?? images[0]}
            label={categoryLabels[item.quote.category]}
            saved
            onToggle={() => toggle(item.fav.id, item.fav.img)}
          />
        )}
      />
    </Screen>
  );
}
