import { View, Text, Pressable, ScrollView } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import Animated, { FadeInDown } from "react-native-reanimated";
import Screen from "@/components/Screen";
import StreakFlame from "@/components/streak/StreakFlame";
import ProgressBar from "@/components/streak/ProgressBar";
import StreakCalendar from "@/components/streak/StreakCalendar";
import StreakPath from "@/components/streak/StreakPath";
import { REWARDS, daysLabel, extrasPerDay, levelFor, nextReward, rewardPerks } from "@/lib/streak";
import { useToday } from "@/lib/useToday";
import { useApp } from "@/store/app";
import { makeStyles, useColors } from "@/theme";

// El héroe siempre es oscuro (como la tarjeta de la frase) para que la flama brille en ambos temas
const HERO_BG = "#241C30";
const HERO_TEXT = "#F7F3EA";
const HERO_MUTED = "#C9C2D6";

function encouragement(streak: number) {
  if (streak <= 1) return "Hoy encendiste tu chispa. Vuelve mañana para empezar la racha.";
  if (streak < 3) return "¡Buen comienzo! Los primeros días son los que más cuentan.";
  if (streak < 7) return "Tu chispa ya es una llamita. Sigue así.";
  if (streak < 30) return "Esto ya es un hábito. Tu yo de mañana te lo agradece.";
  return "Tu constancia es admirable. Mantén viva la llama.";
}

