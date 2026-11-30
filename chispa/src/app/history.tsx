import { useMemo } from "react";
import { FlatList } from "react-native";
import Screen from "@/components/Screen";
import QuoteRow from "@/components/QuoteRow";
import { images } from "@/data/images";
import { useApp } from "@/store/app";
import { usePool } from "@/lib/pool";
import { dateFromIndex, getDailyByIndex } from "@/lib/daily";
import { useToday } from "@/lib/useToday";

const MAX_DAYS = 30;

export default function History() {
  const firstDay = useApp((s) => s.firstDay);
  const favorites = useApp((s) => s.favorites);
  const toggle = useApp((s) => s.toggleFavorite);
  const pool = usePool();
  const today = useToday();

  const items = useMemo(() => {
    const count = firstDay == null ? 1 : Math.max(1, Math.min(today - firstDay + 1, MAX_DAYS));
    return Array.from({ length: count }, (_, i) => {
      const d = today - i;
      const { quote, image, imageIndex } = getDailyByIndex(pool, images, d);
      const date = dateFromIndex(d).toLocaleDateString("es-MX", {
        timeZone: "UTC",
        weekday: "long",
        day: "numeric",
        month: "short",
      });
      const label = d === today ? `Hoy · ${date}` : date.charAt(0).toUpperCase() + date.slice(1);
      return { d, quote, image, imageIndex, label };
    });
  }, [firstDay, pool, today]);

  const savedIds = useMemo(() => new Set(favorites.map((f) => f.id)), [favorites]);

  return (
    <Screen title="Historial" back>
      <FlatList
        data={items}
        keyExtractor={(x) => String(x.d)}
        contentContainerStyle={{ gap: 12, paddingBottom: 16 }}
        renderItem={({ item }) => (
          <QuoteRow
            quote={item.quote}
            image={item.image}
            label={item.label}
            saved={savedIds.has(item.quote.id)}
            onToggle={() => toggle(item.quote.id, item.imageIndex)}
          />
        )}
      />
    </Screen>
  );
}
