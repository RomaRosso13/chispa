import { useMemo, useRef, useState } from "react";
import { View, Text, Pressable, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import Animated, { FadeIn } from "react-native-reanimated";
import { captureRef } from "react-native-view-shot";
import * as Sharing from "expo-sharing";
import QuoteCard, { quoteA11yLabel } from "@/components/QuoteCard";
import AnimatedHeart from "@/components/AnimatedHeart";
import ShareSheet, { type ShareAction } from "@/components/ShareSheet";
import { images } from "@/data/images";
import { dateFromIndex, getDailyByIndex, getExtraByIndex } from "@/lib/daily";
import { haptic } from "@/lib/haptics";
import { usePool } from "@/lib/pool";
import { copyQuote, shareQuoteText } from "@/lib/share";
import { showToast } from "@/lib/toast";
import { daysLabel, extrasPerDay } from "@/lib/streak";
import { useToday } from "@/lib/useToday";
import { useApp } from "@/store/app";
import { APP_NAME, makeStyles, useColors } from "@/theme";

const MAX_PAST_DAYS = 30;

export default function Today() {
  const styles = useStyles();
  const colors = useColors();
  const pool = usePool();
  const today = useToday();

  // ?day=N llega al tocar una notificación de un día anterior
  const params = useLocalSearchParams<{ day?: string }>();
  const requested = Number(params.day);
  const day =
    Number.isInteger(requested) && requested < today && requested >= today - MAX_PAST_DAYS ? requested : today;
  const isToday = day === today;

  // Frases extra de hoy: k = 0 es la frase del día, 1..N las extra (N crece con los premios)
  const extraDay = useApp((s) => s.extraDay);
  const extraCount = useApp((s) => s.extraCount);
  const unlockExtra = useApp((s) => s.unlockExtra);
  const extras = isToday && extraDay === today ? extraCount : 0;
  const [viewing, setViewing] = useState({ day: today, k: 0 });
  const k = viewing.day === day ? Math.min(viewing.k, extras) : 0;
  const bestStreak = useApp((s) => s.bestStreak);
  const remaining = extrasPerDay(bestStreak) - extras;

  const { quote, image, imageIndex } = useMemo(
    () => (k === 0 ? getDailyByIndex(pool, images, day) : getExtraByIndex(pool, images, day, k)),
    [pool, day, k]
  );

  const anotherQuote = () => {
    if (remaining <= 0) return showToast("Ya viste todas las de hoy. Vuelve mañana por más");
    haptic.light();
    setViewing({ day, k: unlockExtra(today) });
  };

  const streak = useApp((s) => s.streak);

  const raw = dateFromIndex(day).toLocaleDateString("es-MX", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  const dateLabel = raw.charAt(0).toUpperCase() + raw.slice(1);

  const toggle = useApp((s) => s.toggleFavorite);
  const saved = useApp((s) => s.favorites.some((f) => f.id === quote.id));

  const shotRef = useRef<React.ComponentRef<typeof View>>(null);
  const [capturing, setCapturing] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);

  const shareImage = async () => {
    if (capturing) return;
    try {
      if (!(await Sharing.isAvailableAsync())) {
        Alert.alert("No disponible", "Compartir no está disponible en este dispositivo.");
        return;
      }
      setCapturing(true);
      await new Promise((r) => setTimeout(r, 150)); // deja que se pinte la versión plana
      const uri = await captureRef(shotRef, { format: "png", quality: 1 });
      await Sharing.shareAsync(uri, { mimeType: "image/png", dialogTitle: "Compartir frase" });
    } catch (e) {
      Alert.alert("No se pudo compartir", String(e));
    } finally {
      setCapturing(false);
    }
  };

  const onShareAction = (action: ShareAction) => {
    setSheetOpen(false);
    // Espera a que se cierre el menú antes de abrir el diálogo del sistema o capturar la tarjeta
    setTimeout(() => {
      if (action === "image") shareImage();
      else if (action === "text") shareQuoteText(quote);
      else copyQuote(quote);
    }, 300);
  };

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <Text style={styles.brand} accessibilityRole="header" maxFontSizeMultiplier={1.3}>
            {APP_NAME}
          </Text>
          {streak > 0 && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Racha de ${daysLabel(streak)} seguidos. Ver tu racha`}
              onPress={() => router.navigate("/streak")}
              hitSlop={8}
              style={styles.streak}
            >
              <Ionicons name="flame" size={16} color={colors.accent} />
              <Text style={styles.streakText} maxFontSizeMultiplier={1.3}>
                {streak}
              </Text>
            </Pressable>
          )}
        </View>
        <Text style={styles.date} maxFontSizeMultiplier={1.4}>
          {dateLabel}
        </Text>
      </View>

      {!isToday && (
        <Pressable
          accessibilityRole="button"
          onPress={() => router.setParams({ day: undefined })}
          style={styles.backToday}
        >
          <Ionicons name="arrow-back" size={16} color={colors.accent} />
          <Text style={styles.backTodayText}>Ver la frase de hoy</Text>
        </Pressable>
      )}

      <View style={styles.cardWrap}>
        <Animated.View key={`${day}-${quote.id}`} entering={FadeIn.duration(400)} style={{ flex: 1 }}>
          <Pressable
            style={{ flex: 1 }}
            onLongPress={() => copyQuote(quote)}
            accessibilityLabel={quoteA11yLabel(quote)}
            accessibilityHint="Mantén presionado para copiar la frase"
          >
            <View ref={shotRef} collapsable={false} style={{ flex: 1 }}>
              <QuoteCard quote={quote} image={image} flat={capturing} watermark={capturing ? APP_NAME : undefined} />
            </View>
          </Pressable>
        </Animated.View>
      </View>

      {isToday && (
        <View style={styles.extraRow}>
          <View style={styles.dots}>
            {extras > 0 && Array.from({ length: extras + 1 }, (_, i) => (
              <Pressable
                key={i}
                accessibilityRole="button"
                accessibilityLabel={i === 0 ? "Frase del día" : `Frase extra ${i}`}
                accessibilityState={{ selected: i === k }}
                onPress={() => setViewing({ day, k: i })}
                hitSlop={10}
                style={styles.dotHit}
              >
                <View style={[styles.dot, i === k && styles.dotActive]} />
              </Pressable>
            ))}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={remaining > 0 ? `Otra frase. Quedan ${remaining} hoy` : "No quedan frases extra hoy"}
            onPress={anotherQuote}
            style={styles.anotherBtn}
          >
            <Ionicons name="refresh" size={16} color={remaining > 0 ? colors.accent : colors.muted} />
            <Text style={[styles.anotherText, remaining <= 0 && { color: colors.muted }]} maxFontSizeMultiplier={1.4}>
              {remaining > 0 ? `Otra frase · ${remaining}` : "Vuelve mañana"}
            </Text>
          </Pressable>
        </View>
      )}

      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={saved ? "Quitar de favoritos" : "Guardar en favoritos"}
          onPress={() => {
            haptic.light();
            toggle(quote.id, imageIndex);
          }}
          style={({ pressed }) => [styles.btn, styles.btnOutline, pressed && styles.pressed]}
        >
          <AnimatedHeart id={quote.id} saved={saved} size={22} idleColor={colors.text} />
          <Text style={[styles.btnText, { color: colors.text }]} maxFontSizeMultiplier={1.4}>
            {saved ? "Guardado" : "Guardar"}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Compartir frase"
          onPress={() => {
            haptic.light();
            setSheetOpen(true);
          }}
          style={({ pressed }) => [styles.btn, styles.btnFilled, pressed && styles.pressed]}
        >
          <Ionicons name="share-social-outline" size={22} color={colors.onAccent} />
          <Text style={[styles.btnText, { color: colors.onAccent }]} maxFontSizeMultiplier={1.4}>
            Compartir
          </Text>
        </Pressable>
      </View>

      <ShareSheet visible={sheetOpen} onClose={() => setSheetOpen(false)} onSelect={onShareAction} />
    </SafeAreaView>
  );
}

const useStyles = makeStyles((colors) => ({
  root: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "baseline",
    gap: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  streak: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 14,
    backgroundColor: colors.surface,
  },
  streakText: { fontFamily: "Inter_600SemiBold", fontSize: 14, color: colors.text },
  extraRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingTop: 12 },
  dots: { flexDirection: "row", alignItems: "center" },
  dotHit: { padding: 6 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.border },
  dotActive: { width: 20, backgroundColor: colors.accent },
  anotherBtn: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 44, paddingHorizontal: 4 },
  anotherText: { fontFamily: "Inter_500Medium", fontSize: 14, color: colors.accent },
  brand: { fontFamily: "Fraunces_600SemiBold", fontSize: 24, color: colors.text },
  date: { fontFamily: "Inter_400Regular", fontSize: 13, color: colors.muted },
  backToday: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    minHeight: 44,
    marginHorizontal: 16,
    paddingHorizontal: 8,
  },
  backTodayText: { fontFamily: "Inter_500Medium", fontSize: 14, color: colors.accent },
  cardWrap: { flex: 1, marginHorizontal: 16 },
  actions: { flexDirection: "row", gap: 12, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 16 },
  btn: {
    flex: 1,
    minHeight: 52,
    paddingVertical: 8,
    borderRadius: 26,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  btnOutline: { borderWidth: 1, borderColor: colors.border },
  btnFilled: { backgroundColor: colors.accent },
  pressed: { opacity: 0.8, transform: [{ scale: 0.98 }] },
  btnText: { fontFamily: "Inter_600SemiBold", fontSize: 15 },
}));
