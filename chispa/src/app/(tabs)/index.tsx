import { useEffect, useMemo, useRef, useState } from "react";
import { View, Text, Pressable, FlatList } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import QuoteCard, { quoteA11yLabel } from "@/components/QuoteCard";
import AnimatedHeart from "@/components/AnimatedHeart";
import ShareSheet, { type ShareAction } from "@/components/ShareSheet";
import { images } from "@/data/images";
import { dateFromIndex, getExtraByIndex } from "@/lib/daily";
import { haptic } from "@/lib/haptics";
import { useDaily } from "@/lib/pool";
import { copyQuote, shareQuoteText } from "@/lib/share";
import { showToast } from "@/lib/toast";
import { REWARDS, daysLabel, extrasPerDay } from "@/lib/streak";
import { useShareImage } from "@/lib/useShareImage";
import { useToday } from "@/lib/useToday";
import { AD_REWARDS_PER_DAY, useApp } from "@/store/app";
import { useRewarded } from "@/ads/useRewarded";
import { APP_NAME, makeStyles, useColors } from "@/theme";

const MAX_PAST_DAYS = 30;

type Page = { kind: "quote"; k: number } | { kind: "more" };

export default function Today() {
  const styles = useStyles();
  const colors = useColors();
  const { dailyFor, poolFor } = useDaily();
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
  const bestStreak = useApp((s) => s.bestStreak);
  // Frases extra ganadas hoy viendo un anuncio
  const adExtraDay = useApp((s) => s.adExtraDay);
  const adExtraCount = useApp((s) => s.adExtraCount);
  const grantAdExtra = useApp((s) => s.grantAdExtra);
  const adExtrasToday = adExtraDay === today ? adExtraCount : 0;
  const remaining = extrasPerDay(bestStreak) + adExtrasToday - extras;

  // Carrusel: frase del día, extras desbloqueadas y (hoy) una tarjeta para pedir otra
  const pages: Page[] = useMemo(
    () => [
      ...Array.from({ length: extras + 1 }, (_, k) => ({ kind: "quote" as const, k })),
      ...(isToday ? [{ kind: "more" as const }] : []),
    ],
    [extras, isToday]
  );
  const quoteFor = useMemo(
    () => (k: number) =>
      k === 0 ? dailyFor(day) : { ...getExtraByIndex(poolFor(day), images, day, k), occasion: undefined },
    [dailyFor, poolFor, day]
  );

  const [pos, setPos] = useState({ day: today, index: 0 });
  const index = pos.day === day ? Math.min(pos.index, pages.length - 1) : 0;
  const page = pages[index];
  const k = page.kind === "quote" ? page.k : extras; // en la tarjeta "otra frase" se usa la última vista
  const { quote, imageIndex, occasion } = useMemo(() => quoteFor(k), [quoteFor, k]);
  const onMore = page.kind === "more";

  const listRef = useRef<FlatList<Page>>(null);
  const [width, setWidth] = useState(0);
  const goTo = (i: number) => {
    setPos({ day, index: i });
    listRef.current?.scrollToIndex({ index: i, animated: true });
  };

  // Cada frase que ves se suma a tu colección de Explorar
  const collect = useApp((s) => s.collect);
  useEffect(() => {
    if (!onMore) collect(quote.id);
  }, [quote.id, onMore, collect]);

  const anotherQuote = () => {
    if (remaining <= 0) return showToast("Ya viste todas las de hoy. Vuelve mañana por más");
    haptic.light();
    const next = unlockExtra(today);
    // La nueva frase ocupa el lugar de la tarjeta "otra frase"; si estabas en otra página, te lleva ahí
    if (onMore) setPos({ day, index: next });
    else setTimeout(() => goTo(next), 50);
  };

  const nextExtraReward = REWARDS.find((r) => r.extraQuote && r.day > bestStreak);

  // Al terminarse las extras: ver un anuncio para desbloquear otra (máximo AD_REWARDS_PER_DAY al día)
  const canEarnWithAd = isToday && remaining <= 0 && adExtrasToday < AD_REWARDS_PER_DAY;
  const rewarded = useRewarded(canEarnWithAd, () => {
    if (!grantAdExtra(today)) return;
    haptic.success();
    setPos({ day, index: unlockExtra(today) });
  });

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

  const { ref: shotRef, capturing, share: shareImage } = useShareImage();
  const [sheetOpen, setSheetOpen] = useState(false);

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

      {occasion && k === 0 && !onMore && (
        <View style={styles.occasion} accessible accessibilityLabel={`Hoy: ${occasion.name}`}>
          <Ionicons name="gift-outline" size={16} color={colors.accent} />
          <Text style={styles.occasionText} maxFontSizeMultiplier={1.4}>
            {occasion.greeting}
          </Text>
        </View>
      )}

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

      <View style={styles.cardWrap} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {width > 0 && (
          <FlatList
            ref={listRef}
            key={day} // al cambiar de día vuelve a la frase del día
            data={pages}
            keyExtractor={(p) => (p.kind === "quote" ? `q${p.k}` : "more")}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
            onMomentumScrollEnd={(e) => {
              const i = Math.round(e.nativeEvent.contentOffset.x / width);
              if (i !== index) haptic.select();
              setPos({ day, index: i });
            }}
            extraData={`${index}-${capturing}-${remaining}-${rewarded.loaded}-${rewarded.supported}`}
            renderItem={({ item, index: i }) => {
              if (item.kind === "more") {
                return (
                  <View style={{ width, paddingHorizontal: 4 }}>
                    <View style={styles.more}>
                      <View style={styles.moreIcon}>
                        <Ionicons name={remaining > 0 ? "sparkles" : "moon"} size={30} color={colors.accent} />
                      </View>
                      <Text style={styles.moreTitle}>{remaining > 0 ? "¿Quieres otra frase?" : "Por hoy es todo"}</Text>
                      <Text style={styles.moreText}>
                        {remaining > 0
                          ? remaining === 1
                            ? "Te queda 1 frase extra hoy."
                            : `Te quedan ${remaining} frases extra hoy.`
                          : "Vuelve mañana por tu nueva frase."}
                      </Text>
                      {remaining <= 0 && nextExtraReward && (
                        <Text style={styles.moreText}>
                          Llega a {daysLabel(nextExtraReward.day)} de racha y gana 1 frase extra más cada día.
                        </Text>
                      )}
                      {remaining <= 0 && canEarnWithAd && rewarded.supported ? (
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel="Ver un anuncio para desbloquear otra frase"
                          disabled={!rewarded.loaded}
                          onPress={rewarded.show}
                          style={({ pressed }) => [styles.moreBtn, pressed && styles.pressed, !rewarded.loaded && styles.disabled]}
                        >
                          <Ionicons name="play-circle-outline" size={18} color={colors.onAccent} />
                          <Text style={styles.moreBtnText}>{rewarded.loaded ? "Ver un anuncio y desbloquear otra" : "Cargando anuncio…"}</Text>
                        </Pressable>
                      ) : null}
                      <Pressable
                        accessibilityRole="button"
                        onPress={remaining > 0 ? anotherQuote : () => router.navigate("/streak")}
                        style={({ pressed }) => [
                          remaining <= 0 && canEarnWithAd && rewarded.supported ? styles.moreLink : styles.moreBtn,
                          pressed && styles.pressed,
                        ]}
                      >
                        {remaining <= 0 && canEarnWithAd && rewarded.supported ? (
                          <Text style={styles.moreLinkText}>Ver mi racha</Text>
                        ) : (
                          <>
                            <Ionicons name={remaining > 0 ? "refresh" : "flame"} size={18} color={colors.onAccent} />
                            <Text style={styles.moreBtnText}>{remaining > 0 ? "Descubrir otra frase" : "Ver mi racha"}</Text>
                          </>
                        )}
                      </Pressable>
                    </View>
                  </View>
                );
              }
              const q = quoteFor(item.k);
              // Solo la tarjeta visible se captura al compartir como imagen
              const active = i === index;
              return (
                <Pressable
                  style={{ width, paddingHorizontal: 4 }}
                  onLongPress={() => copyQuote(q.quote)}
                  accessibilityLabel={quoteA11yLabel(q.quote)}
                  accessibilityHint={isToday ? "Desliza para ver otra frase. Mantén presionado para copiar" : "Mantén presionado para copiar la frase"}
                >
                  <View ref={active ? shotRef : undefined} collapsable={false} style={{ flex: 1 }}>
                    <QuoteCard
                      quote={q.quote}
                      image={q.image}
                      flat={active && capturing}
                      watermark={active && capturing ? APP_NAME : undefined}
                    />
                  </View>
                </Pressable>
              );
            }}
          />
        )}
      </View>

      {isToday && (
        <View style={styles.extraRow}>
          <View style={styles.dots}>
            {pages.map((p, i) => (
              <Pressable
                key={i}
                accessibilityRole="button"
                accessibilityLabel={p.kind === "more" ? "Pedir otra frase" : p.k === 0 ? "Frase del día" : `Frase extra ${p.k}`}
                accessibilityState={{ selected: i === index }}
                onPress={() => goTo(i)}
                hitSlop={10}
                style={styles.dotHit}
              >
                {p.kind === "more" ? (
                  <Ionicons name="add" size={14} color={i === index ? colors.accent : colors.border} />
                ) : (
                  <View style={[styles.dot, i === index && styles.dotActive]} />
                )}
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
          disabled={onMore}
          onPress={() => {
            haptic.light();
            toggle(quote.id, imageIndex);
          }}
          style={({ pressed }) => [styles.btn, styles.btnOutline, pressed && styles.pressed, onMore && styles.disabled]}
        >
          <AnimatedHeart id={quote.id} saved={saved} size={22} idleColor={colors.text} />
          <Text style={[styles.btnText, { color: colors.text }]} maxFontSizeMultiplier={1.4}>
            {saved ? "Guardado" : "Guardar"}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Compartir frase"
          disabled={onMore}
          onPress={() => {
            haptic.light();
            setSheetOpen(true);
          }}
          style={({ pressed }) => [styles.btn, styles.btnFilled, pressed && styles.pressed, onMore && styles.disabled]}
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
  occasion: { flexDirection: "row", alignItems: "center", gap: 8, marginHorizontal: 24, marginBottom: 10 },
  occasionText: { fontFamily: "Inter_600SemiBold", fontSize: 14, color: colors.accent },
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
  cardWrap: { flex: 1, marginHorizontal: 12 },
  more: {
    flex: 1,
    borderRadius: 28,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    padding: 28,
    gap: 14,
  },
  moreIcon: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.divider, alignItems: "center", justifyContent: "center" },
  moreTitle: { fontFamily: "Fraunces_600SemiBold", fontSize: 26, lineHeight: 32, color: colors.text, textAlign: "center" },
  moreText: { fontFamily: "Inter_400Regular", fontSize: 15, lineHeight: 22, color: colors.muted, textAlign: "center" },
  moreBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 20,
    borderRadius: 24,
    backgroundColor: colors.accent,
    marginTop: 6,
  },
  moreLink: { minHeight: 44, justifyContent: "center", paddingHorizontal: 12 },
  moreLinkText: { fontFamily: "Inter_600SemiBold", fontSize: 15, color: colors.accent },
  moreBtnText: { fontFamily: "Inter_600SemiBold", fontSize: 15, color: colors.onAccent },
  disabled: { opacity: 0.4 },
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
