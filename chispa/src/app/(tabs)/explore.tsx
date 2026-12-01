import { useMemo, useState } from "react";
import { View, Text, Pressable, ScrollView, FlatList } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import Screen from "@/components/Screen";
import Chip from "@/components/Chip";
import QuoteCard, { categoryLabels, quoteA11yLabel } from "@/components/QuoteCard";
import AnimatedHeart from "@/components/AnimatedHeart";
import ShareSheet, { type ShareAction } from "@/components/ShareSheet";
import ProgressBar from "@/components/streak/ProgressBar";
import { images } from "@/data/images";
import { QUOTES, SPECIAL, TOTAL_QUOTES, quoteById } from "@/data/quotes";
import type { Quote } from "@/data/types";
import { imageIndexFor, shuffled } from "@/lib/daily";
import { haptic } from "@/lib/haptics";
import { dailyFor, useDayState } from "@/lib/pool";
import { copyQuote, shareQuoteText } from "@/lib/share";
import { collectionBonus, daysLabel, nextReward } from "@/lib/streak";
import { useShareImage } from "@/lib/useShareImage";
import { AD_REWARDS_PER_DAY, AD_UNLOCKS_PER_REWARD, useApp, type Category } from "@/store/app";
import AdBanner from "@/ads/AdBanner";
import { useRewarded } from "@/ads/useRewarded";
import { useToday } from "@/lib/useToday";
import { showToast } from "@/lib/toast";
import { APP_NAME, makeStyles, useColors } from "@/theme";

type Filter = Category | "todas" | "festivas";

const FILTERS: { id: Filter; label: string }[] = [
  { id: "todas", label: "Todas" },
  ...Object.entries(categoryLabels).map(([id, label]) => ({ id: id as Category, label })),
  { id: "festivas", label: "Festivas" },
];

// Orden fijo y mezclado en el que se desbloquean las frases de regalo por la racha
const BONUS_ORDER = shuffled(QUOTES, 4242);

const matches = (q: Quote, f: Filter) =>
  f === "todas" ? true : f === "festivas" ? !!q.occasion : !q.occasion && q.category === f;

const totalFor = (f: Filter) =>
  f === "todas" ? TOTAL_QUOTES : f === "festivas" ? SPECIAL.length : QUOTES.filter((q) => q.category === f).length;

type Item = { kind: "quote"; quote: Quote } | { kind: "locked" };

// Frases desbloqueadas: las que te tocaron (más recientes primero) y las de regalo por tu racha
function useUnlocked() {
  const collection = useApp((s) => s.collection);
  const visits = useApp((s) => s.visits);
  const bestStreak = useApp((s) => s.bestStreak);
  const adUnlocks = useApp((s) => s.adUnlocks);
  const dayState = useDayState();

  return useMemo(() => {
    const seen = new Set<string>();
    const list: Quote[] = [];
    const add = (q: Quote | undefined) => {
      if (q && !seen.has(q.id)) {
        seen.add(q.id);
        list.push(q);
      }
    };
    [...collection].reverse().forEach((id) => add(quoteById(id)));
    // Días anteriores a la colección (usuarios de versiones previas)
    [...visits].reverse().forEach((d) => add(dailyFor(d, dayState).quote));
    let bonus = collectionBonus(bestStreak) + adUnlocks;
    for (const q of BONUS_ORDER) {
      if (bonus <= 0) break;
      if (!seen.has(q.id)) {
        add(q);
        bonus--;
      }
    }
    return list;
  }, [collection, visits, bestStreak, adUnlocks, dayState]);
}