export default function Streak() {
  const styles = useStyles();
  const colors = useColors();
  const today = useToday();
  const streak = useApp((s) => s.streak);
  const bestStreak = useApp((s) => s.bestStreak);
  const visits = useApp((s) => s.visits);

  const { level, next: nextLevel } = levelFor(streak);
  const goal = nextReward(streak);
  const prevDay = [...REWARDS].reverse().find((r) => r.day <= streak)?.day ?? 0;
  const goalProgress = goal ? (streak - prevDay) / (goal.day - prevDay) : 1;
  const earned = REWARDS.filter((r) => bestStreak >= r.day).length;
  const extras = extrasPerDay(bestStreak);

  return (
    <Screen title="Tu racha">
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Héroe: flama + días */}
        <View
          style={styles.hero}
          accessible
          accessibilityLabel={`Racha actual: ${daysLabel(streak)} seguidos. Nivel ${level.name}. Mejor racha: ${daysLabel(bestStreak)}.`}
        >
          <StreakFlame streak={streak} />
          <Text style={styles.heroNumber} maxFontSizeMultiplier={1.2}>
            {streak}
          </Text>
          <Text style={styles.heroLabel}>{streak === 1 ? "día seguido" : "días seguidos"}</Text>
          <View style={[styles.levelChip, { borderColor: level.color }]}>
            <Ionicons name="flame" size={14} color={level.color} />
            <Text style={[styles.levelText, { color: level.color }]}>{level.name}</Text>
          </View>
          {nextLevel && (
            <Text style={styles.heroHint}>
              A los {nextLevel.min} días tu flama se convierte en {nextLevel.name}
            </Text>
          )}
          <View style={styles.stats}>
            <Stat value={String(bestStreak)} label="Mejor racha" />
            <View style={styles.statDivider} />
            <Stat value={`${earned}/${REWARDS.length}`} label="Premios" />
            <View style={styles.statDivider} />
            <Stat value={String(extras)} label="Extras al día" />
          </View>
        </View>

        <Text style={styles.cheer}>{encouragement(streak)}</Text>

        {/* Próximo premio */}
        {goal && (
          <Animated.View entering={FadeInDown.delay(100)} style={styles.card}>
            <View style={styles.goalHead}>
              <View style={styles.goalIcon}>
                <Ionicons name={goal.icon} size={22} color={colors.accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardKicker}>Próximo premio</Text>
                <Text style={styles.cardTitle}>{goal.title}</Text>
              </View>
              <Text style={styles.goalCount}>
                {streak}/{goal.day}
              </Text>
            </View>
            <ProgressBar value={goalProgress} />
            <Text style={styles.help}>
              {goal.day - streak === 1 ? "¡Mañana lo consigues!" : `Faltan ${daysLabel(goal.day - streak)}.`} Ganas:{" "}
              {rewardPerks(goal).join(" y ").replace(/\+/g, "")}.
            </Text>
          </Animated.View>
        )}

        {/* Calendario */}
        <Animated.View entering={FadeInDown.delay(180)} style={styles.card}>
          <Text style={styles.cardTitle}>Tus días</Text>
          <StreakCalendar today={today} visits={visits} />
        </Animated.View>

        {/* Mapa */}
        <Animated.View entering={FadeInDown.delay(260)} style={styles.card}>
          <Text style={styles.cardTitle}>Tu camino</Text>
          <Text style={styles.help}>Cada meta te da un premio. Toca una parada para ver qué ganas.</Text>
          <StreakPath streak={streak} bestStreak={bestStreak} />
        </Animated.View>

        <Pressable
          accessibilityRole="link"
          onPress={() => router.push("/history")}
          style={({ pressed }) => [styles.card, styles.link, pressed && { opacity: 0.7 }]}
        >
          <Ionicons name="time-outline" size={20} color={colors.accent} />
          <Text style={[styles.cardTitle, { flex: 1, marginBottom: 0 }]}>Ver frases anteriores</Text>
          <Ionicons name="chevron-forward" size={18} color={colors.muted} />
        </Pressable>
      </ScrollView>
    </Screen>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  const styles = useStyles();
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue} maxFontSizeMultiplier={1.3}>
        {value}
      </Text>
      <Text style={styles.statLabel} maxFontSizeMultiplier={1.3}>
        {label}
      </Text>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  content: { gap: 12, paddingBottom: 32 },
  hero: { backgroundColor: HERO_BG, borderRadius: 28, paddingTop: 12, paddingBottom: 20, paddingHorizontal: 16, alignItems: "center" },
  heroNumber: { fontFamily: "Fraunces_600SemiBold", fontSize: 64, lineHeight: 70, color: HERO_TEXT, marginTop: -8 },
  heroLabel: { fontFamily: "Inter_500Medium", fontSize: 16, color: HERO_MUTED },
  levelChip: { flexDirection: "row", alignItems: "center", gap: 6, borderWidth: 1, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 5, marginTop: 12 },
  levelText: { fontFamily: "Inter_600SemiBold", fontSize: 14 },
  heroHint: { fontFamily: "Inter_400Regular", fontSize: 13, color: HERO_MUTED, textAlign: "center", marginTop: 10 },
  stats: { flexDirection: "row", alignItems: "center", alignSelf: "stretch", marginTop: 18, paddingTop: 16, borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.1)" },
  stat: { flex: 1, alignItems: "center", gap: 2 },
  statValue: { fontFamily: "Fraunces_600SemiBold", fontSize: 22, color: HERO_TEXT },
  statLabel: { fontFamily: "Inter_400Regular", fontSize: 12, color: HERO_MUTED, textAlign: "center" },
  statDivider: { width: 1, height: 28, backgroundColor: "rgba(255,255,255,0.1)" },
  cheer: { fontFamily: "Inter_400Regular", fontSize: 15, lineHeight: 22, color: colors.muted, textAlign: "center", paddingHorizontal: 16 },
  card: { backgroundColor: colors.surface, borderRadius: 20, padding: 16, gap: 10 },
  cardKicker: { fontFamily: "Inter_500Medium", fontSize: 12, color: colors.muted, textTransform: "uppercase", letterSpacing: 0.6 },
  cardTitle: { fontFamily: "Fraunces_600SemiBold", fontSize: 20, color: colors.text, marginBottom: 2 },
  goalHead: { flexDirection: "row", alignItems: "center", gap: 12 },
  goalIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.divider, alignItems: "center", justifyContent: "center" },
  goalCount: { fontFamily: "Inter_600SemiBold", fontSize: 15, color: colors.accent },
  help: { fontFamily: "Inter_400Regular", fontSize: 14, lineHeight: 20, color: colors.muted },
  link: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56, paddingVertical: 12 },
}));