export default function Explore() {
  const styles = useStyles();
  const colors = useColors();
  const [filter, setFilter] = useState<Filter>("todas");
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);

  const unlocked = useUnlocked();
  const bestStreak = useApp((s) => s.bestStreak);
  const quotes = useMemo(() => unlocked.filter((q) => matches(q, filter)), [unlocked, filter]);
  const total = totalFor(filter);
  const missing = total - quotes.length;
  const items: Item[] = useMemo(
    () => [...quotes.map((quote) => ({ kind: "quote" as const, quote })), ...(missing > 0 ? [{ kind: "locked" as const }] : [])],
    [quotes, missing]
  );
  const currentItem = items[Math.min(index, items.length - 1)];
  const current = currentItem?.kind === "quote" ? currentItem.quote : undefined;

  const toggle = useApp((s) => s.toggleFavorite);
  const saved = useApp((s) => s.favorites.some((f) => f.id === current?.id));

  const { ref: shotRef, capturing, share: shareImage } = useShareImage();
  const [sheetOpen, setSheetOpen] = useState(false);

  const onShareAction = (action: ShareAction) => {
    setSheetOpen(false);
    if (!current) return;
    // Espera a que se cierre el menú antes de abrir el diálogo del sistema o capturar la tarjeta
    setTimeout(() => {
      if (action === "image") shareImage();
      else if (action === "text") shareQuoteText(current);
      else copyQuote(current);
    }, 300);
  };

  const choose = (f: Filter) => {
    setFilter(f);
    setIndex(0);
  };

  const goal = nextReward(bestStreak);

  // Ver un anuncio para desbloquear frases de la colección (máximo AD_REWARDS_PER_DAY veces al día)
  const today = useToday();
  const adUnlockDay = useApp((s) => s.adUnlockDay);
  const adUnlockCount = useApp((s) => s.adUnlockCount);
  const grantAdUnlocks = useApp((s) => s.grantAdUnlocks);
  const adLeft = AD_REWARDS_PER_DAY - (adUnlockDay === today ? adUnlockCount : 0);
  const canUnlockWithAd = filter !== "festivas" && missing > 0 && adLeft > 0;
  const rewarded = useRewarded(canUnlockWithAd && currentItem?.kind === "locked", () => {
    if (!grantAdUnlocks(today)) return;
    haptic.success();
    showToast(`¡+${AD_UNLOCKS_PER_REWARD} frases en tu colección!`);
  });

  return (
    <Screen title="Explorar">
      <View style={styles.progress} accessible accessibilityLabel={`Tu colección: ${unlocked.length} de ${TOTAL_QUOTES} frases`}>
        <View style={styles.progressHead}>
          <Text style={styles.progressLabel}>Tu colección</Text>
          <Text style={styles.progressCount}>
            {unlocked.length} / {TOTAL_QUOTES}
          </Text>
        </View>
        <ProgressBar value={unlocked.length / TOTAL_QUOTES} />
      </View>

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
            keyExtractor={(it) => (it.kind === "quote" ? it.quote.id : "locked")}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
            initialNumToRender={2}
            maxToRenderPerBatch={3}
            windowSize={5}
            onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
            extraData={`${index}-${capturing}-${rewarded.loaded}-${rewarded.supported}-${adLeft}`}
            renderItem={({ item, index: i }) => {
              if (item.kind === "locked") {
                return (
                  <View style={{ width, paddingHorizontal: 4 }}>
                    <View style={styles.locked}>
                      <View style={styles.lockIcon}>
                        <Ionicons name="lock-closed" size={30} color={colors.accent} />
                      </View>
                      <Text style={styles.lockedTitle}>
                        {missing === 1 ? "Te falta 1 frase por descubrir" : `Te faltan ${missing} frases por descubrir`}
                      </Text>
                      <Text style={styles.lockedText}>
                        {filter === "festivas"
                          ? "Las frases festivas aparecen solas en su fecha: Año Nuevo, Día de las Madres, Navidad y más."
                          : "Descubres frases nuevas cada día con tu frase del día y las extras."}
                      </Text>
                      {filter !== "festivas" && goal && (
                        <Text style={styles.lockedText}>
                          Llega a {daysLabel(goal.day)} de racha para desbloquear {goal.unlocks} más.
                        </Text>
                      )}
                      {canUnlockWithAd && rewarded.supported && (
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`Ver un anuncio y desbloquear ${AD_UNLOCKS_PER_REWARD} frases`}
                          disabled={!rewarded.loaded}
                          onPress={rewarded.show}
                          style={[styles.lockedBtn, !rewarded.loaded && { opacity: 0.5 }]}
                        >
                          <Ionicons name="play-circle-outline" size={18} color={colors.onAccent} />
                          <Text style={styles.lockedBtnText}>
                            {rewarded.loaded ? `Ver un anuncio: +${AD_UNLOCKS_PER_REWARD} frases` : "Cargando anuncio…"}
                          </Text>
                        </Pressable>
                      )}
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => router.navigate("/streak")}
                        style={canUnlockWithAd && rewarded.supported ? styles.lockedLink : styles.lockedBtn}
                      >
                        {canUnlockWithAd && rewarded.supported ? (
                          <Text style={styles.lockedLinkText}>Ver mi racha</Text>
                        ) : (
                          <>
                            <Ionicons name="flame" size={18} color={colors.onAccent} />
                            <Text style={styles.lockedBtnText}>Ver mi racha</Text>
                          </>
                        )}
                      </Pressable>
                    </View>
                  </View>
                );
              }
              // Solo la tarjeta visible se captura al compartir como imagen
              const active = i === index;
              return (
                <Pressable
                  style={{ width, paddingHorizontal: 4 }}
                  onLongPress={() => copyQuote(item.quote)}
                  accessibilityLabel={quoteA11yLabel(item.quote)}
                  accessibilityHint="Desliza para ver otra frase. Mantén presionado para copiar"
                >
                  <View ref={active ? shotRef : undefined} collapsable={false} style={{ flex: 1 }}>
                    <QuoteCard
                      quote={item.quote}
                      image={images[imageIndexFor(item.quote.id, images.length)]}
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

      <View style={styles.footer}>
        {current ? (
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
        ) : (
          <View style={styles.iconSpacer} />
        )}

        <Text
          style={styles.counter}
          maxFontSizeMultiplier={1.3}
          accessibilityLabel={current ? `Frase ${index + 1} de ${quotes.length} desbloqueadas` : `${quotes.length} de ${total} desbloqueadas`}
        >
          {current ? `${index + 1} / ${quotes.length}` : `${quotes.length} de ${total}`}
        </Text>

        {current ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Compartir frase"
            onPress={() => {
              haptic.light();
              setSheetOpen(true);
            }}
            style={styles.iconBtn}
          >
            <Ionicons name="share-social-outline" size={24} color={colors.text} />
          </Pressable>
        ) : (
          <View style={styles.iconSpacer} />
        )}
      </View>

      <AdBanner />

      <ShareSheet visible={sheetOpen} onClose={() => setSheetOpen(false)} onSelect={onShareAction} />
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  progress: { gap: 8, paddingHorizontal: 4, paddingBottom: 12 },
  progressHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" },
  progressLabel: { fontFamily: "Inter_500Medium", fontSize: 14, color: colors.text },
  progressCount: { fontFamily: "Inter_600SemiBold", fontSize: 14, color: colors.accent },
  filters: { gap: 8, paddingHorizontal: 4, paddingBottom: 12 },
  pager: { flex: 1, marginHorizontal: -4 },
  footer: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 12, paddingHorizontal: 8 },
  iconBtn: { width: 52, height: 52, borderRadius: 26, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  iconSpacer: { width: 52, height: 52 },
  counter: { fontFamily: "Inter_500Medium", fontSize: 14, color: colors.muted },
  locked: {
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
  lockIcon: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.divider, alignItems: "center", justifyContent: "center" },
  lockedTitle: { fontFamily: "Fraunces_600SemiBold", fontSize: 24, lineHeight: 30, color: colors.text, textAlign: "center" },
  lockedText: { fontFamily: "Inter_400Regular", fontSize: 15, lineHeight: 22, color: colors.muted, textAlign: "center" },
  lockedBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 20,
    borderRadius: 24,
    backgroundColor: colors.accent,
    marginTop: 6,
  },
  lockedLink: { minHeight: 44, justifyContent: "center", paddingHorizontal: 12 },
  lockedLinkText: { fontFamily: "Inter_600SemiBold", fontSize: 15, color: colors.accent },
  lockedBtnText: { fontFamily: "Inter_600SemiBold", fontSize: 15, color: colors.onAccent },
}));
